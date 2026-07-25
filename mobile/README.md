# DCAA Tablet POS

Expo SDK 57 / React Native Android client for the DCAA cashier workflow.

## Development

1. Copy or export the API URL:

   ```sh
   export EXPO_PUBLIC_API_URL=http://10.0.2.2:3000
   ```

   `10.0.2.2` reaches the host machine from the standard Android emulator.
   Use the server's LAN address when testing a physical tablet.

2. Install and validate:

   ```sh
   npm ci
   npm run typecheck
   npm run lint
   npm test
   npm run android
   ```

3. The barcode reader must operate as a USB/Bluetooth HID keyboard and send
   Enter after the barcode. Tap the Barcode Scanner field before scanning.

## Internal APK

The `development` and `preview` EAS profiles produce installable APKs. Replace
the placeholder `pos-api.dcaa.local` URL in `eas.json` or override the profile
environment before building:

```sh
eas build --platform android --profile preview
```

Install the local Caddy CA certificate on each managed tablet before connecting
to the production HTTPS endpoint.
