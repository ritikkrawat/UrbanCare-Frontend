// Radix popovers/dropdowns, cmdk and Recharts measure themselves with ResizeObserver and can
// change size inside the same callback. Chrome then fires a harmless window error,
// "ResizeObserver loop completed with undelivered notifications", which Create React App's
// development overlay shows as a full-screen crash.
//
// Delivering the callbacks on the next animation frame breaks that loop, so the error never
// happens (in development or production). Callbacks are skipped once the observer is
// disconnected, so nothing runs for components that have already unmounted.

if (typeof window !== "undefined" && window.ResizeObserver && !window.ResizeObserver.isDeferred) {
  const NativeResizeObserver = window.ResizeObserver;

  class DeferredResizeObserver extends NativeResizeObserver {
    constructor(callback) {
      super((entries, observer) => {
        window.requestAnimationFrame(() => {
          if (!observer.disconnected) callback(entries, observer);
        });
      });
      this.disconnected = false;
    }

    observe(...args) {
      this.disconnected = false;
      super.observe(...args);
    }

    disconnect() {
      this.disconnected = true;
      super.disconnect();
    }
  }

  DeferredResizeObserver.isDeferred = true;
  window.ResizeObserver = DeferredResizeObserver;
}
