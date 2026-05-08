import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Disable the browser's automatic scroll restoration so it doesn't
// re-scroll the page to the previous position AFTER our content
// asynchronously expands (which was landing visitors at the footer).
if (typeof window !== "undefined" && "scrollRestoration" in window.history) {
  window.history.scrollRestoration = "manual";
}

/**
 * Scrolls to the top of the page on every route change.
 * Without this, navigating from a scrolled list (e.g. shop) to a
 * product detail page lands the user mid-page or at the footer.
 */
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0 });
    // Re-assert top after async content (images, lazy sections) hydrates
    // so layout-growth doesn't shift the viewport down.
    const t1 = window.setTimeout(() => window.scrollTo(0, 0), 100);
    const t2 = window.setTimeout(() => window.scrollTo(0, 0), 400);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [pathname]);
  return null;
};

export default ScrollToTop;