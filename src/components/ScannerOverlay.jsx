import { useEffect, useRef, useState } from "react";
import {
  getScanMode,
  scanNative,
  startWebScanner,
} from "../services/barcodeScanner";
import { isValidBarcode } from "../lib/inventory";
import { useEscapeKey } from "../lib/useEscapeKey";
import { IconClose, IconTorch } from "./SketchIcons";
import "./ScannerOverlay.css";

// Camera scanner with a manual entry fallback. The camera is requested only
// when this overlay opens (the user tapped Scan).
//   onDetected(code)  - a valid barcode was scanned or typed
//   onTypeName()      - the user prefers to type the product name
function ScannerOverlay({ text, onDetected, onTypeName, onClose }) {
  const videoRef = useRef(null);
  const controlsRef = useRef(null);
  const [mode] = useState(getScanMode);
  // "starting" | "scanning" | "permission" | "noCamera" | "unsupported" | "failed"
  const [phase, setPhase] = useState(
    mode === "manual" ? "unsupported" : "starting",
  );
  const [attempt, setAttempt] = useState(0);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [manualError, setManualError] = useState(false);

  // Keep the latest callbacks without restarting the camera.
  const handlersRef = useRef({ onDetected, onClose });
  useEffect(() => {
    handlersRef.current = { onDetected, onClose };
  });

  useEscapeKey(true, onClose);

  useEffect(() => {
    if (mode === "manual") return undefined;
    let cancelled = false;

    const fail = (error) => {
      if (cancelled) return;
      if (error?.reason === "cancelled") {
        handlersRef.current.onClose();
        return;
      }
      setPhase(error?.reason ?? "failed");
    };

    if (mode === "native") {
      scanNative().then((code) => {
        if (!cancelled) handlersRef.current.onDetected(code);
      }, fail);
      return () => {
        cancelled = true;
      };
    }

    // Aborted on cleanup, so a start that is still waiting for the camera
    // (React StrictMode runs effects twice in development) lets go cleanly.
    const abort = new AbortController();
    startWebScanner(videoRef.current, {
      signal: abort.signal,
      onDetected: (code) => {
        if (!cancelled) handlersRef.current.onDetected(code);
      },
    }).then((controls) => {
      if (cancelled) {
        controls.stop();
        return;
      }
      controlsRef.current = controls;
      setTorchSupported(controls.torchSupported);
      setPhase("scanning");
    }, fail);

    return () => {
      cancelled = true;
      abort.abort();
      controlsRef.current?.stop();
      controlsRef.current = null;
    };
  }, [mode, attempt]);

  const toggleTorch = async () => {
    const next = !torchOn;
    try {
      await controlsRef.current?.setTorch(next);
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  };

  const submitManual = (e) => {
    e.preventDefault();
    const code = manualCode.replace(/\s+/g, "");
    if (!isValidBarcode(code)) {
      setManualError(true);
      return;
    }
    onDetected(code);
  };

  const retry = () => {
    setPhase("starting");
    setTorchOn(false);
    setAttempt((n) => n + 1);
  };

  const cameraBlocked = phase !== "starting" && phase !== "scanning";

  return (
    <div className="sheet-overlay scanner-overlay" onClick={onClose}>
      <section
        className="sheet scanner"
        role="dialog"
        aria-modal="true"
        aria-labelledby="scanner-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="sheet__header">
          <h2 id="scanner-title" className="sheet__title">
            {text.scannerTitle}
          </h2>
          {torchSupported && (
            <button
              type="button"
              className={`icon-button${torchOn ? " scanner__torch--on" : ""}`}
              onClick={toggleTorch}
              aria-pressed={torchOn}
              aria-label={torchOn ? text.torchOff : text.torchOn}
            >
              <IconTorch />
            </button>
          )}
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label={text.close}
          >
            <IconClose />
          </button>
        </header>

        <div className="sheet__body scanner__body">
          {mode === "web" && !cameraBlocked && (
            <div className="scanner__frame">
              <video
                ref={videoRef}
                className="scanner__video"
                playsInline
                muted
              />
              <span className="scanner__guide" aria-hidden="true" />
            </div>
          )}

          <p className="scanner__status pencil" role="status">
            {phase === "starting" && text.startingCamera}
            {phase === "scanning" && text.scannerHint}
          </p>

          {cameraBlocked && (
            <div className="notice" role="alert">
              <span>{text[`scan_${phase}`] ?? text.scan_failed}</span>
              {mode !== "manual" && phase !== "permission" && (
                <button type="button" className="ink-link" onClick={retry}>
                  {text.tryAgain}
                </button>
              )}
            </div>
          )}

          <form className="scanner__manual" onSubmit={submitManual} noValidate>
            <label htmlFor="manual-barcode" className="pencil">
              {text.manualLabel}
            </label>
            <div className="scanner__manual-row">
              <input
                id="manual-barcode"
                className="ruled-input"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                pattern="[0-9]*"
                maxLength={20}
                value={manualCode}
                onChange={(e) => {
                  setManualCode(e.target.value);
                  setManualError(false);
                }}
                aria-invalid={manualError}
                aria-describedby={
                  manualError ? "manual-barcode-error" : undefined
                }
              />
              <button type="submit" className="ink-button">
                {text.useCode}
              </button>
            </div>
            {manualError && (
              <p id="manual-barcode-error" className="scanner__error">
                {text.invalidCode}
              </p>
            )}
          </form>

          <button
            type="button"
            className="ink-link scanner__type-name"
            onClick={onTypeName}
          >
            {text.typeName}
          </button>
        </div>
      </section>
    </div>
  );
}

export default ScannerOverlay;
