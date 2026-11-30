import { Loader2 } from 'lucide-react';

const SIZES = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-10 w-10' };

export default function Spinner({ size = 'md', label, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 text-accent ${className}`} role="status">
      <Loader2 className={`${SIZES[size]} animate-spin drop-shadow-[0_0_10px_rgba(56,189,248,0.6)]`} />
      {label && <p className="text-sm text-muted">{label}</p>}
    </div>
  );
}
