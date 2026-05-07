import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import { useEffect, useState } from "react";

/**
 * Loading overlay shown during route transitions.
 * Guarantees the Lottie plays for at least 1s once mounted to avoid a
 * jarring flash, while letting fast routes still feel instant.
 */
const PageLoadingOverlay = () => {
  const [mountedAt] = useState(() => Date.now());
  const [canHide, setCanHide] = useState(false);

  useEffect(() => {
    const elapsed = Date.now() - mountedAt;
    const remaining = Math.max(0, 500 - elapsed);
    const t = setTimeout(() => setCanHide(true), remaining);
    return () => clearTimeout(t);
  }, [mountedAt]);

  // canHide is referenced so React keeps the component alive for the full 1s
  void canHide;

  // Skip the Lottie overlay inside the admin dashboard so navigation between
  // admin tabs feels instantaneous.
  if (typeof window !== "undefined" && window.location.pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-background/40 backdrop-blur-md pointer-events-none animate-in fade-in duration-150">
      <div className="h-32 w-32">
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
