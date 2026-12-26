// Barcode scanner abstraction.
//
//   native  - inside a Capacitor iOS/Android build, using
//             @capacitor-mlkit/barcode-scanning (registered as the
//             "BarcodeScanner" plugin) or an adapter passed to
//             registerNativeScanner().
//   web     - getUserMedia camera stream, decoded with the browser's
//             BarcodeDetector when it supports EAN/UPC, otherwise with
//             @zxing/browser (loaded on demand).
//   manual  - no camera available: the UI shows manual entry only.
//
// The camera is only requested when a scan starts, never on app load.
import { isValidBarcode } from "../lib/inventory";

const WEB_FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e"];
const NATIVE_FORMATS = ["EAN_13", "EAN_8", "UPC_A", "UPC_E"];
const DETECT_INTERVAL_MS = 200;

// reason: "permission" | "noCamera" | "unsupported" | "cancelled" | "failed"
export class ScanError extends Error {
  constructor(reason, cause) {
    super(`Barcode scan failed: ${reason}`);
    this.name = "ScanError";
    this.reason = reason;
    this.cause = cause;
  }
}

export function isNativePlatform() {
  return globalThis.Capacitor?.isNativePlatform?.() === true;
}

let customNativeAdapter = null;

// For native builds: registerNativeScanner({ scan: async () => "4006381333931" })
// overrides the built-in ML Kit adapter.
export function registerNativeScanner(adapter) {
  customNativeAdapter = adapter;
}

function mlKitAdapter() {
  const plugin = globalThis.Capacitor?.Plugins?.BarcodeScanner;
  if (!plugin) return null;
  return {
    async scan() {
      // Android uses the Google code scanner module; install it on first use.
      if (plugin.isGoogleBarcodeScannerModuleAvailable) {
        const { available } =
          await plugin.isGoogleBarcodeScannerModuleAvailable();
        if (!available) await plugin.installGoogleBarcodeScannerModule();
      }
      const { camera } = await plugin.requestPermissions();
      if (camera !== "granted" && camera !== "limited")
        throw new ScanError("permission");
      const { barcodes } = await plugin.scan({ formats: NATIVE_FORMATS });
      const code = barcodes?.find((b) => isValidBarcode(b.rawValue))?.rawValue;
      if (!code) throw new ScanError("cancelled");
      return code;
    },
  };
}

function nativeAdapter() {
  if (!isNativePlatform()) return null;
  return customNativeAdapter ?? mlKitAdapter();
}

export function getScanMode() {
  if (nativeAdapter()) return "native";
  if (globalThis.isSecureContext && navigator.mediaDevices?.getUserMedia)
    return "web";
  return "manual";
}

// Native: opens the platform scanner UI and resolves to the barcode.
export async function scanNative() {
  const adapter = nativeAdapter();
  if (!adapter) throw new ScanError("unsupported");
  try {
    return await adapter.scan();
  } catch (error) {
    throw error instanceof ScanError ? error : new ScanError("failed", error);
  }
}

async function detectorFormats() {
  if (typeof globalThis.BarcodeDetector !== "function") return null;
  try {
    const supported = await globalThis.BarcodeDetector.getSupportedFormats();
    const formats = WEB_FORMATS.filter((f) => supported.includes(f));
    return formats.length > 0 ? formats : null;
  } catch {
    return null;
  }
}

function cameraError(error) {
  switch (error?.name) {
    case "NotAllowedError":
    case "SecurityError":
      return new ScanError("permission", error);
    case "NotFoundError":
    case "OverconstrainedError":
    case "NotReadableError":
      return new ScanError("noCamera", error);
    default:
      return new ScanError("failed", error);
  }
}

// Web: streams the rear camera into `video` and calls onDetected(code) once.
// Resolves to { stop, torchSupported, setTorch } after the camera starts.
// Abort `signal` to cancel a start that is still waiting for the camera: it
// then releases the camera without touching `video`, which a newer start may
// already be using.
export async function startWebScanner(video, { onDetected, signal }) {
  if (!navigator.mediaDevices?.getUserMedia) throw new ScanError("unsupported");

  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false,
    });
  } catch (error) {
    throw cameraError(error);
  }
  if (signal?.aborted) {
    stream.getTracks().forEach((t) => t.stop());
    throw new ScanError("cancelled");
  }

  let stopped = false;
  let timer = null;
  let zxingControls = null;
  const track = stream.getVideoTracks()[0];

  const stop = () => {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    zxingControls?.stop();
    stream.getTracks().forEach((t) => t.stop());
    // Only detach our own stream.
    if (video.srcObject === stream) video.srcObject = null;
  };
  signal?.addEventListener("abort", stop, { once: true });

  const found = (code) => {
    if (stopped || !isValidBarcode(code)) return;
    stop();
    onDetected(code);
  };

  try {
    video.setAttribute("playsinline", "");
    video.muted = true;
    video.srcObject = stream;
    await video.play();

    const formats = await detectorFormats();
    if (formats) {
      const detector = new globalThis.BarcodeDetector({ formats });
      const tick = async () => {
        if (stopped) return;
        try {
          const codes = await detector.detect(video);
          const hit = codes.find((c) => isValidBarcode(c.rawValue));
          if (hit) return found(hit.rawValue);
        } catch {
          // The frame was not ready; try the next one.
        }
        timer = setTimeout(tick, DETECT_INTERVAL_MS);
      };
      tick();
    } else {
      const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] =
        await Promise.all([import("@zxing/browser"), import("@zxing/library")]);
      if (stopped)
        return { stop, torchSupported: false, setTorch: async () => {} };
      const hints = new Map([
        [
          DecodeHintType.POSSIBLE_FORMATS,
          [
            BarcodeFormat.EAN_13,
            BarcodeFormat.EAN_8,
            BarcodeFormat.UPC_A,
            BarcodeFormat.UPC_E,
          ],
        ],
      ]);
      const reader = new BrowserMultiFormatReader(hints);
      zxingControls = await reader.decodeFromVideoElement(video, (result) => {
        if (result) found(result.getText());
      });
      if (stopped) zxingControls.stop(); // stopped while the reader started
    }
  } catch (error) {
    stop();
    if (signal?.aborted) throw new ScanError("cancelled");
    throw error instanceof ScanError ? error : new ScanError("failed", error);
  }

  const torchSupported = Boolean(track?.getCapabilities?.().torch);
  const setTorch = async (on) => {
    if (!torchSupported || stopped) return;
    await track.applyConstraints({ advanced: [{ torch: on }] });
  };

  return { stop, torchSupported, setTorch };
}
