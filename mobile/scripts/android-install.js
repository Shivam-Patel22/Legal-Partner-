#!/usr/bin/env node
// ponytail: stdlib child_process + fs, incremental install without cloud/OTA
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { PACKAGE_NAME, MAIN_ACTIVITY, findAdb, getConnectedDevices, setupPortForwarding, launchApp } = require('./adb-utils');

function findApk(mobileDir) {
  const candidates = [
    path.join(mobileDir, 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk'),
    path.join(mobileDir, 'legal-partner-preview.apk')
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function install() {
  console.log('\n=============================================');
  console.log(' Legal Partner - Direct USB Android Installer');
  console.log('=============================================\n');

  const adb = findAdb();
  const { devices, unauthorized } = getConnectedDevices(adb);

  if (unauthorized.length > 0) {
    console.error('[ERROR] Device unauthorized. Please accept the USB debugging prompt on your phone.');
    process.exit(1);
  }

  if (devices.length === 0) {
    console.error('[ERROR] No Android device connected over USB. Run "npm run android:connect" for checklist.');
    process.exit(1);
  }

  const serial = devices[0].serial;
  const mobileDir = path.resolve(__dirname, '..');

  // Check if build flag passed
  const shouldBuild = process.argv.includes('--build');
  let apkPath = findApk(mobileDir);

  if (shouldBuild || !apkPath) {
    console.log('[BUILD] Building Android Debug APK using local Gradle...');
    const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
    const androidDir = path.join(mobileDir, 'android');
    try {
      execSync(`${gradlew} app:assembleDebug --no-daemon`, {
        cwd: androidDir,
        stdio: 'inherit'
      });
      apkPath = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
    } catch (err) {
      console.warn('[WARN] Gradle build failed or JDK not configured. Falling back to existing preview APK if available.');
      apkPath = findApk(mobileDir);
      if (!apkPath) {
        console.error('[ERROR] No APK found and Gradle build could not complete.');
        process.exit(1);
      }
    }
  }

  console.log(`[INSTALL] Installing APK to device (${serial})...`);
  console.log(`  Source: ${apkPath}`);
  const startTime = Date.now();

  try {
    // -r: keep app data, -d: allow version downgrade
    execSync(`"${adb}" -s ${serial} install -r -d "${apkPath}"`, { stdio: 'inherit' });
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`[OK] Application installed successfully in ${elapsed}s.`);
  } catch (err) {
    console.error(`[ERROR] Installation failed: ${err.message}`);
    process.exit(1);
  }

  console.log('\n[PORTS] Setting up USB reverse port forwarding...');
  setupPortForwarding(adb, serial).forEach(r => console.log(`  - ${r}`));

  console.log('\n[LAUNCH] Starting Legal Partner on phone...');
  launchApp(adb, serial);
  console.log('[SUCCESS] App launched on connected Android device.');
}

if (require.main === module) {
  install();
}

module.exports = { install, findApk };
