import React, { useId, useState } from "react";

interface TooltipProps {
  label: string;
  children: React.ReactNode;
  side?: "top" | "bottom";
  align?: "center" | "left" | "right";
  className?: string;
}

/**
 * Lightweight, keyboard-accessible contextual tooltip using compositor-only reveal animation.
 * Never shifts layout and stays quiet when not hovered/focused.
 */
export function Tooltip({
  label,
  children,
  side = "top",
  align = "center",
  className = "",
}: TooltipProps) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  const verticalPos = side === "top" ? "bottom-full mb-2" : "top-full mt-2";
  const horizontalPos =
    align === "left"
      ? "left-0"
      : align === "right"
      ? "right-0"
      : "left-1/2 -translate-x-1/2";

  return (
    <span
      className={`relative inline-flex items-center ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      aria-describedby={open ? tooltipId : undefined}
    >
      {children}
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className={`pointer-events-none absolute z-50 ${verticalPos} ${horizontalPos} w-max max-w-[240px] px-2.5 py-1.5 rounded-lg bg-[#121D2D] border border-[#94A3B8]/20 text-[11.5px] leading-snug text-[#E2E8F0] shadow-[0_12px_28px_rgba(0,0,0,0.5)] animate-tooltip`}
        >
          {label}
        </span>
      )}
    </span>
  );
}
