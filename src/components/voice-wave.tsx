/**
 * Ondas de áudio animadas. "active" liga a animação (ouvindo ou falando).
 */
import { cx } from "./ui";

const HEIGHTS = [0.45, 0.8, 0.6, 1, 0.7, 0.9, 0.5, 0.85, 0.6, 0.4, 0.75];

export function VoiceWave({ active, className }: { active: boolean; className?: string }) {
  return (
    <div className={cx("flex h-12 items-center justify-center gap-1.5", className)} aria-hidden>
      {HEIGHTS.map((h, i) => (
        <span
          key={i}
          className={cx("w-1.5 rounded-full bg-gradient-to-t from-[#9b7cf0] to-[#e27fae]", active && "wave-bar")}
          style={{
            height: `${h * 100}%`,
            animationDelay: `${(i % 5) * 0.12}s`,
            transform: active ? undefined : "scaleY(0.25)",
            opacity: active ? 1 : 0.5,
          }}
        />
      ))}
    </div>
  );
}
