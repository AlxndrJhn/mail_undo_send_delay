<!--
  - SPDX-FileCopyrightText: 2026 Alex
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Mail Undo Send Delay

An unofficial add-on for the [Nextcloud Mail](https://github.com/nextcloud/mail) app. Mail gives you 10 seconds to undo sending an email. With this app you have 15 seconds.

Every user can choose another time in the [settings](#settings).

It only affects emails sent in the web interface, not in mobile apps or other mail clients.

A setting for this was requested in [nextcloud/mail#14240](https://github.com/nextcloud/mail/issues/14240), but is not planned for Mail itself.

## Install

You need Nextcloud 32 to 35 with the Mail app.

1. Download `mail_undo_send_delay.tar.gz` from the [releases](https://github.com/AlxndrJhn/mail_undo_send_delay/releases).
2. Unpack it into the `custom_apps` (or `apps`) folder of your Nextcloud.
3. Click your profile picture in the top right corner and open **Apps**.

   <img src="docs/apps-menu.png" alt="Profile menu of Nextcloud with the entry Apps highlighted" width="307">

4. Choose **Disabled apps** in the sidebar and click **Enable** next to **Mail Undo Send Delay**.

   <img src="docs/enable.png" alt="Apps page with Disabled apps and the button Enable of Mail Undo Send Delay highlighted" width="700">

Instead of steps 3 and 4 you can run `occ app:enable mail_undo_send_delay`.

Mail itself is not modified, so its updates work as usual.

### Upgrade from Undo Send Delay 0.1.0

This app was called `undo_send_delay` before. Remove the old app with `occ app:remove undo_send_delay` before you enable this one. Users who have chosen another time than 15 seconds need to choose it again.

## Settings

1. Click your profile picture in the top right corner and open **Settings** (called **Personal settings** in some versions).

   <img src="docs/settings-menu.png" alt="Profile menu of Nextcloud with the entry Settings highlighted" width="345">

2. Choose **Undo sending emails** in the sidebar and select a time.

   <img src="docs/settings.png" alt="Settings page with 0, 10, 15, 20 and 30 seconds to choose from, 15 seconds is selected" width="700">

3. Reload Mail.

## Uninstall

1. Open **Apps** as above, choose **Active apps** and click **Disable** next to **Mail Undo Send Delay**.
2. Choose **Disabled apps**, open the **…** menu next to **Mail Undo Send Delay** and click **Remove**.

   <img src="docs/remove.png" alt="Menu of Mail Undo Send Delay on the Apps page with the entry Remove highlighted" width="700">

Instead you can run `occ app:remove mail_undo_send_delay`. Mail then behaves as before. Reload it if it is open. The times that users have chosen stay in the database of Nextcloud. To delete one, run `occ user:setting <user> mail_undo_send_delay delay --delete`.

## How it works

Mail has no setting or hook for the delay. This app loads a [small script](js/main.js) on the Mail page. When a message is sent, the script changes the time at which the server may send it, and the two timers in the browser that close the undo message and send the email.

If an update of Mail changes how it sends, the script finds nothing to change and the normal 10 seconds apply. Please open an issue if that happens.

## Development

```
npm test          # unit tests, no dependencies needed
npm run package   # creates build/mail_undo_send_delay.tar.gz
```

After each new version of Mail, send a message with the shortest and the longest delay, and undo one shortly before the end.
