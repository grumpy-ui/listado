import React from "react";
import { SketchUnderline } from "./SketchIcons";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Log the error to console for debugging
    console.error("Error caught by boundary:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      // You can render any custom fallback UI
      return (
        <div className="fallback" role="alert">
          <h2 className="fallback__title">Something went wrong</h2>
          <SketchUnderline width="160" />
          <p className="fallback__text">
            Don't worry, it's not your fault! The app encountered an unexpected
            error.
          </p>
          <button
            type="button"
            className="ink-button ink-button--primary"
            onClick={() => window.location.reload()}
          >
            Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
