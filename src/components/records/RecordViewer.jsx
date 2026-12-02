import { useNavigate } from 'react-router-dom';

/*
 * Click any trip number (TRP-…) or expense number (EX-…) anywhere in the app to open
 * its page: /trips/:id or /expenses/:id. They are real links, so Ctrl/⌘+click or a
 * middle click opens the record in a new tab. Access is still checked by the API.
 */
const linkClass =
  'cursor-pointer font-medium text-accent underline-offset-2 transition-colors hover:text-sky-200 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none';

function RecordLink({ to, text, title, className }) {
  const navigate = useNavigate();
  return (
    <a
      href={to}
      title={title}
      className={`${linkClass} ${className}`}
      onClick={(e) => {
        e.stopPropagation(); // rows may have their own click handler
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; // let the browser open a new tab
        e.preventDefault();
        navigate(to);
      }}
    >
      {text}
    </a>
  );
}

const idOf = (x) => (typeof x === 'object' ? x?._id : x);

/** Trip number that opens the trip page. `trip` may be a trip object or just its id (then pass `label`). */
export function TripLink({ trip, label, className = '' }) {
  const id = idOf(trip);
  const text = label || trip?.tripNumber;
  if (!id || !text) return <span className={className}>{text || '—'}</span>;
  return <RecordLink to={`/trips/${id}`} text={text} title="Open trip" className={className} />;
}

/** Expense number that opens the expense page. */
export function ExpenseLink({ expense, label, className = '' }) {
  const id = idOf(expense);
  const text = label || expense?.expenseNumber;
  if (!id || !text) return <span className={className}>{text || '—'}</span>;
  return <RecordLink to={`/expenses/${id}`} text={text} title="Open expense" className={className} />;
}
