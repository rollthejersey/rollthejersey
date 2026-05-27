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
const GAP = 96;
const MARGIN = 16;

const getBtnSize = () =>
  typeof window !== "undefined" && window.innerWidth < 640 ? BTN_MOBILE : BTN_DESKTOP;

const defaultPos = (btnSize: number): { wa: Pos; bag: Pos } => {
  const h = typeof window !== "undefined" ? window.innerHeight : 768;
  const x = MARGIN;
  const yBag = Math.round(h / 2 - btnSize / 2);
  const yWa = yBag + btnSize + GAP;
  return { wa: { x, y: yWa }, bag: { x, y: yBag } };
};

const clamp = (p: Pos, btnSize: number): Pos => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  return {
    x: Math.max(MARGIN, Math.min(w - btnSize - MARGIN, p.x)),
    y: Math.max(MARGIN, Math.min(h - btnSize - MARGIN, p.y)),
  };
};

interface DraggableProps {
  id: "wa" | "bag";
  pos: Pos;
  btnSize: number;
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

const Draggable = ({ pos, btnSize, setPos, onThrow, onDragEnd, children, ariaLabel, href, external, bgClass, badge, onTap, spawnKey }: DraggableProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, moved: false, startX: 0, startY: 0, offX: 0, offY: 0, lastX: 0, lastY: 0, lastT: 0, vx: 0, vy: 0 });
  const liveRef = useRef<Pos>(pos);
  const rafRef = useRef<number | null>(null);
  const pendingRef = useRef<Pos | null>(null);
  const [flying, setFlying] = useState(false);
  const [hidden, setHidden] = useState(false);

  // Keep DOM in sync when pos changes from outside (resize, reset)
  useEffect(() => {
    liveRef.current = pos;
    const el = ref.current;
    if (el && !drag.current.active) {
      el.style.left = `${pos.x}px`;
      el.style.top = `${pos.y}px`;
    }
  }, [pos]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (flying) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    const cur = liveRef.current;
    drag.current = {
      active: true, moved: false,
      startX: e.clientX, startY: e.clientY,
      offX: e.clientX - cur.x, offY: e.clientY - cur.y,
      lastX: e.clientX, lastY: e.clientY, lastT: performance.now(),
      vx: 0, vy: 0,
    };
    const el = ref.current;
    if (el) el.style.transition = "none";
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current.active) return;
    const dx = e.clientX - drag.current.startX;
    const dy = e.clientY - drag.current.startY;
    if (!drag.current.moved && Math.hypot(dx, dy) > 4) drag.current.moved = true;
    if (drag.current.moved) {
      const now = performance.now();
      const dt = Math.max(1, now - drag.current.lastT);
      // Exponential smoothing for velocity
      const nvx = (e.clientX - drag.current.lastX) / dt;
      const nvy = (e.clientY - drag.current.lastY) / dt;
      drag.current.vx = drag.current.vx * 0.6 + nvx * 0.4;
      drag.current.vy = drag.current.vy * 0.6 + nvy * 0.4;
      drag.current.lastX = e.clientX;
      drag.current.lastY = e.clientY;
      drag.current.lastT = now;
      const next = clamp({ x: e.clientX - drag.current.offX, y: e.clientY - drag.current.offY }, btnSize);
      pendingRef.current = next;
      liveRef.current = next;
      if (rafRef.current == null) {
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          const p = pendingRef.current;
          const el = ref.current;
          if (p && el) {
            el.style.left = `${p.x}px`;
            el.style.top = `${p.y}px`;
          }
        });
      }
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const wasMoved = drag.current.moved;
    const speed = Math.hypot(drag.current.vx, drag.current.vy);
    drag.current.active = false;
    if (!wasMoved) {
      if (onTap) onTap();
      else if (href) window.open(href, external ? "_blank" : "_self", external ? "noopener,noreferrer" : "");
      return;
    }
    e.preventDefault();
    // Commit final position to React state
    const finalPos = liveRef.current;
    setPos(finalPos);
    onDragEnd?.();
    if (speed > 0.55) {
      setFlying(true);
      const fx = finalPos.x + drag.current.vx * 600;
      const fy = finalPos.y + drag.current.vy * 600;
      const el = ref.current;
      if (el) {
        el.style.transition = "transform 0.55s cubic-bezier(0.4,0,0.2,1), opacity 0.55s";
        el.style.transform = `translate(${fx - finalPos.x}px, ${fy - finalPos.y}px) rotate(${drag.current.vx * 200}deg)`;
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

  useEffect(() => {
    if (spawnKey === undefined) return;
    setHidden(false);
  }, [spawnKey]);

  if (hidden) return null;

  const isMobile = btnSize === BTN_MOBILE;

  return (
    <div
      ref={ref}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      className={`fixed z-[60] flex items-center justify-center rounded-full shadow-[0_8px_24px_-8px_hsl(var(--foreground)/0.4)] border-2 border-foreground ${bgClass} touch-none select-none cursor-grab active:cursor-grabbing`}
      style={{
        left: pos.x, top: pos.y, width: btnSize, height: btnSize,
        animation: spawnKey ? "rtj-spawn 0.5s cubic-bezier(0.34,1.56,0.64,1)" : undefined,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div className={isMobile ? "scale-90" : ""}>
        {children}
      </div>
      {badge !== undefined && badge > 0 && (
        <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-foreground text-background text-[9px] font-medium flex items-center justify-center">
          {badge}
        </span>
      )}
    </div>
  );
};

const Celebration = ({ show }: { show: boolean }) => {
  if (!show) return null;
  const confettiCount = 60;
  const colors = ["hsl(var(--foreground))", "hsl(var(--secondary))", "hsl(var(--muted))", "hsl(var(--accent))", "#e11d48"];
  return (
    <div className="fixed inset-0 z-[70] pointer-events-none overflow-hidden">
      {/* Shockwave rings */}
      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className="absolute rounded-full border-2 border-foreground/20"
          style={{
            width: 100, height: 100,
            animation: "rtj-shockwave 1.2s cubic-bezier(0.2,0.8,0.2,1) forwards",
          }}
        />
        <span
          className="absolute rounded-full border-2 border-foreground/10"
          style={{
            width: 100, height: 100,
            animation: "rtj-shockwave 1.5s 0.15s cubic-bezier(0.2,0.8,0.2,1) forwards",
          }}
        />
      </div>
      {/* GOAL text */}
      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className="uppercase tracking-widest text-foreground font-normal"
          style={{
            fontSize: "clamp(3rem, 14vw, 9rem)",
            animation: "rtj-goal 1.8s cubic-bezier(0.2,0.8,0.2,1) forwards",
            textShadow: "0 6px 30px hsl(var(--secondary)/0.6), 0 0 60px hsl(var(--secondary)/0.3)",
            WebkitTextStroke: "1px hsl(var(--foreground)/0.1)",
          }}
        >
          GOAL!
        </span>
      </div>
      {/* Confetti */}
      {Array.from({ length: confettiCount }).map((_, i) => {
        const left = Math.random() * 100;
        const delay = Math.random() * 0.4;
        const dur = 1.4 + Math.random() * 1.0;
        const rot = Math.random() * 1080 - 540;
        const bg = colors[i % colors.length];
        const size = 5 + Math.random() * 10;
        const shape = Math.random() > 0.5 ? "50%" : "0";
        return (
          <span
            key={i}
            style={{
              position: "absolute",
              left: `${left}%`,
              top: "-20px",
              width: size,
              height: size * (Math.random() > 0.5 ? 1.4 : 1),
              background: bg,
              borderRadius: shape,
              animation: `rtj-confetti ${dur}s ${delay}s ease-in forwards`,
              transform: `rotate(${rot}deg)`,
            }}
          />
        );
      })}
      {/* Falling football emojis */}
      {Array.from({ length: 8 }).map((_, i) => {
        const left = 10 + Math.random() * 80;
        const delay = 0.2 + Math.random() * 0.5;
        const dur = 2 + Math.random() * 1;
        const rot = Math.random() * 360 - 180;
        return (
          <span
            key={`ball-${i}`}
            style={{
              position: "absolute",
              left: `${left}%`,
              top: "-30px",
              fontSize: `${18 + Math.random() * 14}px`,
              animation: `rtj-fall ${dur}s ${delay}s ease-in forwards`,
              transform: `rotate(${rot}deg)`,
              filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.15))",
            }}
          >
            ⚽
          </span>
        );
      })}
      <style>{`
        @keyframes rtj-goal {
          0% { opacity: 0; transform: scale(0.3) rotate(-12deg) translateY(20px); }
          30% { opacity: 1; transform: scale(1.2) rotate(3deg) translateY(0); }
          55% { opacity: 1; transform: scale(1) rotate(0); }
          85% { opacity: 1; transform: scale(1.02) translateY(-4px); }
          100% { opacity: 0; transform: scale(1.05) translateY(-30px); }
        }
        @keyframes rtj-confetti {
          0% { transform: translateY(0) rotate(0); opacity: 1; }
          100% { transform: translateY(110vh) rotate(1080deg); opacity: 0.6; }
        }
        @keyframes rtj-shockwave {
          0% { transform: scale(0); opacity: 0.6; }
          100% { transform: scale(8); opacity: 0; }
        }
        @keyframes rtj-fall {
          0% { transform: translateY(0) rotate(0); opacity: 1; }
          100% { transform: translateY(110vh) rotate(360deg); opacity: 0.5; }
        }
      `}</style>
    </div>
  );
};

const FloatingButtons = () => {
  const [btnSize, setBtnSize] = useState(() => getBtnSize());

  useEffect(() => {
    const onResize = () => setBtnSize(getBtnSize());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const [customized, setCustomized] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return localStorage.getItem(CUSTOMIZED_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [positions, setPositions] = useState(() => {
    const size = getBtnSize();
    if (typeof window === "undefined") return defaultPos(size);
    try {
      const isCustom = localStorage.getItem(CUSTOMIZED_KEY) === "1";
      const raw = localStorage.getItem(STORAGE_KEY);
      if (isCustom && raw) {
        const p = JSON.parse(raw);
        return { wa: clamp(p.wa, size), bag: clamp(p.bag, size) };
      }
    } catch {}
    return defaultPos(size);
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
      const size = getBtnSize();
      setBtnSize(size);
      if (customized) {
        setPositions((p) => ({ wa: clamp(p.wa, size), bag: clamp(p.bag, size) }));
      } else {
        setPositions(defaultPos(size));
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
      setTimeout(() => setCelebrate(false), 2200);
    });
    setTimeout(() => {
      const size = getBtnSize();
      setPositions(defaultPos(size));
      setCustomized(false);
      try {
        localStorage.removeItem(CUSTOMIZED_KEY);
        localStorage.removeItem(STORAGE_KEY);
      } catch {}
      setSpawnKey((k) => k + 1);
    }, 2200);
  };

  return (
    <>
      {whatsapp && (
        <Draggable
          id="wa"
          pos={positions.wa}
          btnSize={btnSize}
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
        btnSize={btnSize}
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
