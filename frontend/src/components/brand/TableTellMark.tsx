import { cn } from "@/lib/utils";

interface TableTellMarkProps {
  className?: string;
  size?: number;
  dark?: boolean;
}

const DOT_COORDS = [6, 16, 26];

export function TableTellMark({
  className,
  size = 28,
  dark = false,
}: TableTellMarkProps) {
  const active = dark ? "#FFFFFF" : "var(--ink-primary, #141210)";
  const accent = dark ? "#F59E0B" : "var(--brand-dot-accent, #D97706)";
  const muted = dark ? "rgba(214,211,209,0.28)" : "rgba(20,18,16,0.16)";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      {DOT_COORDS.map((y, r) =>
        DOT_COORDS.map((x, c) => {
          const isTopBar = r === 0;
          const isStem = c === 1 && r > 0;
          const isCenter = r === 0 && c === 1;
          const fill = isCenter ? accent : isTopBar || isStem ? active : muted;
          const radius = isTopBar || isStem ? 3.2 : 2.1;
          return (
            <circle key={`${r}-${c}`} cx={x} cy={y} r={radius} fill={fill} />
          );
        })
      )}
    </svg>
  );
}

interface TableTellWordmarkProps {
  className?: string;
}

export function TableTellWordmark({ className }: TableTellWordmarkProps) {
  return (
    <span className={cn("tracking-[-0.03em]", className)}>
      <span className="font-bold">Table</span>
      <span className="font-normal opacity-80">Tell</span>
    </span>
  );
}
