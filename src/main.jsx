import React from "react";
import ReactDOM from "react-dom/client";
// First, so the install prompt event is caught before React mounts.
import "./lib/install";
import App from "./App.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import "./index.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/list/new" />} />
          {/* One route so App stays mounted when switching List <-> Inventory
              (/list/:id and /list/:id/inventory). */}
          <Route path="/list/:id/*" element={<App />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>,
);
