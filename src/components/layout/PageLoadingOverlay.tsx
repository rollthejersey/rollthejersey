import { lazy, Suspense, useEffect, useState } from "react";

const DotLottieReact = lazy(() =>
  import("@lottiefiles/dotlottie-react").then((m) => ({ default: m.DotLottieReact })),
);

/**
 * Loading overlay shown during route transitions.
 * Stays invisible for fast (cached) routes and only fades in when the next
 * page genuinely takes a moment to arrive.
 */
const PageLoadingOverlay = () => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setShow(true), 250);
    return () => clearTimeout(t);
  }, []);

  if (typeof window !== "undefined" && window.location.pathname.startsWith("/rtj-admin")) {
    return null;
  }

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-background/40 backdrop-blur-md pointer-events-none animate-in fade-in duration-150">
      <div className="h-32 w-32">
        <Suspense fallback={null}>
          <DotLottieReact
            src="https://lottie.host/1de4ae30-ec62-42bd-ad29-b2b3628b6f49/gf6zCcuvTE.lottie"
            loop
            autoplay
          />
        </Suspense>
      </div>
    </div>
  );
};

export default PageLoadingOverlay;
