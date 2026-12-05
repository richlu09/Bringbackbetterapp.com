# Bring Back Better for iPhone and Android

This Expo app reads approved events from the production community calendar. Saved events and scheduled reminders are local to the phone. Reminders are requested for 9 a.m. on the event date in the device's time zone. Delivery depends on the phone's notification permissions and settings. The curated Middle Georgia listings remain accessible through the link to the live website.

## Run and build

Use Node 22.13 or newer. From this directory, run `npm ci`, `npm test`, and `npm run export` to install dependencies, check calendar behavior, and bundle the JavaScript for both platforms.

The project uses the proposed identifier `com.bringbackbetterapp.community` on both stores. Verify its availability before creating the store records. Connect the project to the owner's Expo account with `npx eas-cli init`. Run `npx eas-cli build --profile preview --platform all` to request installable preview builds. iPhone internal distribution requires Apple signing and registered test devices. Use the production profile when preparing store builds.

## Device checks

1. Open the calendar and refresh. Compare the result with the live approved-events list. Use an approved real event with a future date for the remaining checks.
2. Save the event, close and reopen the app, and confirm it is still on the Saved tab.
3. Schedule a reminder with notifications allowed. Verify delivery on iPhone and Android. Repeat with notifications denied and verify the app explains how to enable them. Confirm removing a saved event cancels its reminder.
4. Turn off the network and confirm refresh shows an error while locally saved events remain available.

Before store submission, prepare privacy disclosures that reflect the actual app and website practices. Review the approved event feed and the moderation, reporting, and support requirements that apply to it.
