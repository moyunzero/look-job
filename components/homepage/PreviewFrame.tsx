import type { ReactNode } from "react";

type PreviewFrameProps = {
  children: ReactNode;
  className?: string;
  maxHeight?: string;
  "aria-label"?: string;
};

export function PreviewFrame({
  children,
  className,
  maxHeight = "max-h-[520px]",
  "aria-label": ariaLabel,
}: PreviewFrameProps) {
  return (
    <div
      className={`overflow-hidden rounded-2xl border border-border bg-surface shadow-card ${className ?? ""}`}
      aria-label={ariaLabel}
    >
      <div className={`pointer-events-none select-none ${maxHeight} overflow-hidden`}>
        {children}
      </div>
    </div>
  );
}
