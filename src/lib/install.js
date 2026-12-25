// Install prompt support for Android/Chromium and iOS Safari.
// Imported from main.jsx so `beforeinstallprompt` is caught even if it fires
// before React mounts.

const DISMISS_KEY = "installPromptDismissed";

let deferredPrompt = null;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    // Stop Chrome's mini-infobar; we show our own pencil link instead.
    event.preventDefault();
    deferredPrompt = event;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    notify();
  });
}

export function isStandalone() {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    window.navigator.standalone === true
  );
}

// iPhone, iPod, and iPad (iPadOS reports itself as a Mac with touch).
export function isIOS() {
  const { userAgent, platform, maxTouchPoints } = window.navigator;
  return (
    /iPad|iPhone|iPod/.test(userAgent) ||
    (platform === "MacIntel" && maxTouchPoints > 1)
  );
}

export const canPromptInstall = () => deferredPrompt !== null;

// Shows the browser's install dialog. Resolves to true if the user accepted.
export async function promptInstall() {
  const event = deferredPrompt;
  if (!event) return false;
  deferredPrompt = null; // a prompt event can only be used once
  notify();
  event.prompt();
  const { outcome } = await event.userChoice;
  return outcome === "accepted";
}

export function subscribeInstall(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function isInstallDismissed() {
  try {
    return localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

export function dismissInstall() {
  try {
    localStorage.setItem(DISMISS_KEY, "1");
  } catch {
    // Private mode or storage disabled: dismissal lasts for this page only.
  }
}
