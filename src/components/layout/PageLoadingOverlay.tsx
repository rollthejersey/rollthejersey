import { useEffect, useState, useRef } from "react";
import { useLocation } from "react-router-dom";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";

const PageLoadingOverlay = () => {
  const location = useLocation();
  const [show, setShow] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);
  const prevPath = useRef(location.pathname + location.search);

  useEffect(() => {
    const newPath = location.pathname + location.search;
    if (newPath === prevPath.current) return;
    prevPath.current = newPath;

    setShow(true);
    setFadeOut(false);

    const timer = setTimeout(() => {
      setFadeOut(true);
      const hideTimer = setTimeout(() => {
        setShow(false);
        setFadeOut(false);
      }, 400);
      return () => clearTimeout(hideTimer);
    }, 600);

    return () => clearTimeout(timer);
  }, [location.pathname, location.search]);

  if (!show) return null;

  return (
    <div
      className="fixed inset-0 z-[9998] flex items-center justify-center transition-opacity duration-400"
      style={{
        opacity: fadeOut ? 0 : 1,
        backgroundColor: "rgba(255, 255, 255, 0.85)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
      }}
    >
      <div className="w-32 h-32 md:w-52 md:h-52 lg:w-64 lg:h-64">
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
