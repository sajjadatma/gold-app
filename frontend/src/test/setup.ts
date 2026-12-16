// jsdom polyfills required by Radix UI components in unit tests.
if (typeof window !== "undefined") {
  window.HTMLElement.prototype.scrollIntoView = () => {}

  if (!("PointerEvent" in window)) {
    // Radix listens for pointer events; jsdom has no PointerEvent.
    ;(window as { PointerEvent?: unknown }).PointerEvent = MouseEvent
  }

  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false
    Element.prototype.setPointerCapture = () => {}
    Element.prototype.releasePointerCapture = () => {}
  }

  if (!("ResizeObserver" in window)) {
    class ResizeObserverPolyfill {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    ;(window as { ResizeObserver?: unknown }).ResizeObserver =
      ResizeObserverPolyfill
  }
}

export {}
