// Small icon-only action button used in table rows (reusable).
const TONES = {
  default: 'text-muted hover:bg-white/[0.06] hover:text-accent',
  danger: 'text-red-300 hover:bg-red-400/10',
  success: 'text-green-300 hover:bg-green-400/10',
};

export default function IconButton({ icon: Icon, title, onClick, tone = 'default', disabled = false }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-xl p-2 transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${TONES[tone]}`}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
