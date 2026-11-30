import { motion } from 'motion/react';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'border border-sky-300/30 bg-gradient-to-b from-sky-400 to-sky-600 text-abyss shadow-[0_1px_0_0_rgba(255,255,255,0.35)_inset,0_6px_0_-2px_#075985,0_10px_24px_-8px_rgba(56,189,248,0.7)] hover:from-sky-300 hover:to-sky-500 active:shadow-[0_1px_0_0_rgba(255,255,255,0.3)_inset,0_2px_0_-1px_#075985,0_4px_12px_-6px_rgba(56,189,248,0.6)]',
  secondary:
    'border border-line-strong bg-white/[0.04] text-ink shadow-[0_1px_0_0_rgba(255,255,255,0.06)_inset,0_4px_0_-2px_rgba(0,0,0,0.6)] hover:bg-white/[0.08] active:shadow-[0_1px_0_0_rgba(255,255,255,0.06)_inset]',
  danger:
    'border border-red-300/25 bg-gradient-to-b from-red-500 to-red-700 text-white shadow-[0_1px_0_0_rgba(255,255,255,0.25)_inset,0_6px_0_-2px_#7f1d1d,0_10px_24px_-8px_rgba(239,68,68,0.6)] hover:from-red-400 hover:to-red-600 active:shadow-[0_2px_0_-1px_#7f1d1d]',
  success:
    'border border-green-300/25 bg-gradient-to-b from-green-500 to-green-700 text-white shadow-[0_1px_0_0_rgba(255,255,255,0.25)_inset,0_6px_0_-2px_#14532d,0_10px_24px_-8px_rgba(34,197,94,0.6)] hover:from-green-400 hover:to-green-600 active:shadow-[0_2px_0_-1px_#14532d]',
  ghost: 'text-muted hover:bg-white/[0.05] hover:text-ink',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-5 py-3 text-sm',
};

// 3D button: raised with a bottom "ledge" shadow that compresses on press.
export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  className = '',
  disabled,
  type = 'button',
  ...props
}) {
  const inactive = disabled || loading;
  return (
    <motion.button
      type={type}
      disabled={inactive}
      whileTap={inactive ? undefined : { y: 2, scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 600, damping: 30 }}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-[background-color,box-shadow,color]
        duration-200 focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-abyss focus-visible:outline-none
        disabled:cursor-not-allowed disabled:opacity-50 ${(VARIANTS[variant] || VARIANTS.secondary)} ${SIZES[size]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : Icon && <Icon className="h-4 w-4" />}
      {children}
    </motion.button>
  );
}
