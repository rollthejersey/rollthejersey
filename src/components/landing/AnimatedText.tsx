import React from "react";

export type LabelAnimationKind =
  | "none"
  | "glitch"
  | "typewriter"
  | "fire"
  | "box-outline"
  | "pulse-glow"
  | "shimmer"
  | "letter-reveal"
  | "word-slide"
  | "underline-draw"
  | "marquee-shimmer";

interface AnimatedTextProps {
  text: string;
  animation?: LabelAnimationKind;
  /** Duration in seconds. Falls back to a sensible per-animation default. */
  speed?: number;
  className?: string;
  /** Stagger between letters/words in seconds. */
  stagger?: number;
}

/** Wraps text with the chosen animation. Honors a `--label-anim-duration` CSS var
 *  so the speed slider in admin controls the timing of every animation type. */
const AnimatedText = ({ text, animation = "none", speed, className, stagger = 0.04 }: AnimatedTextProps) => {
  if (!text) return null;

  const style: React.CSSProperties = {};
  if (typeof speed === "number" && speed > 0) {
    (style as any)["--label-anim-duration"] = `${speed}s`;
  }
  // Typewriter needs a width hint (character count) to animate to.
  if (animation === "typewriter") {
    (style as any)["--tw-chars"] = `${text.length}ch`;
  }

  if (animation === "none") {
    return <span className={className}>{text}</span>;
  }

  // Per-character or per-word renderers handle their own stagger via inline delays.
  if (animation === "letter-reveal") {
    return (
      <span className={`animate-letter-reveal ${className ?? ""}`} style={style} aria-label={text}>
        {Array.from(text).map((ch, i) => (
          <span key={i} style={{ animationDelay: `${i * stagger}s` }} aria-hidden="true">
            {ch === " " ? "\u00A0" : ch}
          </span>
        ))}
      </span>
    );
  }

  if (animation === "word-slide") {
    const words = text.split(/(\s+)/).filter((w) => w.length > 0);
    let wordIdx = 0;
    return (
      <span className={`animate-word-slide ${className ?? ""}`} style={style} aria-label={text}>
        {words.map((w, i) => {
          if (/^\s+$/.test(w)) return <span key={i} aria-hidden="true">{w}</span>;
          const delay = wordIdx * Math.max(stagger * 2, 0.08);
          wordIdx++;
          return (
            <span key={i} style={{ animationDelay: `${delay}s` }} aria-hidden="true">
              {w}
            </span>
          );
        })}
      </span>
    );
  }

  const animClass =
    animation === "glitch" ? "animate-glitch"
    : animation === "typewriter" ? "animate-typewriter"
    : animation === "fire" ? "animate-fire"
    : animation === "box-outline" ? "animate-box-outline"
    : animation === "pulse-glow" ? "animate-pulse-glow"
    : animation === "shimmer" ? "animate-shimmer"
    : animation === "underline-draw" ? "animate-underline-draw"
    : animation === "marquee-shimmer" ? "animate-marquee-shimmer"
    : "";

  return (
    <span className={`${animClass} ${className ?? ""}`} style={style}>
      {text}
    </span>
  );
};

export default AnimatedText;