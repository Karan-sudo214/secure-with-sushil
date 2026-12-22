import { formatINRShort } from '../shared/calculators.ts';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export function AnimatedDonutChart({
  segments,
  centerLabel,
  centerValue,
}: {
  segments: DonutSegment[];
  centerLabel: string;
  centerValue: string;
}) {
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  const r = 58;
  const circ = 2 * Math.PI * r;
  let cumulative = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
          <circle cx="80" cy="80" r={r} fill="none" stroke="rgba(22,32,51,0.08)" strokeWidth="18" />
          {total > 0 &&
            segments.map((seg) => {
              const val = Math.max(0, seg.value);
              if (val === 0) return null;
              const frac = val / total;
              const dashLen = frac * circ;
              const offset = -cumulative * circ;
              cumulative += frac;
              return (
                <circle
                  key={seg.label}
                  cx="80"
                  cy="80"
                  r={r}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="18"
                  strokeDasharray={`${dashLen} ${circ}`}
                  strokeDashoffset={offset}
                  className="transition-all duration-500 ease-out"
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span className="text-[10px] font-medium uppercase tracking-wider text-[#526075]">
            {centerLabel}
          </span>
          <span className="mt-0.5 font-display text-lg font-medium text-[#162033] tabular-nums">
            {centerValue}
          </span>
        </div>
      </div>

      <ul className="w-full space-y-2.5 text-xs">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((Math.max(0, seg.value) / total) * 100) : 0;
          return (
            <li key={seg.label} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="truncate text-[#3B485C]">{seg.label}</span>
              </div>
              <div className="shrink-0 font-medium text-[#162033] tabular-nums">
                {formatINRShort(seg.value)}{' '}
                <span className="text-[#526075] font-normal">({pct}%)</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function ProtectionProgressBar({
  label,
  current,
  target,
  color = '#C9A96E',
}: {
  label: string;
  current: number;
  target: number;
  color?: string;
}) {
  const pct = target > 0 ? Math.min(100, Math.round((Math.max(0, current) / target) * 100)) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[#3B485C]">{label}</span>
        <span className="font-semibold text-[#162033] tabular-nums">{pct}%</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#162033]/10">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
