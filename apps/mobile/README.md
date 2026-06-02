# @hearth/mobile

Expo (React Native) app. Owns:

- Share target (iOS share extension + Android `SEND` intent) — accepts text, images, audio, URLs from any messaging app
- Child timeline UI
- Morning brief surface
- Trip / appointment briefs

## Share extension

Uses `expo-share-extension` to register a native share target. On share:

1. Capture the payload (text + any attachments)
2. POST to `${API_URL}/api/share` with `{ childId, authorId, text, media[] }`
3. Show a one-tap confirmation so the user knows it landed

Native share extensions require a development build (not Expo Go) — `eas build --profile development` after wiring credentials.

## TODO

- [ ] `expo init` scaffold
- [ ] Auth (who is this care team member?)
- [ ] Child picker (which child is this signal about?) — defaults to the only child for MVP
- [ ] Timeline view
- [ ] Morning brief view
