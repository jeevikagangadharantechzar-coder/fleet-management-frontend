import { Paperclip } from 'lucide-react';

// "3 files" button for list tables (opens a read-only viewer). Shows "None" when empty.
export default function FilesButton({ count, onClick }) {
  if (!count) return <span className="text-xs text-faint">None</span>;
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs whitespace-nowrap text-sky-200 transition-colors hover:bg-accent/10" title="View files">
      <Paperclip className="h-3.5 w-3.5" /> {count} file{count === 1 ? '' : 's'}
    </button>
  );
}
