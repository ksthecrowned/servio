/** Compact SVG bar sparkline for dashboard analytics (no client JS). */
export function RevenueSparkline({
  values,
  label,
}: {
  values: number[];
  label: string;
}) {
  const width = 280;
  const height = 56;
  const pad = 2;
  const max = Math.max(...values, 1);
  const barGap = 2;
  const barWidth = Math.max(2, (width - pad * 2 - barGap * (values.length - 1)) / values.length);

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${width} ${height}`}
      className="h-14 w-full max-w-xs text-brand"
    >
      {values.map((value, index) => {
        const h = Math.max(2, (value / max) * (height - pad * 2));
        const x = pad + index * (barWidth + barGap);
        const y = height - pad - h;
        return (
          <rect
            key={index}
            x={x}
            y={y}
            width={barWidth}
            height={h}
            rx={1.5}
            className="fill-current opacity-80"
          />
        );
      })}
    </svg>
  );
}
