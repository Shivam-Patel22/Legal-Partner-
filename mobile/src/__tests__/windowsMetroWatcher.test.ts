/// <reference types="node" />
import { describe, it, expect } from 'vitest';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';

const {
  WINDOWS_SAFE_BLOCK_LIST,
  getWindowsSafeBlockList,
  patchNativeWatcherClass,
  processWindowsNativeEvent,
} = require('../../scripts/windows-metro-watcher');

describe('Windows Metro Watcher & BlockList', () => {
  it('matches Windows and POSIX paths for build outputs and caches without blocking app source or node_modules dist', () => {
    const blockList = getWindowsSafeBlockList('D:\\PROJECTS\\Legal_Partner\\mobile');
    const ignoredPaths = [
      'D:\\PROJECTS\\Legal_Partner\\mobile\\.expo\\types\\router.d.ts',
      'D:/PROJECTS/Legal_Partner/mobile/.expo/web/cache/font.js',
      'D:/PROJECTS/Legal_Partner/mobile/android/app/build/generated.js',
      'D:/PROJECTS/Legal_Partner/mobile/android/.gradle/lock',
      'D:/PROJECTS/Legal_Partner/mobile/dist/metadata.json',
      'D:/PROJECTS/Legal_Partner/mobile/node_modules/.cache/babel.json',
      'D:/PROJECTS/Legal_Partner/mobile/src/__tests__/sample.test.ts',
      '.expo/types/router.d.ts',
      'dist/assetmap.json',
    ];

    for (const target of ignoredPaths) {
      const normalized = target.replaceAll('\\', '/');
      const matched = blockList.some((rx: RegExp) => rx.test(normalized));
      expect(matched, `Expected ${target} to match blockList`).toBe(true);
    }

    const watchedSourcePaths = [
      'D:/PROJECTS/Legal_Partner/mobile/app/(app)/settings.tsx',
      'D:/PROJECTS/Legal_Partner/mobile/src/api/client.ts',
      'D:/PROJECTS/Legal_Partner/mobile/node_modules/react-native/index.js',
      'D:/PROJECTS/Legal_Partner/mobile/node_modules/expo-router/entry.js',
      'D:/PROJECTS/Legal_Partner/mobile/node_modules/whatwg-fetch/dist/fetch.umd.js',
      'D:/PROJECTS/Legal_Partner/mobile/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
    ];

    for (const target of watchedSourcePaths) {
      const matched = blockList.some((rx: RegExp) => rx.test(target));
      expect(matched, `Expected ${target} NOT to match blockList`).toBe(false);
    }
  });

  it('enables NativeWatcher on win32 and debounces duplicate file events safely', async () => {
    class MockWatcher {
      root: string;
      included: unknown;
      events: unknown[] = [];
      errors: unknown[] = [];
      static isSupported() {
        return false;
      }
      constructor(root: string) {
        this.root = root;
        this.included = null;
      }
      doIgnore(rel: string) {
        return WINDOWS_SAFE_BLOCK_LIST.some((rx: RegExp) => rx.test(rel.replaceAll('\\', '/')));
      }
      emitFileEvent(ev: unknown) {
        this.events.push(ev);
      }
      emitError(err: unknown) {
        this.errors.push(err);
      }
      async _handleEvent() {}
      async stopWatching() {}
    }

    patchNativeWatcherClass(MockWatcher, { getPlatform: () => 'win32' });
    expect(MockWatcher.isSupported()).toBe(true);

    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'lp-watch-'));
    try {
      const srcDir = path.join(tmpRoot, 'src');
      fs.mkdirSync(srcDir);
      const targetFile = path.join(srcDir, 'Screen.tsx');
      fs.writeFileSync(targetFile, 'export const v = 1;\n');

      const instance = new MockWatcher(tmpRoot) as MockWatcher & {
        _handleEvent: (event: string, rel: string) => Promise<void>;
        stopWatching: () => Promise<void>;
      };

      // Directory 'change' events should be ignored cleanly
      await processWindowsNativeEvent(instance, 'change', 'src');
      expect(instance.events).toHaveLength(0);

      // Missing files should emit delete cleanly without throwing
      await processWindowsNativeEvent(instance, 'rename', 'src\\Missing.tsx');
      expect(instance.events).toEqual([{ event: 'delete', relativePath: 'src\\Missing.tsx' }]);
      instance.events.length = 0;

      // Rapid duplicate events coalesce into one touch event
      const p1 = instance._handleEvent('change', 'src\\Screen.tsx');
      const p2 = instance._handleEvent('change', 'src\\Screen.tsx');
      await Promise.all([p1, p2]);
      expect(instance.events).toHaveLength(1);
      expect(instance.errors).toHaveLength(0);
      await instance.stopWatching();
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
