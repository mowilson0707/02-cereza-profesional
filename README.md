# Cereza — Barrio Web Beauty Salon Template (Professional)

Spanish-language fictional beauty salon website designed for Bogotá, Colombia. The prices, hours, neighborhood, salon name and photos are illustrative demo content. Replace them with verified client information and client-owned or properly licensed photos before launch.

## Quick start (VS Code)

1. Extract this ZIP into its own folder.
2. Open the folder in Visual Studio Code (**File > Open Folder**).
3. Open `index.html` using Live Server or another local static server.
4. Edit `js/config.js`, `index.html` and `css/style.css` to customize.

No build tools or frontend dependencies are required. The site is responsive, includes a Spanish page language, semantic headings, a skip link, visible focus styling, labeled forms, descriptive image alt text, live status messages, reduced-motion support and a keyboard-operable mobile menu. Check accessibility again with the client's content and real screen readers before launch.

## Customize the website

- **Business name, page title, metadata, description, services, prices, opening hours and precise address:** edit `index.html`.
- **WhatsApp:** set `whatsappNumber` in `js/config.js` to the complete international number, digits only (e.g. country code 57 followed by the client's 10-digit Colombian mobile number). Do not use a fabricated number on a live website. Empty means demo mode; no message is sent.
- **Email / Instagram / Facebook / TikTok / Google reviews:** fill the matching values in `js/config.js`. The optional links are hidden by default until configured.
- **Google Maps:** update `mapUrl` to the actual listing or valid location link; if you have a Google Maps embed URL, add it to `mapEmbedUrl` (the optional iframe is hidden until configured).
- **Colors and fonts:** edit the custom properties in the theme block near the end of `css/style.css`.
- **Photos:** replace the WebP images under `assets/img/`; update their meaningful alt text in the HTML. Change `assets/favicon.png` to the business icon.
- **Demo text:** update the example pricing and gallery explanation, remove the fictional address placeholder, adjust the booking copy, and set `demo: false` only when all demo content has been replaced.
- **Privacy:** this demo does not store customer booking data. If you add data collection, analytics, online payments or third-party embeds, add the appropriate privacy notices and obtain consent where required.
- **Pre-launch:** test every link, prices in COP, WhatsApp destination, mobile and keyboard navigation, business hours, location, actual review/social links, HTTPS, photo rights and contact information.

## Publishing the static version to GitHub Pages

Create a new repository, upload the extracted contents with `index.html` at the repository root, then enable GitHub Pages from the branch/root in repository Settings > Pages. No files have been pushed or published by Barrio Web's template creator. A static host cannot execute Node.js. The demo photos will continue to display.


## Live gallery manager (Node.js)

The static version can be hosted on GitHub Pages, but live upload and deletion require a Node.js server with persistent storage. Use Node.js 22+ (20.6+ supports the included env-file script), all dependencies are built in.

1. Open the template folder in VS Code.
2. Copy `.env.example` to `.env`.
3. Replace ADMIN_PASSWORD with a strong, unique private password (at least 16 characters). Never commit or share the .env file.
4. In the VS Code terminal from the template folder, run:

   ```bash
   npm start
   ```

5. Open http://localhost:3000 and http://localhost:3000/admin.html .
6. On the admin page, enter the password, choose a JPG, PNG or WebP (max 5 MB), add descriptive alt text and an optional title, and select Publicar foto.
7. Live gallery updates on public pages within about 10 seconds when connected. The admin page can delete uploaded photos. Static demo images are in the HTML and are not removable through the manager.

A local JSON index and uploaded photos persist in the data/ folder (or GALLERY_DATA_DIR). Never expose .env or the data folder directly. Keep secure backups. In production, run the Node server behind HTTPS, with HOST configured for the host if required, a persistent volume, access controls and monitoring. This example includes password checks, upload validation, rate limiting, and a restricted public file allowlist; it is not an enterprise-grade CMS. Production deployment and security review remain necessary. Do not use a purely static host if you need live uploads.

For actual client delivery, replace all sample content and ensure the client has permission to publish their photos. By default up to 80 uploaded photos are allowed.


## Appointments

Appointments are requested through the WhatsApp button (once configured). The site does not manage availability, collect online payments, or confirm appointments.


## Project structure

- index.html — Spanish public site
- css/style.css — responsive styles, theme variables
- js/config.js — client contact and social settings
- js/app.js — mobile menu, WhatsApp, optional map/reviews, and (where enabled) live gallery refresh
- assets/ — favicon and local optimized WebP images
- admin.html, css/admin.css, js/admin.js — accessible photo manager
- server.js, package.json, .env.example, .gitignore — Node.js backend and configuration

Photo assets: AI-generated illustrative salon photographs, not pictures of a real business or actual client results. The nine-photo source contact sheet was created with the built-in image generation tool; final cropped WebP photos are included locally.
