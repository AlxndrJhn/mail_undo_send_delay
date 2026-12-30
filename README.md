<!--
  - SPDX-FileCopyrightText: 2026 Alex
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Undo Send Delay

An unofficial add-on for the [Nextcloud Mail](https://github.com/nextcloud/mail) app. Mail gives you 10 seconds to undo sending an email. With this app you have 15 seconds.

Every user can choose another time in the [settings](#settings).

It only affects emails sent in the web interface, not in mobile apps or other mail clients.

## Install

You need Nextcloud 32 to 35 with the Mail app.

1. Download `undo_send_delay.tar.gz` from the [releases](https://github.com/AlxndrJhn/undo_send_delay/releases).
2. Unpack it into the `custom_apps` (or `apps`) folder of your Nextcloud.
3. Enable **Undo Send Delay** in the app settings, or run `occ app:enable undo_send_delay`.

Mail itself is not modified, so its updates work as usual. Disable the app to go back to 10 seconds.

## Settings

1. Click your profile picture in the top right corner and open **Settings** (called **Personal settings** in some versions).

   <img src="docs/settings-menu.png" alt="Profile menu of Nextcloud with the entry Settings highlighted" width="345">

2. Choose **Undo sending emails** in the sidebar and select a time.

   <img src="docs/settings.png" alt="Settings page with 0, 10, 15, 20 and 30 seconds to choose from, 15 seconds is selected" width="700">

3. Reload Mail.

## How it works

Mail has no setting or hook for the delay. This app loads a [small script](js/main.js) on the Mail page. When a message is sent, the script changes the time at which the server may send it, and the two timers in the browser that close the undo message and send the email.

If an update of Mail changes how it sends, the script finds nothing to change and the normal 10 seconds apply. Please open an issue if that happens.

## Development

```
npm test          # unit tests, no dependencies needed
npm run package   # creates build/undo_send_delay.tar.gz
```

After each new version of Mail, send a message with the shortest and the longest delay, and undo one shortly before the end.
