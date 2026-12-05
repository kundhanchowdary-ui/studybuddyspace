import { cn } from "@/lib/utils";

export type LiquidTabOption<T extends string> = {
  id: T;
  label: string;
};

/**
 * Space UI–inspired liquid morphing segmented control.
 * Responsive across 360px mobile, tablet, and desktop with 44px touch targets.
 */
export function LiquidTabs<T extends string>({
  options,
  value,
  onChange,
  className,
  ariaLabel = "Section switcher",
}: {
  options: ReadonlyArray<LiquidTabOption<T>>;
  value: T;
  onChange: (next: T) => void;
  className?: string;
  ariaLabel?: string;
}) {
  const activeIdx = Math.max(
    0,
    options.findIndex((o) => o.id === value),
  );
  const count = Math.max(1, options.length);

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "relative inline-grid max-w-full p-1 rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] select-none overflow-hidden",
        className,
      )}
      style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden="true"
        className="absolute top-1 bottom-1 left-1 rounded-full bg-[var(--color-primary)] shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
        style={{
          width: `calc((100% - 8px) / ${count})`,
          transform: `translateX(${activeIdx * 100}%)`,
        }}
      />
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={cn(
              "relative z-10 px-3 sm:px-4 min-h-[40px] sm:min-h-[42px] rounded-full text-xs sm:text-sm font-semibold transition-colors duration-200 whitespace-nowrap cursor-pointer truncate",
              active
                ? "text-white"
                : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
