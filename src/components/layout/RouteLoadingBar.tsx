import { useEffect, useState, useRef } from "react";
import { useLocation } from "react-router-dom";

const RouteLoadingBar = () => {
  const location = useLocation();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const timeoutRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    // Start loading
    setVisible(true);
    setProgress(0);

    // Animate to ~80% quickly
    rafRef.current = requestAnimationFrame(() => {
      setProgress(15);
      timeoutRef.current = window.setTimeout(() => setProgress(45), 25);
      const t2 = window.setTimeout(() => setProgress(75), 100);
      const t3 = window.setTimeout(() => setProgress(88), 200);

      // Complete
      const t4 = window.setTimeout(() => {
        setProgress(100);
        const t5 = window.setTimeout(() => {
          setVisible(false);
          setProgress(0);
        }, 150);
        return () => clearTimeout(t5);
      }, 250);

      return () => {
        clearTimeout(t2);
        clearTimeout(t3);
        clearTimeout(t4);
      };
    });

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [location.pathname + location.search]);

  if (!visible && progress === 0) return null;

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[9999] h-[2.5px] pointer-events-none"
      style={{ opacity: visible ? 1 : 0, transition: "opacity 0.3s ease-out" }}
    >
      <div
        className="h-full bg-foreground"
        style={{
          width: `${progress}%`,
          transition: progress === 0
            ? "none"
            : progress === 100
              ? "width 0.1s ease-out"
              : "width 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
        }}
      />
    </div>
  );
};

export default RouteLoadingBar;
