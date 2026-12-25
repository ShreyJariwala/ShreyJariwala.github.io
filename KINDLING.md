# Kindling

[Open the app](https://shreyjariwala.github.io/kindling/) in Safari, tap Share, choose Add to Home Screen and keep Open as Web App enabled if shown. Launch from the new icon before saving anything. Use Settings to remove the examples.

Copy a link, tap + and paste it. Write the takeaway in your own words. Links, titles and tags are optional for notes. Tap a tag to find related ideas or Rediscover to shuffle through the current results.

## Storage and privacy

The app uses IndexedDB on this site. There is no account, server database or sync. Safari and an installed web app can have separate storage. Other scripts on the same web origin can access site data. Clearing data, uninstalling or storage eviction can lose ideas. Export a JSON backup from Settings regularly and store it privately. Import adds missing IDs and keeps existing records. Cover photos are resized JPEGs in the backup.

YouTube thumbnail requests send the video ID to YouTube. Other links stay local until opened. After initial caching, the library works offline. Remote thumbnails and destinations require a connection.

## Optional Shortcuts workflow for Safari

For a Safari-based library, create an Apple Shortcut that receives URLs from the Share Sheet. Add URL Encode on Shortcut Input, then a Text action containing `https://shreyjariwala.github.io/kindling/#save=` followed immediately by the encoded result variable. Finish with Open URLs on the text. Review the draft and tap Save idea. This opens the browser and may use a different library from the Home Screen icon. Copy and paste into the installed app to keep one collection there.

## Development

Use the [portfolio development steps](README.md). The Vite page at `kindling/index.html` mounts the shared navigation and loads the library from `public/kindling/`. The production build versions `kindling/sw.js` automatically, including the compiled header assets. Save any draft before choosing Update now, or close all Kindling tabs and reopen. Older installations without the prompt need to close all tabs once. The installed app hides the portfolio navigation in standalone mode.

Version 1 backups contain an ideas array. Each record has a UUID id, created in Unix milliseconds, title, note, url (empty for notes), tags and favorite. Optional photo contains a JPEG data URL. Sample records use sample and an art index into covers.webp. For a SwiftUI version, import the JSON into SwiftData and share the store with a native Share Extension through an App Group.
