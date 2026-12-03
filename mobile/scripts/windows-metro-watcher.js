// ponytail: stdlib Windows ReadDirectoryChangesW patch for @expo/metro-file-map NativeWatcher
const fs = require('fs');
const path = require('path');

const PATCH_SYMBOL = Symbol.for('legalpartner.windowsNativeWatcherPatched');
const IGNORABLE_CODES = new Set(['ENOENT', 'EPERM', 'EBUSY']);
const DEBOUNCE_MS = 75;

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Build separator-agnostic exclusions scoped to `projectRoot` so root outputs
 * (`mobile/dist`, `mobile/.expo/types`, `mobile/android/.gradle`) are ignored on
 * Windows without ever blocking `node_modules/<pkg>/dist/`.
 */
function getWindowsSafeBlockList(projectRoot) {
  const normalizedRoot = path.resolve(projectRoot).replaceAll('\\', '/');
  const escapedRoot = escapeRegExp(normalizedRoot);
  return [
    new RegExp(
      `(?:^|${escapedRoot}[/\\\\])(?:dist|\\.expo[/\\\\](?:types|web[/\\\\]cache|metro)|android[/\\\\](?:app[/\\\\]build|\\.gradle|build)|ios[/\\\\](?:Pods|build)|\\.git|\\.claude)(?:[/\\\\]|$)`
    ),
    /(?:^|[/\\])node_modules[/\\]\.cache(?:[/\\]|$)/,
    /(?:^|[/\\])__tests__(?:[/\\]|$)/,
  ];
}

const WINDOWS_SAFE_BLOCK_LIST = getWindowsSafeBlockList(path.resolve(__dirname, '..'));

function patchNativeWatcherClass(NativeWatcher, options = {}) {
  if (!NativeWatcher || NativeWatcher[PATCH_SYMBOL]) {
    return false;
  }

  const getPlatform = options.getPlatform || (() => process.platform);
  const originalHandleEvent = NativeWatcher.prototype._handleEvent;
  const originalStopWatching = NativeWatcher.prototype.stopWatching;
  const timersByWatcher = new WeakMap();

  NativeWatcher.isSupported = function isSupported() {
    const p = getPlatform();
    return p === 'darwin' || p === 'win32';
  };

  NativeWatcher.prototype._handleEvent = async function patchedHandleEvent(event, relativePath) {
    if (getPlatform() !== 'win32') {
      return originalHandleEvent.call(this, event, relativePath);
    }
    if (relativePath == null) {
      return;
    }

    const normalizedRel = path.normalize(relativePath);
    if (this.doIgnore(normalizedRel)) {
      return;
    }

    // Debounce rapid duplicate ReadDirectoryChangesW notifications per path.
    let timers = timersByWatcher.get(this);
    if (!timers) {
      timers = new Map();
      timersByWatcher.set(this, timers);
    }

    const existingEntry = timers.get(normalizedRel);
    if (existingEntry) {
      clearTimeout(existingEntry.timer);
      existingEntry.resolve();
    }

    return new Promise((resolve) => {
      const timer = setTimeout(async () => {
        timers.delete(normalizedRel);
        try {
          await processWindowsNativeEvent(this, event, normalizedRel);
        } catch (err) {
          this.emitError(err);
        }
        resolve();
      }, DEBOUNCE_MS);
      if (typeof timer.unref === 'function') {
        timer.unref();
      }
      timers.set(normalizedRel, { timer, resolve });
    });
  };

  NativeWatcher.prototype.stopWatching = async function patchedStopWatching() {
    const timers = timersByWatcher.get(this);
    if (timers) {
      for (const entry of timers.values()) {
        clearTimeout(entry.timer);
        entry.resolve();
      }
      timers.clear();
    }
    return originalStopWatching.call(this);
  };

  NativeWatcher[PATCH_SYMBOL] = true;
  return true;
}

async function lstatWithWinRetry(absolutePath) {
  try {
    return await fs.promises.lstat(absolutePath);
  } catch (error) {
    if (error && (error.code === 'EPERM' || error.code === 'EBUSY' || error.code === 'ENOENT')) {
      // Atomic editor saves on Windows briefly rename/lock target files.
      await new Promise((r) => setTimeout(r, 50));
      return fs.promises.lstat(absolutePath);
    }
    throw error;
  }
}

async function processWindowsNativeEvent(watcher, event, relativePath) {
  const absolutePath = path.resolve(watcher.root, relativePath);
  if (watcher.doIgnore(relativePath)) {
    return;
  }

  try {
    const stat = await lstatWithWinRetry(absolutePath);
    const isDir = stat.isDirectory();
    const type = stat.isSymbolicLink() ? 'l' : isDir ? 'd' : stat.isFile() ? 'f' : null;
    if (!type) return;

    // Windows emits 'change' on parent dirs whenever children change; skip noise.
    if (type === 'd' && event === 'change') {
      return;
    }

    const common = require('@expo/metro-file-map/build/watchers/common');
    if (typeof common.isIncluded === 'function' && !common.isIncluded(type, watcher.included, relativePath)) {
      return;
    }

    if (type === 'd' && event === 'rename') {
      watcher.emitFileEvent({ event: 'recrawl', relativePath });
      return;
    }

    watcher.emitFileEvent({
      event: 'touch',
      relativePath,
      metadata: {
        type,
        modifiedTime: stat.mtime.getTime(),
        size: stat.size,
      },
    });
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      watcher.emitFileEvent({ event: 'delete', relativePath });
      return;
    }
    if (error && IGNORABLE_CODES.has(error.code)) {
      return;
    }
    watcher.emitError(error);
  }
}

function applyWindowsWatcherFix() {
  if (process.platform !== 'win32') {
    return false;
  }

  let patchedAny = false;
  const targets = [
    '@expo/metro-file-map/build/watchers/NativeWatcher',
    'metro-file-map/src/watchers/NativeWatcher',
  ];

  for (const modPath of targets) {
    try {
      const mod = require(modPath);
      const NativeWatcher = mod && mod.default ? mod.default : mod;
      if (patchNativeWatcherClass(NativeWatcher)) {
        patchedAny = true;
      }
    } catch {
      // Optional target if package isn't present in resolution tree
    }
  }
  return patchedAny;
}

module.exports = {
  WINDOWS_SAFE_BLOCK_LIST,
  getWindowsSafeBlockList,
  applyWindowsWatcherFix,
  patchNativeWatcherClass,
  processWindowsNativeEvent,
};
