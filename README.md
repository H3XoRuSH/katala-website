# Katala Website

Public product website and privacy policy for Katala, an offline-first reminder app.

Built with Vue 3, Vite, and Node.js. The landing page includes an interactive reminder demo and a short video walkthrough. The privacy policy is its own HTML entry, with shared Vue navigation and footer, so its legal content is available even without JavaScript.

## Development

Requires Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

Open the URL provided by Vite (typically http://localhost:5173).

## Production

```sh
npm run build
npm run preview
```

The build outputs both pages and optimized assets in `dist/`.

## Deploy to GitHub Pages

1. Create a public repository named `katala-website` and push the website project to its main branch.
2. In Settings → Pages, select GitHub Actions as the source.
3. The included workflow builds and deploys the site when changes are pushed to main.
4. Verify the landing page and `/privacy-policy` over HTTPS while signed out.
5. Update the privacy policy link in the Katala app and Google Play Console before changing the visibility of the app repository.

## Key files

- `src/App.vue` — Product landing page, features, and interactive example.
- `src/components/` — Shared header, footer, and ByGab backlink.
- `privacy-policy/index.html` — Public privacy policy served at `/privacy-policy`.
- `styles.css` — Shared responsive styles.
- `assets/` — Katala icon and actual Android app screenshots.

The public demo calls a rate-limited Cloudflare Worker that runs Katala's production parser in the private server environment. Cloudflare Turnstile verifies visitors before requests are accepted. The browser receives only reminder preview fields and keeps up to five sample reminders in page memory. The Worker adapter and generated parser live in the private app checkout under `tools/web-demo/`. Keep production NLP code and compiled artifacts outside the public website and its build output.

For local development, Vite uses independent sample formats in `src/demoReminder.js`, since the protected production API accepts requests from the official website domain. The production build always uses the Worker.

The video and poster can be regenerated with `python scripts/make_demo_video.py <path-to-ffmpeg>` using Pillow and FFmpeg.
