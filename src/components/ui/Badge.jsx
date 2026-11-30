const COLORS = {
  green: 'bg-green-400/10 text-green-300 ring-green-400/25',
  red: 'bg-red-400/10 text-red-300 ring-red-400/25',
  yellow: 'bg-amber-400/10 text-amber-300 ring-amber-400/25',
  blue: 'bg-sky-400/10 text-sky-300 ring-sky-400/25',
  indigo: 'bg-indigo-400/10 text-indigo-300 ring-indigo-400/25',
  purple: 'bg-violet-400/10 text-violet-300 ring-violet-400/25',
  teal: 'bg-teal-400/10 text-teal-300 ring-teal-400/25',
  gray: 'bg-slate-400/10 text-slate-300 ring-slate-400/20',
};

const DOTS = {
  green: 'bg-green-400',
  red: 'bg-red-400',
  yellow: 'bg-amber-400',
  blue: 'bg-sky-400',
  indigo: 'bg-indigo-400',
  purple: 'bg-violet-400',
  teal: 'bg-teal-400',
  gray: 'bg-slate-400',
};

// Status pill. `dot` adds a leading colour dot so status never relies on text colour alone.
export default function Badge({ children, color: colorProp, variant, dot = false, className = '' }) {
  const color = COLORS[colorProp] ? colorProp : COLORS[variant] ? variant : 'gray';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${COLORS[color]} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${DOTS[color]}`} />}
      {children}
    </span>
  );
}
