import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useSiteConfig } from "@/hooks/useSiteConfig";
import { ChevronLeft, ChevronRight } from "lucide-react";

const INTERVAL = 5000;

function getMediaType(url: string): "image" | "video" | "gif" {
  const lower = url.toLowerCase();
  if (lower.includes(".gif")) return "gif";
  if (lower.includes(".mp4") || lower.includes(".webm") || lower.includes(".mov")) return "video";
  return "image";
}

const HeroBanner = () => {
  const { data: hero } = useSiteConfig("hero");
  const h = hero as any;
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState<"next" | "prev">("next");
  const touchStart = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval>>();

  const images: string[] = h?.images?.length ? h.images : h?.image_url ? [h.image_url] : [];

  const go = useCallback((idx: number, dir: "next" | "prev") => {
    setDirection(dir);
    setCurrent(idx);
  }, []);

  const next = useCallback(() => {
    if (images.length <= 1) return;
    go((current + 1) % images.length, "next");
  }, [current, images.length, go]);

  const prev = useCallback(() => {
    if (images.length <= 1) return;
    go((current - 1 + images.length) % images.length, "prev");
  }, [current, images.length, go]);

  // Auto-rotate
  useEffect(() => {
    if (images.length <= 1) return;
    timerRef.current = setInterval(next, INTERVAL);
    return () => clearInterval(timerRef.current);
  }, [next, images.length]);

  if (!h || images.length === 0) return null;

  return (
    <section
      className="relative w-full bg-foreground"
      role="region"
      aria-roledescription="carousel"
      aria-label="Hero banner"
      onTouchStart={(e) => { touchStart.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const diff = e.changedTouches[0].clientX - touchStart.current;
        if (Math.abs(diff) > 50) {
          diff < 0 ? next() : prev();
        }
      }}
    >
      {/* Media */}
      <div className="relative flex w-full items-start justify-center bg-foreground min-h-[60vw] sm:min-h-0">
        {images.map((src, i) => {
          const type = getMediaType(src);
          const visibilityClass = i === current
            ? "opacity-100 relative z-[1]"
            : "opacity-0 absolute inset-0 z-0 pointer-events-none";
          const mediaClass = `mx-auto w-full max-h-[calc(100vh-4rem)] object-cover sm:object-contain object-top transition-opacity duration-700 ease-in-out ${visibilityClass}`;

          if (type === "video") {
            return (
              <video
                key={i}
                src={src}
                autoPlay
                muted
                loop
                playsInline
                className={mediaClass}
              />
            );
          }

          return (
            <img
              key={i}
              src={src}
              alt={`Hero slide ${i + 1}`}
              loading={i === 0 ? "eager" : "lazy"}
              className={mediaClass}
            />
          );
        })}
      </div>

      {/* Overlay */}
      <div className="absolute inset-0 bg-foreground/40 z-[2]" />

      {/* Content */}
      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-4 sm:px-6">
        {h.subtitle && (
          <span className="text-background/60 text-xs md:text-sm uppercase tracking-[0.4em] mb-4 font-normal">
            {h.subtitle}
          </span>
        )}
        <h1 className="text-background text-3xl md:text-5xl lg:text-7xl font-semibold tracking-tight max-w-4xl leading-[1.1]">
          {h.title}
        </h1>
        {h.subtitle && (
          <p className="text-background/70 mt-4 text-sm md:text-lg max-w-lg font-normal leading-relaxed">
            {h.subtitle}
          </p>
        )}
        {h.button_link && (
          <Link to={h.button_link} className="mt-8">
            <Button size="lg" className="bg-background text-foreground hover:bg-background/90" arrow>
              {h.button_text || "Shop Now"}
            </Button>
          </Link>
        )}
      </div>

      {/* Nav arrows */}
      {images.length > 1 && (
        <>
          <button
            onClick={prev}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-background/20 hover:bg-background/40 backdrop-blur-sm p-2 rounded-full transition-all duration-200"
            aria-label="Previous slide"
          >
            <ChevronLeft className="h-5 w-5 text-background" />
          </button>
          <button
            onClick={next}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-background/20 hover:bg-background/40 backdrop-blur-sm p-2 rounded-full transition-all duration-200"
            aria-label="Next slide"
          >
            <ChevronRight className="h-5 w-5 text-background" />
          </button>

          {/* Dots */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex gap-2">
            {images.map((_, i) => (
              <button
                key={i}
                onClick={() => go(i, i > current ? "next" : "prev")}
                className={`h-2 rounded-full transition-all duration-300 ${
                  i === current ? "w-6 bg-background" : "w-2 bg-background/40"
                }`}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === current}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
};

export default HeroBanner;
