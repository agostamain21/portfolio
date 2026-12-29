# Portfolio website

Static, dependency-free site (HTML/CSS/vanilla JS). Tabs: Video, Drone, Photo, Graphic Design.

## Adding work
1. Drop images into the source folders next to this file: `VIDEO/` (poster images), `DRONE PHOTO/`, `PHOTO/`, `GRAPHICS/`.
2. Run `npm install` once, then `npm run build:media`. This creates optimized responsive WebP files and `media/manifest.json`.
3. Videos: add entries to `content/videos.json`, e.g.
   `{ "category": "video", "title": "Reel", "youtube": "VIDEO_ID" }` (or `"vimeo": "ID"`, or `"src": "media/video/clip.mp4", "poster": "media/video/clip.jpg"`). `category` can be `video` or `drone`.
4. Reorder: list filenames in `content/order.json`, e.g. `{ "graphics": ["big ten championship graphic.jpg"] }`.
5. Name, email, Instagram, Facebook and YouTube links live in `content/site.json`.

## Preview
`npm run dev` then open http://localhost:5173

Original full-size files are git-ignored; only the optimized `media/` output is committed.

## Workflow
`main` is the live version. Make each change on a branch (`git switch -c feature/name`), preview it, then merge via pull request. To undo, revert the merge or reset to an earlier commit/tag.

## Subsections
Each tab's dropdown/pills are defined at the top of `js/app.js` (`CATS`). To put an item in a subsection:
- Images: add `"file name.jpg": "subsection-id"` under the tab in `content/assign.json`.
- Videos: set `"sub": "subsection-id"` on its entry in `content/videos.json`.
Then run `npm run build:media`. Subsection ids: video = featured, social, interviews, promotional, news, corporate, events, motion (add `"featured": true` to a video to list it under Featured as well); photo = real-estate, modeling, head-shots, engagement, wedding, landscape, city; drone = photo, video; graphics = logos, thumbnails, graphics.

## Contact form
The Contact tab posts JSON to a form service, which emails you each message. Set it in `content/site.json` under `form`:
- **Web3Forms** (free): get an access key at web3forms.com (they email it to you), then set `"endpoint": "https://api.web3forms.com/submit"` and `"accessKey": "<your key>"`. The key is safe to publish and does not reveal your email address.
- **Formspree**: `"endpoint": "https://formspree.io/f/<form id>"`, leave `accessKey` empty.
Until `endpoint` is set, the form shows "The contact form is not connected yet." A hidden honeypot field blocks most bots.

Any image you put in the `CITY/` folder goes to City Photography the next time you run `npm run build:media`. No other setup is needed.

## Featured photos and designs

Copy favorites into the `FEATURED PHOTOS/` folder and run `npm run build:media`. They appear under Photo, Featured, and stay in their own sections. `FEATURED GRAPHIC DESIGN/` does the same for Graphic Design, Featured. Keep the original file names; add a two-digit number and a space in front (`01 DOWNTOWN-1.jpg`) to set the order.

## Home page

Edit `content/site.json` under `home`: `hero` (the large image), `covers` (one image per section tile), `stats` and `intro`. Images are given as their path in `media/` without the size, for example `media/drone/ren-cen-drone`. Featured work is the first four videos marked `"featured": true` in `content/videos.json`.
