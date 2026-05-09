import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useSiteConfig } from "@/hooks/useSiteConfig";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { transformImage, buildHeroSrcSet } from "@/lib/image";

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

  // Track viewport so mobile gets its own dedicated hero media set.
  const [isMobile, setIsMobile] = useState<boolean>(
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const desktopImages: string[] = h?.images?.length ? h.images : h?.image_url ? [h.image_url] : [];
  const mobileImages: string[] = h?.mobile_images?.length ? h.mobile_images : [];
  // On mobile we ONLY show mobile-specific media. If admin hasn't uploaded
  // any mobile hero images, the hero is hidden on phones (desktop hero is
  // never shown on phones).
  const images: string[] = isMobile ? mobileImages : desktopImages;

  // Reset slide index when image set switches between mobile/desktop
  useEffect(() => { setCurrent(0); }, [isMobile, images.length]);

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

  useEffect(() => {
    if (images.length <= 1) return;
    timerRef.current = setInterval(next, INTERVAL);
    return () => clearInterval(timerRef.current);
  }, [next, images.length]);

  if (!h || images.length === 0) return null;

  return (
    <section
      className="relative w-full overflow-hidden"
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
      {/* Media — fills entire section */}
      <div className="relative w-full">
        {images.map((src, i) => {
          const type = getMediaType(src);
          const visibilityClass = i === current
            ? "opacity-100 relative z-[1]"
            : "opacity-0 absolute inset-0 z-0 pointer-events-none";
          // Never crop the hero image — always fully visible. The section
          // shrinks vertically on smaller screens to fit the image's aspect
          // ratio at the available width.
          const mediaClass = `w-full h-auto max-h-[calc(100vh-4rem)] object-contain object-top transition-opacity duration-700 ease-in-out ${visibilityClass}`;

          if (type === "video") {
            return (
              <video
                key={i}
                src={src}
                autoPlay
                muted
                loop
                playsInline
                style={{ aspectRatio: isMobile ? "1 / 1" : "16 / 7" }}
                className={mediaClass}
              />
            );
          }

          return (
            <img
              key={i}
              src={transformImage(src, { width: 1280, quality: 80, resize: "contain" })}
              srcSet={buildHeroSrcSet(src) || undefined}
              sizes="100vw"
              alt={`Hero slide ${i + 1}`}
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "auto"}
              decoding={i === 0 ? "sync" : "async"}
              // Intrinsic dimensions reserve layout space and keep CLS near 0.
              // Ratio matches the 16:7 admin upload guideline.
              width={isMobile ? 800 : 1920}
              height={isMobile ? 800 : 840}
              style={{ aspectRatio: isMobile ? "1 / 1" : "16 / 7" }}
              className={mediaClass}
            />
          );
        })}

        {/* Overlay */}
        <div className="absolute inset-0 bg-foreground/40 z-[2]" />

        {/* All content inside the image — constrained to center third */}
        <div className="absolute inset-y-0 left-1/3 right-1/3 z-10 flex flex-col items-center justify-center text-center px-3 sm:px-4">
          <h1 className="text-background text-[clamp(1.15rem,3vw,2.75rem)] sm:text-[clamp(1.35rem,3.2vw,3rem)] lg:text-5xl xl:text-6xl tracking-tight leading-[1.1] font-normal">
            {h.title}
          </h1>
          {/* Mobile-only subtitle — blank on phones if not set */}
          {h.mobile_subtitle && (
            <p className="sm:hidden text-background/70 mt-2 font-normal leading-relaxed text-[clamp(0.7rem,2vw,1rem)]">
              {h.mobile_subtitle}
            </p>
          )}
          {/* Tablet/desktop subtitle */}
          {h.subtitle && (
            <p className="hidden sm:block text-background/70 mt-3 lg:mt-4 font-normal leading-relaxed text-[0.8rem] md:text-sm lg:text-xl xl:text-xl">
              {h.subtitle}
            </p>
          )}
          {h.button_link && (
            <Link to={h.button_link} className="hidden sm:inline-block mt-3 sm:mt-6 lg:mt-8">
              <Button size="sm" variant="outline" className="bg-background text-foreground border-2 border-muted text-[10px] sm:text-[clamp(0.65rem,1vw,0.85rem)] h-7 px-3 sm:h-9 sm:px-5 md:h-10 md:px-6 lg:text-base lg:h-12 lg:px-8 xl:text-lg xl:h-14 xl:px-10" arrow>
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

            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-2">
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
      </div>
    </section>
  );
};

export default HeroBanner;
