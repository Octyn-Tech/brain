import { useId } from "react";

interface BrainMarkProps {
  className?: string;
}

/**
 * Minimal geometric brain emblem for BRAIN
 * (Bare-metal Responsive Automated Interactive Node).
 * Two mirrored hemisphere outlines separated by a crisp fissure with a
 * subtle crimson-to-orange synaptic core linking left and right.
 */
export function BrainMark({ className = "size-8" }: BrainMarkProps) {
  const rawId = useId();
  const id = rawId.replace(/:/g, "");
  const coreGradId = `brain-core-${id}`;
  const glowId = `brain-glow-${id}`;

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={coreGradId}
          x1="15"
          y1="10"
          x2="21"
          y2="26"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="52%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F97316" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#DC2626" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Left hemisphere */}
      <path
        d="M15.4 8.8C15.4 5.9 11.4 4.8 9.6 7.8C6.1 8.1 4.2 11.9 5.9 15.2C3.9 18.2 4.8 23.1 8.3 24.5C9.1 28.2 13.4 30.6 15.4 27.6V8.8Z"
        stroke="currentColor"
        strokeWidth="2.05"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Left minimal neural folds */}
      <path
        d="M9.6 13.4C11.2 12.1 13.4 12.6 14.3 14.2M9.2 20.4C11.0 19.1 13.3 19.7 14.2 21.5"
        stroke="currentColor"
        strokeOpacity="0.58"
        strokeWidth="1.65"
        strokeLinecap="round"
      />

      {/* Right hemisphere (exact mirror across x = 18) */}
      <path
        d="M20.6 8.8C20.6 5.9 24.6 4.8 26.4 7.8C29.9 8.1 31.8 11.9 30.1 15.2C32.1 18.2 31.2 23.1 27.7 24.5C26.9 28.2 22.6 30.6 20.6 27.6V8.8Z"
        stroke="currentColor"
        strokeWidth="2.05"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right minimal neural folds */}
      <path
        d="M26.4 13.4C24.8 12.1 22.6 12.6 21.7 14.2M26.8 20.4C25.0 19.1 22.7 19.7 21.8 21.5"
        stroke="currentColor"
        strokeOpacity="0.58"
        strokeWidth="1.65"
        strokeLinecap="round"
      />

      {/* Soft optical glow behind the center synapse */}
      <circle cx="18" cy="18" r="5.5" fill={`url(#${glowId})`} />

      {/* Center crimson-to-orange synaptic link & live node */}
      <path
        d="M15.4 18H20.6"
        stroke={`url(#${coreGradId})`}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="18" cy="18" r="2.2" fill={`url(#${coreGradId})`} />
      <circle cx="18" cy="11.6" r="1.05" fill="#FB923C" fillOpacity="0.85" />
      <circle cx="18" cy="24.4" r="1.05" fill="#DC2626" fillOpacity="0.9" />
    </svg>
  );
}

interface BrainLogoProps {
  size?: "sm" | "md" | "lg";
  tone?: "auto" | "light" | "dark";
  className?: string;
}

const sizeMap = {
  sm: { mark: "size-6", text: "text-[13px] tracking-[0.26em] -mr-[0.26em]", gap: "gap-2" },
  md: { mark: "size-8", text: "text-[15px] tracking-[0.28em] -mr-[0.28em]", gap: "gap-2.5" },
  lg: { mark: "size-10", text: "text-[18px] tracking-[0.3em] -mr-[0.3em]", gap: "gap-3" },
};

export function BrainLogo({ size = "md", tone = "auto", className = "" }: BrainLogoProps) {
  const s = sizeMap[size];
  const colorClass =
    tone === "light"
      ? "text-white"
      : tone === "dark"
        ? "text-neutral-950"
        : "text-neutral-950 dark:text-white";
  return (
    <div className={`inline-flex items-center select-none ${s.gap} ${colorClass} ${className}`}>
      <BrainMark className={`${s.mark} shrink-0`} />
      <span className={`leading-none font-semibold ${s.text}`}>
        BRAIN
      </span>
    </div>
  );
}
