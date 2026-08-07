import LazyImage from "@/components/LazyImage";
import { Link } from "react-router-dom";
import { transformImage, buildSrcSet } from "@/lib/image";

export interface HeroBox {
  id: string;
  label: string;
  image: string;
  link: string;
}

export interface HeroBoxesGroup {
  id: string;
  title: string;
  enabled: boolean;
  boxes: HeroBox[];
}

interface Props {
  groups: HeroBoxesGroup[];
}

const HeroBoxes = ({ groups }: Props) => {
  const visible = (groups ?? []).filter((g) => g.enabled && g.boxes?.length);
  if (visible.length === 0) return null;

  return (
    <>
      {visible.map((group) => (
        <section key={group.id} className="container mx-auto px-4 py-8 md:py-12">
          {group.title && (
            <h2 className="text-2xl md:text-3xl uppercase tracking-widest mb-6 md:mb-8 border-b border-border pb-3 text-primary font-medium">
              {group.title}
            </h2>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
            {group.boxes.map((box) => (
              <Link
                key={box.id}
                to={box.link || "#"}
                className="group block overflow-hidden bg-muted/30 transition-all duration-300 hover:shadow-lg"
              >
                <div className="aspect-square overflow-hidden">
                  {box.image ? (
                    <img
                      src={transformImage(box.image, { width: 800, quality: 80, resize: "contain" })}
                      srcSet={buildSrcSet(box.image, [400, 600, 800, 1200], 80, "contain") || undefined}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      alt={box.label}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full bg-muted" />
                  )}
                </div>
                {box.label && (
                  <div
                    className="relative overflow-hidden bg-secondary py-3 md:py-4 text-center
                               before:absolute before:inset-0 before:bg-background before:origin-left
                               before:scale-x-0 group-hover:before:scale-x-100
                               before:transition-transform before:duration-500
                               before:ease-[cubic-bezier(0.25,0.1,0.25,1)]"
                  >
                    <span className="relative z-10 text-sm md:text-base uppercase tracking-widest text-foreground">
                      {box.label}
                    </span>
                  </div>
                )}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </>
  );
};

export default HeroBoxes;
