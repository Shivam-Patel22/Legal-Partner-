#!/usr/bin/env node
// ponytail: stdlib fs.watch + debounced child_process incremental watcher
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { PACKAGE_NAME, findAdb, getConnectedDevices, setupPortForwarding, launchApp, restartApp } = require('./adb-utils');
const { connectDevice } = require('./android-connect');
const { install, findApk } = require('./android-install');

const mobileDir = path.resolve(__dirname, '..');
const WATCH_DIRS = [
  path.join(mobileDir, 'app'),
  path.join(mobileDir, 'src'),
  path.join(mobileDir, 'assets'),
  path.join(mobileDir, 'android', 'app', 'src')
];

const IGNORE_PATTERNS = [
  /node_modules/,
  /[/\\]\./,
  /[/\\]build[/\\]/,
  /[/\\]dist[/\\]/,
  /\.git/
];

let debounceTimer = null;
let isBuilding = false;

function handleChange(filename, adb, serial) {
  if (isBuilding) return;
  if (!filename) return;

  for (const pattern of IGNORE_PATTERNS) {
    if (pattern.test(filename)) return;
  }

  if (debounceTimer) clearTimeout(debounceTimer);

  debounceTimer = setTimeout(() => {
    isBuilding = true;
    console.log(`\n[CHANGE DETECTED] File modified: ${filename}`);

    const isNativeChange = filename.includes('android') || filename.includes('gradle') || filename.endsWith('.json') || filename.endsWith('.ts');

    if (isNativeChange && filename.includes('android')) {
      console.log('[REBUILD] Native code changed. Rebuilding and reinstalling debug APK...');
      try {
        const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
        execSync(`${gradlew} app:assembleDebug --no-daemon`, {
          cwd: path.join(mobileDir, 'android'),
          stdio: 'inherit'
        });
        const debugApk = path.join(mobileDir, 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
        execSync(`"${adb}" -s ${serial} install -r -d "${debugApk}"`, { stdio: 'inherit' });
        console.log('[RESTART] Restarting app on device...');
        restartApp(adb, serial);
        console.log('[SUCCESS] Incremental update deployed to connected phone.');
      } catch (err) {
        console.error(`[ERROR] Build/install failed: ${err.message}`);
      }
    } else {
      // JS / TS / asset changes: Fast Refresh handles live if dev server is running.
      // We also trigger app reload via ADB key event / broadcast if needed.
      console.log('[SYNC] Source updated. Fast Refresh syncing live over USB connection.');
      try {
        // Send reload key event (double tap R or dev menu reload)
        execSync(`"${adb}" -s ${serial} shell input keyevent 82`, { stdio: 'ignore' });
      } catch {}
    }

    isBuilding = false;
  }, 1000);
}

function startWatch() {
  console.log('\n=============================================');
  console.log(' Legal Partner - USB Live Auto-Rebuild Watch ');
  console.log('=============================================\n');

  const { adb, serial, model } = connectDevice();

  console.log(`\nWatching for source changes on connected phone (${model} / ${serial}):`);
  WATCH_DIRS.forEach(dir => {
    if (fs.existsSync(dir)) {
      console.log(`  - Watching: ${path.relative(mobileDir, dir)}/`);
      try {
        fs.watch(dir, { recursive: true }, (eventType, filename) => {
          if (filename) handleChange(path.join(dir, filename), adb, serial);
        });
      } catch (e) {
        console.warn(`[WARN] Could not watch ${dir}: ${e.message}`);
      }
    }
  });

  console.log('\n[ACTIVE] Live file watcher is running. Press Ctrl+C to stop.\n');
}

if (require.main === module) {
  startWatch();
}

module.exports = { startWatch };
