import { ImgHTMLAttributes, useEffect, useRef, useState } from "react";
import { useImageSettings, DEFAULT_IMAGE_SETTINGS } from "@/hooks/useImageSettings";

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  /** Set for above-the-fold images — skips lazy loading and the reveal effect. */
  priority?: boolean;
  wrapperClassName?: string;
};

/**
 * Image with admin-configurable lazy loading + reveal animation.
 * Effects, duration, easing and the on/off switch come from the
 * `image_optimization` table (Admin → Image Optimization).
 */
const LazyImage = ({ priority, wrapperClassName, className, style, onLoad, ...props }: Props) => {
  const { data } = useImageSettings();
  const s = data ?? DEFAULT_IMAGE_SETTINGS;
  const ref = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);

  const animate = s.lazy_loading_enabled && s.effect !== "none" && !priority;

  // Cached images can finish before React attaches onLoad.
  useEffect(() => {
    if (ref.current?.complete) setLoaded(true);
  }, [props.src]);

  const hidden: React.CSSProperties = !animate
    ? {}
    : s.effect === "blur"
      ? { opacity: 0, filter: `blur(${s.blur_amount}px)`, transform: "scale(1.02)" }
      : s.effect === "zoom"
        ? { opacity: 0, transform: "scale(1.06)" }
        : s.effect === "fade-up"
          ? { opacity: 0, transform: "translateY(14px)" }
          : { opacity: 0 };

  // Leave transform/filter unset once revealed so hover utility classes still work.
  const shown: React.CSSProperties = {
    opacity: 1,
    filter: s.effect === "blur" ? "blur(0px)" : undefined,
  };

  return (
    <img
      ref={ref}
      {...props}
      loading={priority ? "eager" : s.lazy_loading_enabled ? "lazy" : "eager"}
      decoding={priority ? "sync" : "async"}
      // @ts-expect-error - valid HTML attribute, not in React 18 types
      fetchpriority={priority ? "high" : undefined}
      className={className}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      style={{
        backgroundColor: animate && !loaded ? s.placeholder_color : undefined,
        transition: animate
          ? `opacity ${s.duration_ms}ms ${s.easing}, filter ${s.duration_ms}ms ${s.easing}, transform ${s.duration_ms}ms ${s.easing}`
          : undefined,
        ...(animate ? (loaded ? shown : hidden) : {}),
        ...style,
      }}
    />
  );
};

export default LazyImage;