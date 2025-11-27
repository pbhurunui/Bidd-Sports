# Bidd-Sports

This repository now contains a minimal Progressive Web App scaffold (Vite + React) that works offline and can be installed on desktop and mobile.

How to run locally

1. Install dependencies:

	```bash
	npm install
	```

2. Start dev server:

	```bash
	npm run dev
	```

3. Build for production and preview:

	```bash
	npm run build
	npm run preview
	```

Verification:

- Open the app in the browser during dev or preview. Check the application tab for the service worker and manifest.
- Toggle offline (DevTools -> Network -> Offline) and confirm the UI still loads and localStorage persists items.

Notes:

- The project uses `vite-plugin-pwa` to provide an installable PWA and service worker caching strategies. Icons are provided as placeholders and should be replaced with branded assets.