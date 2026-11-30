// Dark tooltip shared by every Recharts chart. Text uses text tokens;
// the coloured swatch next to each value carries series identity.
export default function ChartTooltip({ active, payload, label, labelFormatter, valueFormatter = (v) => v }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-[150px] rounded-xl border border-line-strong bg-elevated/95 px-3 py-2.5 text-xs shadow-[0_20px_40px_-12px_rgba(0,0,0,0.9)] backdrop-blur-xl">
      {label !== undefined && <p className="mb-1.5 font-medium text-ink">{labelFormatter ? labelFormatter(label) : label}</p>}
      <ul className="space-y-1">
        {payload.map((item) => (
          <li key={item.dataKey ?? item.name} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-muted">
              <span className="h-2 w-2 rounded-full" style={{ background: item.color || item.payload?.fill }} />
              {item.name}
            </span>
            <span className="tabular font-semibold text-ink">{valueFormatter(item.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
