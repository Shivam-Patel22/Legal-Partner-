#!/usr/bin/env node
// ponytail: stdlib only, clear device diagnostics & automatic port forwarding
const { execSync } = require('child_process');
const { findAdb, getConnectedDevices, setupPortForwarding } = require('./adb-utils');

function connectDevice() {
  console.log('\n=============================================');
  console.log(' Legal Partner - USB Android Device Connector');
  console.log('=============================================\n');

  let adb;
  try {
    adb = findAdb();
    console.log(`[OK] Found ADB: ${adb}`);
  } catch (err) {
    console.error(`[ERROR] ${err.message}`);
    process.exit(1);
  }

  const { devices, unauthorized, offline } = getConnectedDevices(adb);

  if (unauthorized.length > 0) {
    console.error('\n[ATTENTION] Unauthorized Android device detected:');
    unauthorized.forEach(d => console.error(`  - Serial: ${d.serial} (Unauthorized)`));
    console.error('\nACTION REQUIRED ON PHONE:');
    console.error('1. Unlock your Android phone screen.');
    console.error('2. Look for the prompt: "Allow USB debugging?".');
    console.error('3. Check "Always allow from this computer" and tap "Allow" or "OK".');
    console.error('4. Re-run this command: npm run android:connect\n');
    process.exit(1);
  }

  if (devices.length === 0) {
    console.error('\n[ATTENTION] No connected Android devices detected.');
    if (offline.length > 0) {
      console.error('Offline device(s) found: ' + offline.map(o => o.serial).join(', '));
      console.error('Try unplugging and reconnecting the USB-C cable.');
    }
    console.error('\nSETUP CHECKLIST:');
    console.error('1. Connect your Android phone to this laptop using a USB-C data cable.');
    console.error('2. On the phone, go to Settings -> About Phone -> tap "Build Number" 7 times to enable Developer Options.');
    console.error('3. Go to Settings -> System -> Developer Options.');
    console.error('4. Enable "USB Debugging".');
    console.error('5. Swipe down notification shade on phone: change USB mode from "Charging only" to "File Transfer" (MTP).');
    console.error('6. Run: npm run android:connect\n');
    process.exit(1);
  }

  // Use the first connected device
  const target = devices[0];
  let androidVersion = 'Unknown';
  try {
    androidVersion = execSync(`"${adb}" -s ${target.serial} shell getprop ro.build.version.release`, { encoding: 'utf8' }).trim();
  } catch {}

  console.log(`[CONNECTED] Android Device Detected:`);
  console.log(`  - Model:           ${target.model}`);
  console.log(`  - Serial:          ${target.serial}`);
  console.log(`  - Android Version: ${androidVersion}`);

  console.log('\nConfiguring USB Reverse Port Forwarding:');
  const portResults = setupPortForwarding(adb, target.serial);
  portResults.forEach(r => console.log(`  - ${r}`));

  console.log('\n[SUCCESS] USB-C connection is ready for Fast Refresh and API communication.');
  return { adb, serial: target.serial, model: target.model };
}

if (require.main === module) {
  connectDevice();
}

module.exports = { connectDevice };
