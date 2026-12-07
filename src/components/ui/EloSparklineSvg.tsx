'use client';

interface EloPoint {
  label: string;
  elo: number;
}

interface EloSparklineSvgProps {
  points: EloPoint[];
}

export function EloSparklineSvg({ points }: EloSparklineSvgProps) {
  const safePoints = points.length >= 2 ? points : [
    { label: 'Bắt đầu', elo: 1200 },
    { label: 'Hiện tại', elo: points[0]?.elo ?? 1200 },
  ];

  const width = 560;
  const height = 180;
  const padX = 36;
  const padY = 22;

  const values = safePoints.map((p) => p.elo);
  const minVal = Math.min(...values) - 25;
  const maxVal = Math.max(...values) + 25;
  const span = Math.max(40, maxVal - minVal);

  const coords = safePoints.map((p, idx) => {
    const x = padX + (idx / (safePoints.length - 1)) * (width - padX * 2);
    const y = height - padY - ((p.elo - minVal) / span) * (height - padY * 2);
    return { x, y, ...p };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`;

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto min-w-[320px]"
        role="img"
        aria-label="Biểu đồ tiến bộ Elo theo thời gian"
      >
        <defs>
          <linearGradient id="cv-elo-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--cv-emerald)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--cv-emerald)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0, 0.5, 1].map((ratio) => {
          const y = padY + ratio * (height - padY * 2);
          const val = Math.round(maxVal - ratio * span);
          return (
            <g key={ratio}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="var(--cv-border)"
                strokeDasharray="3 4"
              />
              <text
                x={padX - 6}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="var(--cv-ink-muted)"
                className="font-mono"
              >
                {val}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#cv-elo-fill)" />
        <path d={linePath} fill="none" stroke="var(--cv-emerald)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />

        {coords.map((c, idx) => (
          <g key={idx}>
            <circle cx={c.x} cy={c.y} r="4" fill="var(--cv-surface)" stroke="var(--cv-gold)" strokeWidth="2.2" />
            {(idx === 0 || idx === coords.length - 1 || idx % Math.ceil(coords.length / 4) === 0) && (
              <text
                x={c.x}
                y={height - 5}
                textAnchor="middle"
                fontSize="10"
                fill="var(--cv-ink-muted)"
                className="font-mono"
              >
                {c.label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}
