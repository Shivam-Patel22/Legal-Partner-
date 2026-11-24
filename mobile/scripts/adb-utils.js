// ponytail: standard node child_process + fs, no external deps
const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const PACKAGE_NAME = 'com.legalpartner.app';
const MAIN_ACTIVITY = 'com.legalpartner.app/.MainActivity';

/**
 * Locate ADB executable on the host machine.
 */
function findAdb() {
  // 1. Try PATH
  try {
    execSync('adb version', { stdio: 'ignore' });
    return 'adb';
  } catch {}

  // 2. Known Windows & Unix platform-tools locations
  const localAppData = process.env.LOCALAPPDATA || '';
  const userHome = process.env.USERPROFILE || process.env.HOME || '';
  const candidates = [
    path.join(localAppData, 'Microsoft', 'WinGet', 'Packages', 'Google.PlatformTools_Microsoft.Winget.Source_8wekyb3d8bbwe', 'platform-tools', 'adb.exe'),
    path.join(localAppData, 'Android', 'Sdk', 'platform-tools', 'adb.exe'),
    path.join(process.env.ANDROID_HOME || '', 'platform-tools', 'adb.exe'),
    path.join(process.env.ANDROID_SDK_ROOT || '', 'platform-tools', 'adb.exe'),
    path.join(userHome, 'AppData', 'Local', 'Android', 'Sdk', 'platform-tools', 'adb.exe'),
    'C:\\platform-tools\\adb.exe',
    'D:\\platform-tools\\adb.exe',
    '/usr/bin/adb',
    '/usr/local/bin/adb',
    path.join(userHome, 'Library', 'Android', 'sdk', 'platform-tools', 'adb')
  ];

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    'Android Debug Bridge (adb) was not found in PATH or standard SDK locations.\n' +
    'Please ensure Android SDK Platform-Tools is installed or add adb to your PATH.'
  );
}

/**
 * Retrieve status of all attached Android devices.
 */
function getConnectedDevices(adbPath) {
  const output = execSync(`"${adbPath}" devices -l`, { encoding: 'utf8' });
  const lines = output.split(/\r?\n/).slice(1); // skip 'List of devices attached'

  const devices = [];
  const unauthorized = [];
  const offline = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const parts = trimmed.split(/\s+/);
    const serial = parts[0];
    const status = parts[1];

    if (status === 'device') {
      const modelMatch = trimmed.match(/model:([^\s]+)/);
      const productMatch = trimmed.match(/product:([^\s]+)/);
      const deviceMatch = trimmed.match(/device:([^\s]+)/);
      devices.push({
        serial,
        model: modelMatch ? modelMatch[1] : (deviceMatch ? deviceMatch[1] : 'Unknown'),
        product: productMatch ? productMatch[1] : 'Unknown',
        raw: trimmed
      });
    } else if (status === 'unauthorized') {
      unauthorized.push({ serial });
    } else if (status === 'offline') {
      offline.push({ serial });
    }
  }

  return { devices, unauthorized, offline };
}

/**
 * Ensure USB port reverse forwarding for Metro (8081) and backend server (5000).
 */
function setupPortForwarding(adbPath, serial) {
  const ports = [8081, 5000];
  const results = [];
  for (const port of ports) {
    try {
      execSync(`"${adbPath}" -s ${serial} reverse tcp:${port} tcp:${port}`, { stdio: 'pipe' });
      results.push(`tcp:${port} -> tcp:${port} (OK)`);
    } catch (err) {
      results.push(`tcp:${port} -> tcp:${port} (FAILED: ${err.message.trim()})`);
    }
  }
  return results;
}

/**
 * Launch the Legal Partner app on the device.
 */
function launchApp(adbPath, serial) {
  execSync(`"${adbPath}" -s ${serial} shell am start -n ${MAIN_ACTIVITY}`, { stdio: 'inherit' });
}

/**
 * Restart the application on the device.
 */
function restartApp(adbPath, serial) {
  try {
    execSync(`"${adbPath}" -s ${serial} shell am force-stop ${PACKAGE_NAME}`, { stdio: 'ignore' });
  } catch {}
  launchApp(adbPath, serial);
}

module.exports = {
  PACKAGE_NAME,
  MAIN_ACTIVITY,
  findAdb,
  getConnectedDevices,
  setupPortForwarding,
  launchApp,
  restartApp
};
