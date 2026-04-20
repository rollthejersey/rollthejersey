import { useEffect, useState, useRef } from "react";
import { useLocation } from "react-router-dom";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";

/**
 * Lottie loading overlay with blurred backdrop shown during page transitions.
 * Only appears if navigation takes longer than 120ms (avoids flicker on fast navs).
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

    if (showTimer.current) clearTimeout(showTimer.current);
    if (hideTimer.current) clearTimeout(hideTimer.current);

    // Show overlay only if page hasn't settled within 120ms
    showTimer.current = setTimeout(() => setVisible(true), 120);
    // Auto-hide shortly after — new page is mounted by then
    hideTimer.current = setTimeout(() => setVisible(false), 650);

    return () => {
      if (showTimer.current) clearTimeout(showTimer.current);
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [location.pathname, location.search]);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-background/40 backdrop-blur-md pointer-events-none animate-in fade-in duration-150">
      <div className="w-32 h-32">
        <DotLottieReact
          src="https://lottie.host/1de4ae30-ec62-42bd-ad29-b2b3628b6f49/gf6zCcuvTE.lottie"
          loop
          autoplay
        />
      </div>
    </div>
  );
};

export default PageLoadingOverlay;
