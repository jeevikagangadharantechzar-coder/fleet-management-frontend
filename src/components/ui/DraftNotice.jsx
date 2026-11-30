import { History } from 'lucide-react';

// Shown at the top of a form when unsaved entries were restored from a draft.
export default function DraftNotice({ onDiscard }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] px-3 py-2 text-xs text-amber-200">
      <span className="flex items-center gap-2">
        <History className="h-4 w-4 shrink-0" />
        Your unsaved entries were restored. Attached files need to be added again.
      </span>
      <button type="button" onClick={onDiscard} className="shrink-0 rounded-lg px-2 py-1 font-medium text-amber-100 hover:bg-amber-400/10">
        Discard draft
      </button>
    </div>
  );
}
