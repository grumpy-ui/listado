import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

const YEAR = 60 * 60 * 24 * 365;

// Firebase and Google auth endpoints must always hit the network, so that
// sign-in, email verification and live list sync never see stale data.
// The service worker only handles the routes listed in `runtimeCaching`
// plus precached app files and navigations. Requests to these hosts match
// none of them, so the browser sends them straight to the network without
// the service worker calling respondWith(). This is stricter than a
// Workbox NetworkOnly route, which would still proxy the Firestore stream.
// Do NOT add a catch-all runtime route.
//   identitytoolkit.googleapis.com, securetoken.googleapis.com,
//   firestore.googleapis.com, *.firebaseio.com, *.firebaseapp.com,
//   apis.google.com, accounts.google.com, www.googleapis.com

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Show a "new version" note instead of reloading under the user.
      registerType: "prompt",
      // Registered from React (src/components/UpdatePrompt.jsx).
      injectRegister: false,
      // The manifest is a static file: public/manifest.webmanifest.
      manifest: false,
      workbox: {
        // App shell: everything Vite builds plus the icons and manifest.
        globPatterns: ["**/*.{js,css,html,svg,png,webmanifest}"],
        // The old 1 MB logo is not used by the app.
        globIgnores: ["listado.png"],
        // Offline reload of "/" or any /list/:id route serves the shell.
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [
          /^\/__\//, // Firebase reserved paths (auth handler)
          /^\/_vercel\//, // Vercel internals
          /\/[^/?]+\.[^/?]+$/, // files with an extension
        ],
        cleanupOutdatedCaches: true,
        // The new worker waits until the user taps Reload (skipWaiting is
        // sent by updateServiceWorker(true)); then it takes control at once.
        clientsClaim: true,
        runtimeCaching: [
          {
            // Google Fonts stylesheets: fast from cache, refreshed in the
            // background.
            urlPattern: ({ url }) =>
              url.origin === "https://fonts.googleapis.com",
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "google-fonts-stylesheets",
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Font files never change for a given URL.
            urlPattern: ({ url }) => url.origin === "https://fonts.gstatic.com",
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-webfonts",
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 40, maxAgeSeconds: YEAR },
            },
          },
          {
            // Google logo on the sign-in button.
            urlPattern: ({ url }) =>
              url.origin === "https://www.gstatic.com" &&
              url.pathname.startsWith("/firebasejs/ui/"),
            handler: "CacheFirst",
            options: {
              cacheName: "static-images",
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 10, maxAgeSeconds: YEAR },
            },
          },
        ],
      },
    }),
  ],
  test: {
    environment: "jsdom",
  },
});
