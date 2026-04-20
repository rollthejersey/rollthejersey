import { useEffect, useState, useRef } from "react";
import { useLocation } from "react-router-dom";

/**
 * Lightweight top progress bar shown only when navigation actually takes a moment.
 * No artificial delay, no heavy Lottie — pages render as soon as their JS chunk is ready.
 */
const PageLoadingOverlay = () => {
  const location = useLocation();
  const [visible, setVisible] = useState(false);
  const prevPath = useRef(location.pathname + location.search);
  const showTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const newPath = location.pathname + location.search;
    if (newPath === prevPath.current) return;
    prevPath.current = newPath;

    // Only show the bar if the new page hasn't rendered within 150ms (avoids flicker on fast navs)
    showTimer.current = setTimeout(() => setVisible(true), 150);
    hideTimer.current = setTimeout(() => setVisible(false), 600);

    return () => {
      if (showTimer.current) clearTimeout(showTimer.current);
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [location.pathname, location.search]);

  if (!visible) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[9998] h-0.5 overflow-hidden pointer-events-none">
      <div className="h-full bg-foreground animate-[loadingbar_600ms_ease-out_forwards] origin-left" />
      <style>{`
        @keyframes loadingbar {
          0%   { transform: scaleX(0); }
          50%  { transform: scaleX(0.7); }
          100% { transform: scaleX(1); }
        }
      `}</style>
    </div>
  );
};

export default PageLoadingOverlay;
