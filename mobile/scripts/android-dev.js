#!/usr/bin/env node
// ponytail: stdlib child_process, auto-reverse port maintenance + fast refresh
const { spawn, execSync } = require('child_process');
const path = require('path');
const { PACKAGE_NAME, findAdb, getConnectedDevices, setupPortForwarding, launchApp } = require('./adb-utils');
const { connectDevice } = require('./android-connect');
const { install, findApk } = require('./android-install');

function isAppInstalled(adb, serial) {
  try {
    const list = execSync(`"${adb}" -s ${serial} shell pm list packages ${PACKAGE_NAME}`, { encoding: 'utf8' });
    return list.includes(`package:${PACKAGE_NAME}`);
  } catch {
    return false;
  }
}

async function startDev() {
  console.log('\n=============================================');
  console.log(' Legal Partner - USB Fast Refresh Dev Server ');
  console.log('=============================================\n');

  // Step 1: Connect and detect device
  const { adb, serial, model } = connectDevice();

  // Step 2: Check if app is installed on phone
  if (!isAppInstalled(adb, serial)) {
    console.log(`\n[INFO] ${PACKAGE_NAME} is not yet installed on ${model}. Installing now...`);
    install();
  } else {
    console.log(`\n[OK] ${PACKAGE_NAME} is already installed on device.`);
    console.log('[LAUNCH] Launching app on device...');
    try {
      launchApp(adb, serial);
    } catch (e) {
      console.warn('[WARN] Could not launch app:', e.message);
    }
  }

  // Step 3: Monitor USB connection state in the background
  // If user unplugs and replugs USB cable, adb reverse must be re-applied
  let wasConnected = true;
  setInterval(() => {
    try {
      const { devices } = getConnectedDevices(adb);
      const isConnected = devices.some(d => d.serial === serial);
      if (isConnected && !wasConnected) {
        console.log(`\n[USB RECONNECTED] Re-establishing port forward for ${serial}...`);
        setupPortForwarding(adb, serial);
        wasConnected = true;
      } else if (!isConnected && wasConnected) {
        console.log('\n[USB DISCONNECTED] Phone disconnected. Waiting for reconnection...');
        wasConnected = false;
      }
    } catch {}
  }, 3000);

  // Step 4: Start Metro bundler for React Native with Fast Refresh
  console.log('\n[METRO] Starting development server with Fast Refresh enabled...');
  console.log('Changes made to app/ or src/ will automatically update on your phone!\n');

  const mobileDir = path.resolve(__dirname, '..');
  const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';

  // Support both Dev Client and Expo Go modes for Fast Refresh
  const startArgs = ['expo', 'start', '--localhost'];
  if (process.argv.includes('--dev-client')) {
    startArgs.push('--dev-client');
  } else if (process.argv.includes('--go')) {
    startArgs.push('--go');
  }

  // Run Metro development server bound to localhost (forwarded via adb reverse)
  const metro = spawn(npx, startArgs, {
    cwd: mobileDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      EXPO_USE_DEV_SERVER: 'true',
      RCT_METRO_PORT: '8081'
    }
  });

  metro.on('error', (err) => {
    console.error('[ERROR] Failed to start Metro bundler:', err.message);
  });

  metro.on('exit', (code) => {
    console.log(`[METRO] Dev server exited with code ${code}`);
    process.exit(code || 0);
  });

  const cleanup = () => {
    try {
      metro.kill();
    } catch {}
    process.exit(0);
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
}

if (require.main === module) {
  startDev();
}

module.exports = { startDev };
