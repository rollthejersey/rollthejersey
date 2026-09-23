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
// A real flick: fast AND far. Tuned so taps and slow drags never trigger.
const THROW_SPEED = 1.1; // px per ms
const THROW_DISTANCE = 60; // px travelled during the drag
const CELEBRATION_MS = 2000;

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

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

type Sample = { x: number; y: number; t: number };

const Draggable = ({ pos, btnSize, setPos, onThrow, onDragEnd, children, ariaLabel, href, external, bgClass, badge, onTap, spawnKey }: DraggableProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, moved: false, startX: 0, startY: 0, offX: 0, offY: 0 });
  const samples = useRef<Sample[]>([]);
  const liveRef = useRef<Pos>(pos);
  const rafRef = useRef<number | null>(null);
  const pendingRef = useRef<Pos | null>(null);
  const restoreRef = useRef<number | null>(null);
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

  // Never leave the button hidden — clear timers and state on unmount.
  useEffect(() => {
    return () => {
      if (restoreRef.current) window.clearTimeout(restoreRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const resetVisual = (spawn = false) => {
    const el = ref.current;
    if (el) {
      el.style.transition = "none";
      el.style.transform = "";
      el.style.opacity = "";
      el.style.animation = "none";
      if (spawn && !prefersReducedMotion()) {
        // Force a reflow so the spawn animation replays every time.
        void el.offsetWidth;
        el.style.animation = "rtj-spawn 0.5s cubic-bezier(0.34,1.56,0.64,1)";
      }
    }
    setHidden(false);
    setFlying(false);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (flying) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    const cur = liveRef.current;
    drag.current = {
      active: true, moved: false,
      startX: e.clientX, startY: e.clientY,
      offX: e.clientX - cur.x, offY: e.clientY - cur.y,
    };
    samples.current = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
    const el = ref.current;
    if (el) el.style.transition = "none";
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current.active) return;
    const dx = e.clientX - drag.current.startX;
    const dy = e.clientY - drag.current.startY;
    if (!drag.current.moved && Math.hypot(dx, dy) > 6) drag.current.moved = true;
    if (!drag.current.moved) return;

    // Keep a short history so the throw is judged on the last few moves,
    // not a single (possibly stalled) sample.
    samples.current.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    if (samples.current.length > 6) samples.current.shift();

    const next = clamp({ x: e.clientX - drag.current.offX, y: e.clientY - drag.current.offY }, btnSize);
    pendingRef.current = next;
    liveRef.current = next;
    if (rafRef.current == null) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        const p = pendingRef.current;
        const el = ref.current;
        if (p && el) {
          // transform-only movement keeps this on the compositor
          el.style.left = `${p.x}px`;
          el.style.top = `${p.y}px`;
        }
      });
    }
  };

  const velocity = () => {
    const s = samples.current;
    if (s.length < 2) return { vx: 0, vy: 0 };
    const first = s[0];
    const last = s[s.length - 1];
    const dt = Math.max(16, last.t - first.t);
    return { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt };
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const wasMoved = drag.current.moved;
    drag.current.active = false;
    if (!wasMoved) {
      if (onTap) onTap();
      else if (href) window.open(href, external ? "_blank" : "_self", external ? "noopener,noreferrer" : "");
      return;
    }
    e.preventDefault();
    const finalPos = liveRef.current;
    setPos(finalPos);
    onDragEnd?.();

    const { vx, vy } = velocity();
    const speed = Math.hypot(vx, vy);
    const travelled = Math.hypot(e.clientX - drag.current.startX, e.clientY - drag.current.startY);
    const isThrow = speed > THROW_SPEED && travelled > THROW_DISTANCE && !prefersReducedMotion();
    if (!isThrow) return;

    setFlying(true);
    const el = ref.current;
    if (el) {
      el.style.transition = "transform 0.5s cubic-bezier(0.4,0,0.2,1), opacity 0.5s";
      el.style.transform = `translate3d(${vx * 500}px, ${vy * 500}px, 0) rotate(${vx * 180}deg)`;
      el.style.opacity = "0";
    }
    onThrow();
    if (restoreRef.current) window.clearTimeout(restoreRef.current);
    window.setTimeout(() => setHidden(true), 520);
    // Hard safety timer: the button always comes back.
    restoreRef.current = window.setTimeout(resetVisual, CELEBRATION_MS);
  };

  useEffect(() => {
    if (spawnKey === undefined) return;
    resetVisual();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spawnKey]);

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
        visibility: hidden ? "hidden" : undefined,
        willChange: "transform",
        animation: spawnKey && !hidden ? "rtj-spawn 0.5s cubic-bezier(0.34,1.56,0.64,1)" : undefined,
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
  const isMobile = typeof window !== "undefined" && window.innerWidth < 640;
  const confettiCount = isMobile ? 14 : 30;
  const ballCount = isMobile ? 3 : 5;
  const colors = ["hsl(var(--foreground))", "hsl(var(--secondary))", "hsl(var(--muted))", "hsl(var(--accent))", "#e11d48"];
  return (
    <div className="fixed inset-0 z-[70] pointer-events-none overflow-hidden">
      {/* Shockwave rings */}
      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className="absolute rounded-full border-2 border-foreground/20"
          style={{
            width: 80, height: 80, willChange: "transform, opacity",
            animation: "rtj-shockwave 1.1s cubic-bezier(0.2,0.8,0.2,1) forwards",
          }}
        />
        <span
          className="absolute rounded-full border-2 border-foreground/10"
          style={{
            width: 80, height: 80, willChange: "transform, opacity",
            animation: "rtj-shockwave 1.4s 0.12s cubic-bezier(0.2,0.8,0.2,1) forwards",
          }}
        />
      </div>
      {/* GOAL text */}
      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className="uppercase tracking-widest text-foreground font-normal"
          style={{
            fontSize: "clamp(2rem, 10vw, 5rem)",
            willChange: "transform, opacity",
            animation: "rtj-goal 1.7s cubic-bezier(0.2,0.8,0.2,1) forwards",
            textShadow: "0 4px 20px hsl(var(--secondary)/0.5), 0 0 40px hsl(var(--secondary)/0.25)",
          }}
        >
          GOAL!
        </span>
      </div>
      {/* Confetti */}
      {Array.from({ length: confettiCount }).map((_, i) => {
        const left = Math.random() * 100;
        const delay = Math.random() * 0.3;
        const dur = 1.3 + Math.random() * 0.8;
        const bg = colors[i % colors.length];
        const size = 4 + Math.random() * 7;
        const shape = i % 2 === 0 ? "50%" : "0";
        return (
          <span
            key={i}
            style={{
              position: "absolute",
              left: `${left}%`,
              top: "-20px",
              width: size,
              height: size * 1.2,
              background: bg,
              borderRadius: shape,
              willChange: "transform, opacity",
              animation: `rtj-confetti ${dur}s ${delay}s ease-in forwards`,
            }}
          />
        );
      })}
      {/* Falling football emojis */}
      {Array.from({ length: ballCount }).map((_, i) => {
        const left = 10 + Math.random() * 80;
        const delay = 0.2 + Math.random() * 0.4;
        const dur = 1.8 + Math.random() * 0.8;
        return (
          <span
            key={`ball-${i}`}
            style={{
              position: "absolute",
              left: `${left}%`,
              top: "-30px",
              fontSize: `${14 + Math.random() * 10}px`,
              willChange: "transform, opacity",
              animation: `rtj-fall ${dur}s ${delay}s ease-in forwards`,
            }}
          >
            ⚽
          </span>
        );
      })}
    </div>
  );
};

const FloatingButtons = () => {
  const [btnSize, setBtnSize] = useState(() => getBtnSize());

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
      window.setTimeout(() => setCelebrate(false), CELEBRATION_MS);
    });
    window.setTimeout(() => {
      const size = getBtnSize();
      setPositions(defaultPos(size));
      setCustomized(false);
      try {
        localStorage.removeItem(CUSTOMIZED_KEY);
        localStorage.removeItem(STORAGE_KEY);
      } catch {}
      setSpawnKey((k) => k + 1);
    }, CELEBRATION_MS);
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
    </>
  );
};

export default FloatingButtons;
