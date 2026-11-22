# Legal Partner — Mobile Client (React Native + Expo SDK 58)

Confidential Lateral Partner Placement Platform Native Mobile Application.

---

## 1. Quick Start

### Prerequisites
* Node.js v20+
* Android Studio (with an Android 14/15 Virtual Device) or physical Android device
* (Optional) Xcode for iOS Simulator on macOS

### Installation
From the repository root:
```bash
cd mobile
npm install
```

### Running Locally
1. Start the backend server (from repo root in a separate terminal):
```bash
npm run dev:server
```

2. Start the Expo development server:
```bash
cd mobile
npm start
```

Press `a` in the terminal to open the Android emulator, or scan the QR code with Expo Go on a physical device connected to the same Wi-Fi network.

---

## 2. API Environment & Network Configuration

Create a `.env` file in `/mobile`:
```ini
EXPO_PUBLIC_API_URL=http://10.0.2.2:5000/api/v1
```

* **Android Emulator:** Uses `http://10.0.2.2:5000/api/v1` to communicate with the host machine's Express server on `localhost:5000`.
* **Physical Device (Expo Go / Development Client):** Replace `10.0.2.2` with your host computer's local Wi-Fi IP address (e.g. `http://192.168.1.45:5000/api/v1`).
* **Production Builds:** Strictly requires HTTPS (e.g. `https://api.legalpartner.com/api/v1`).

---

## 3. Verification Commands

```bash
# Type check TypeScript in strict mode
npm run typecheck

# Start Metro bundler
npm start

# Run directly on connected Android device / emulator
npm run android
```

---

## 4. Security & Privacy Notes

* **Hardware-backed storage:** Tokens are held in `expo-secure-store` (Android Keystore / iOS Keychain).
* **Screen protection:** Sensitive screens activate `expo-screen-capture`.
* **Background privacy:** App switcher preview is blanked during background state transitions.
* **100% Anonymised discovery:** Only reference codes (`LP-LON-PE-091`, `REF-7718`) are exposed. Candidate identities remain AES-GCM encrypted on the server.
