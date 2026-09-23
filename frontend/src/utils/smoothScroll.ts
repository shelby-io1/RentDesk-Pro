// WebView2 (Chromium) handles hardware-accelerated mouse wheel scrolling natively at 60-120fps.
// Disabling JS wheel interceptor prevents main thread event blocking and getComputedStyle layout thrashing.

export function installSmoothWheelScroll(): () => void {
  return () => {};
}
