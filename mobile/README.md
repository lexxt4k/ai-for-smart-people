# AI FOR SMART PEOPLE — Native app source
Expo 58 / React Native 0.88.2 (iOS and Android)
Native UI, ten tools including live and image search, local saved responses, native sharing, explicit consent and in-app report UI. The web backend is live. Reports and the privacy URL require backend configuration before store submission.

## Local verification
npm ci
npm test
npx expo export --platform ios --output-dir dist-ios
npx expo export --platform android --output-dir dist-android
The JavaScript exports are not signed native store binaries. Use EAS Build under the owner's account after developer enrollment and signing. Read STORE-LAUNCH.md before any submission.
