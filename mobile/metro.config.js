// Learn more https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require('expo/metro-config');
const {
  applyWindowsWatcherFix,
  getWindowsSafeBlockList,
} = require('./scripts/windows-metro-watcher');

if (process.platform === 'win32' && process.env.EXPO_USE_WATCHMAN !== '1') {
  applyWindowsWatcherFix();
}

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

const existingBlockList = Array.isArray(config.resolver.blockList)
  ? config.resolver.blockList
  : config.resolver.blockList
  ? [config.resolver.blockList]
  : [];

config.resolver.blockList = [
  ...existingBlockList,
  ...getWindowsSafeBlockList(__dirname),
];
config.resolver.useWatchman = process.env.EXPO_USE_WATCHMAN === '1';

module.exports = config;
