import { useEffect, useRef, useState } from "react";
import { ShoppingBag } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/hooks/useCart";
import CartDrawer from "./CartDrawer";

type Pos = { x: number; y: number };

const STORAGE_KEY = "rtj-floating-pos";
const CUSTOMIZED_KEY = "rtj-floating-customized";
const BTN_DESKTOP = 56;
const BTN_MOBILE = 44;
const GAP = 96; // ~1 inch between cart and whatsapp
const MARGIN = 16;

const useBtnSize = () => {
  const [size, setSize] = React.useState(BTN_DESKTOP);
  React.useEffect(() => {
    const update = () => setSize(window.innerWidth < 640 ? BTN_MOBILE : BTN_DESKTOP);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return size;
};

const defaultPos = (): { wa: Pos; bag: Pos } => {
  const h = typeof window !== "undefined" ? window.innerHeight : 768;
  const x = MARGIN;
  const yBag = Math.round(h / 2 - BTN / 2);
  const yWa = yBag + BTN + GAP;
  return { wa: { x, y: yWa }, bag: { x, y: yBag } };
};

const clamp = (p: Pos): Pos => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  return {
    x: Math.max(MARGIN, Math.min(w - BTN - MARGIN, p.x)),
    y: Math.max(MARGIN, Math.min(h - BTN - MARGIN, p.y)),
  };
};

interface DraggableProps {
  id: "wa" | "bag";
  pos: Pos;
  setPos: (p: Pos) => void;
  onThrow: () => void;
  onDragEnd?: () => void;
  children: React.ReactNode;
  ariaLabel: string;
  href?: string;
  external?: boolean;
  bgClass: string;
  badge?: number;
  onTap?: () => void;
  spawnKey?: number;
}

const Draggable = ({ pos, setPos, onThrow, onDragEnd, children, ariaLabel, href, external, bgClass, badge, onTap, spawnKey }: DraggableProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, moved: false, startX: 0, startY: 0, offX: 0, offY: 0, lastX: 0, lastY: 0, lastT: 0, vx: 0, vy: 0 });
  const [flying, setFlying] = useState(false);
  const [hidden, setHidden] = useState(false);

  const onPointerDown = (e: React.PointerEvent) => {
    if (flying) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = {
      active: true, moved: false,
      startX: e.clientX, startY: e.clientY,
      offX: e.clientX - pos.x, offY: e.clientY - pos.y,
      lastX: e.clientX, lastY: e.clientY, lastT: performance.now(),
      vx: 0, vy: 0,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current.active) return;
    const dx = e.clientX - drag.current.startX;
    const dy = e.clientY - drag.current.startY;
    if (!drag.current.moved && Math.hypot(dx, dy) > 6) drag.current.moved = true;
    if (drag.current.moved) {
      const now = performance.now();
      const dt = Math.max(1, now - drag.current.lastT);
      drag.current.vx = (e.clientX - drag.current.lastX) / dt;
      drag.current.vy = (e.clientY - drag.current.lastY) / dt;
      drag.current.lastX = e.clientX;
      drag.current.lastY = e.clientY;
      drag.current.lastT = now;
      setPos(clamp({ x: e.clientX - drag.current.offX, y: e.clientY - drag.current.offY }));
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const wasMoved = drag.current.moved;
    const speed = Math.hypot(drag.current.vx, drag.current.vy); // px/ms
    drag.current.active = false;
    if (!wasMoved) {
      if (onTap) onTap();
      else if (href) window.open(href, external ? "_blank" : "_self", external ? "noopener,noreferrer" : "");
      return;
    }
    e.preventDefault();
    onDragEnd?.();
    if (speed > 0.9) {
      // Throw: fly off-screen, trigger celebration, hide, then respawn
      setFlying(true);
      const fx = pos.x + drag.current.vx * 600;
      const fy = pos.y + drag.current.vy * 600;
      const el = ref.current;
      if (el) {
        el.style.transition = "transform 0.55s cubic-bezier(0.4,0,0.2,1), opacity 0.55s";
        el.style.transform = `translate(${fx - pos.x}px, ${fy - pos.y}px) rotate(${drag.current.vx * 200}deg)`;
        el.style.opacity = "0";
      }
      onThrow();
      setTimeout(() => {
        if (el) {
          el.style.transition = "none";
          el.style.transform = "";
          el.style.opacity = "";
        }
        setHidden(true);
        setFlying(false);
      }, 600);
    }
  };

  // Respawn animation: when spawnKey changes, briefly unhide with scale-in
  useEffect(() => {
    if (spawnKey === undefined) return;
    setHidden(false);
  }, [spawnKey]);

  if (hidden) return null;

  return (
    <div
      ref={ref}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      className={`fixed z-[60] flex items-center justify-center rounded-none shadow-[0_8px_24px_-8px_hsl(var(--foreground)/0.4)] border-2 border-foreground ${bgClass} touch-none select-none cursor-grab active:cursor-grabbing`}
      style={{
        left: pos.x, top: pos.y, width: BTN, height: BTN,
        animation: spawnKey ? "rtj-spawn 0.5s cubic-bezier(0.34,1.56,0.64,1)" : undefined,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {children}
      {badge !== undefined && badge > 0 && (
        <span className="absolute -top-2 -right-2 min-w-[20px] h-5 px-1 rounded-none bg-foreground text-background text-[10px] font-medium flex items-center justify-center">
          {badge}
        </span>
      )}
    </div>
  );
};

const Celebration = ({ show }: { show: boolean }) => {
  if (!show) return null;
  const pieces = Array.from({ length: 40 });
  return (
    <div className="fixed inset-0 z-[70] pointer-events-none overflow-hidden">
      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className="uppercase tracking-widest text-foreground font-normal"
          style={{
            fontSize: "clamp(3rem, 12vw, 8rem)",
            animation: "rtj-goal 1.6s cubic-bezier(0.2,0.8,0.2,1) forwards",
            textShadow: "0 4px 20px hsl(var(--secondary))",
          }}
        >
          GOAL!
        </span>
      </div>
      {pieces.map((_, i) => {
        const left = Math.random() * 100;
        const delay = Math.random() * 0.3;
        const dur = 1.2 + Math.random() * 0.8;
        const rot = Math.random() * 720 - 360;
        const colors = ["hsl(var(--foreground))", "hsl(var(--secondary))", "hsl(var(--muted))"];
        const bg = colors[i % colors.length];
        const size = 6 + Math.random() * 8;
        return (
          <span
            key={i}
            style={{
              position: "absolute",
              left: `${left}%`,
              top: "-20px",
              width: size,
              height: size * 1.4,
              background: bg,
              animation: `rtj-confetti ${dur}s ${delay}s ease-in forwards`,
              transform: `rotate(${rot}deg)`,
            }}
          />
        );
      })}
      <style>{`
        @keyframes rtj-goal {
          0% { opacity: 0; transform: scale(0.4) rotate(-8deg); }
          25% { opacity: 1; transform: scale(1.15) rotate(2deg); }
          60% { opacity: 1; transform: scale(1) rotate(0); }
          100% { opacity: 0; transform: scale(1.05) translateY(-20px); }
        }
        @keyframes rtj-confetti {
          0% { transform: translateY(0) rotate(0); opacity: 1; }
          100% { transform: translateY(110vh) rotate(720deg); opacity: 0.8; }
        }
      `}</style>
    </div>
  );
};

const FloatingButtons = () => {
  const [customized, setCustomized] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return localStorage.getItem(CUSTOMIZED_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [positions, setPositions] = useState(() => {
    if (typeof window === "undefined") return defaultPos();
    try {
      const isCustom = localStorage.getItem(CUSTOMIZED_KEY) === "1";
      const raw = localStorage.getItem(STORAGE_KEY);
      if (isCustom && raw) {
        const p = JSON.parse(raw);
        return { wa: clamp(p.wa), bag: clamp(p.bag) };
      }
    } catch {}
    return defaultPos();
  });
  const [celebrate, setCelebrate] = useState(false);
  const [spawnKey, setSpawnKey] = useState(0);
  const [cartOpen, setCartOpen] = useState(false);
  const { cartCount } = useCart();

  const { data: whatsapp } = useQuery({
    queryKey: ["floating-whatsapp"],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("social_links")
        .select("url")
        .eq("platform", "whatsapp")
        .eq("is_active", true)
        .maybeSingle();
      return (data?.url as string) ?? null;
    },
    staleTime: 10 * 60 * 1000,
  });

  useEffect(() => {
    if (!customized) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(positions)); } catch {}
  }, [positions, customized]);

  useEffect(() => {
    const onResize = () => {
      if (customized) {
        setPositions((p) => ({ wa: clamp(p.wa), bag: clamp(p.bag) }));
      } else {
        setPositions(defaultPos());
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [customized]);

  const markCustomized = () => {
    setCustomized(true);
    try { localStorage.setItem(CUSTOMIZED_KEY, "1"); } catch {}
  };

  const triggerCelebration = () => {
    setCelebrate(false);
    requestAnimationFrame(() => {
      setCelebrate(true);
      setTimeout(() => setCelebrate(false), 1700);
    });
    // After celebration, respawn buttons at default position with animation
    setTimeout(() => {
      setPositions(defaultPos());
      setCustomized(false);
      try {
        localStorage.removeItem(CUSTOMIZED_KEY);
        localStorage.removeItem(STORAGE_KEY);
      } catch {}
      setSpawnKey((k) => k + 1);
    }, 1700);
  };

  return (
    <>
      {whatsapp && (
        <Draggable
          id="wa"
          pos={positions.wa}
          setPos={(p) => setPositions((s) => ({ ...s, wa: p }))}
          onThrow={triggerCelebration}
          onDragEnd={markCustomized}
          ariaLabel="WhatsApp"
          href={whatsapp}
          external
          bgClass="bg-secondary text-secondary-foreground"
          spawnKey={spawnKey}
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347zM12.057 21.785h-.005a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.889-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884zm8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.473-8.413z" />
          </svg>
        </Draggable>
      )}
      <Draggable
        id="bag"
        pos={positions.bag}
        setPos={(p) => setPositions((s) => ({ ...s, bag: p }))}
        onThrow={triggerCelebration}
        onDragEnd={markCustomized}
        ariaLabel="Cart"
        onTap={() => setCartOpen(true)}
        bgClass="bg-background text-foreground"
        badge={cartCount}
        spawnKey={spawnKey}
      >
        <ShoppingBag className="h-6 w-6" />
      </Draggable>
      <Celebration show={celebrate} />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      <style>{`
        @keyframes rtj-spawn {
          0% { opacity: 0; transform: scale(0.2) rotate(-180deg); }
          60% { opacity: 1; transform: scale(1.15) rotate(10deg); }
          100% { opacity: 1; transform: scale(1) rotate(0); }
        }
      `}</style>
    </>
  );
};

export default FloatingButtons;