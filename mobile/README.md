# Bring Back Better — native app source
This SDK 58 revision supersedes the earlier SDK 56 native-store-preview for future development; the older branch is preserved. The original proposed store identifier com.bringbackbetterapp.community is retained. This branch is intentionally separate from the live Cloudflare website. It is a
React Native Expo project targeting iPhone and Android. It reads the production
approved-events API without sending credentials, refreshes an independent directory from /curated-events.json and includes the existing current Macon listing as an offline fallback for first-run testing (filtered automatically after its final date), and supports saved events,
private event ideas, local reminder scheduling, a kindness checklist and links
to existing assistance services. No account data, donations or payments are
collected in this release. The web version remains live separately.

## Test and build
- Run `npm ci`, then `npm run typecheck` and `npm test` (Node 22 or newer).
- Run `npx expo start` to test on a compatible Expo Go device.
- Use the preview build profile for testing an Android APK and the production
  profile for signed store builds. EAS project ownership, Expo account, Apple
  Developer and Play Console accounts, device testing and store review remain
  to be completed. Confirm bundle IDs before creating listings.
- Test the live event API, offline saved plans, notification permission denial,
  morning-of/day-before reminders, cancelling/removing reminders, Android
  notification delivery, age acknowledgement, and accessibility on actual devices.
- Store submission also requires an appropriate support contact, a reviewed
  privacy policy/data disclosures, moderation reporting for public submissions
  (the current web workflow has organizer approval and unpublish; in-app
  reporting and contributor blocking are not complete), release screenshots,
  and the applicable Google Play closed testing requirement. No store approval
  or app package is implied by storing this source.

The Helping Hands Assistance Fund, sponsorship payments, promoted listings,
private applications and accounts are intentionally not enabled until the
owner has a compliant verified-provider process and payment setup.

Verified on the cloud build computer: dependency install, strict TypeScript
checking, five domain tests, and successful iOS and Android Metro bundle
exports. Signed installable binaries and physical device tests are pending.
