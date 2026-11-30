import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({
  meta,
  page: propPage,
  totalPages: propTotalPages,
  pages: propPages,
  total: propTotal,
  limit: propLimit = 10,
  onPageChange,
  // Optional "Rows per page" selector: pass onLimitChange to show it.
  onLimitChange,
  pageSizeOptions = [5, 10, 50, 100],
  className = '',
}) {
  // Support both meta object ({ page, totalPages/pages, total, limit }) and direct props
  const page = meta?.page ?? propPage ?? 1;
  const totalPages = meta?.totalPages ?? meta?.pages ?? propTotalPages ?? propPages ?? 1;
  const total = meta?.total ?? meta?.totalTrips ?? meta?.totalUsers ?? propTotal;
  const limit = meta?.limit ?? propLimit ?? 10;

  // With a size selector, stay visible while there are more rows than the smallest size,
  // so the user can still switch back to a smaller page.
  const minSize = onLimitChange ? Math.min(...pageSizeOptions) : limit;
  if (totalPages <= 1 && (!total || total <= minSize)) {
    return null;
  }

  const from = (page - 1) * limit + 1;
  const to = total !== undefined ? Math.min(page * limit, total) : page * limit;

  const btn =
    'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white/[0.03] text-muted transition-colors hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-30';

  return (
    <div className={`flex flex-col items-center justify-between gap-3 px-4 py-3 text-xs sm:flex-row text-muted ${className}`}>
      {total !== undefined ? (
        <p>
          Showing <span className="tabular font-medium text-ink">{from}</span>–
          <span className="tabular font-medium text-ink">{to}</span> of{' '}
          <span className="tabular font-medium text-ink">{total}</span> records
        </p>
      ) : (
        <p>
          Page <span className="tabular font-medium text-ink">{page}</span> of{' '}
          <span className="tabular font-medium text-ink">{totalPages}</span>
        </p>
      )}
      <div className="flex items-center gap-2">
        {onLimitChange && (
          <label className="mr-2 flex items-center gap-2">
            <span>Rows per page</span>
            <select
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="h-8 rounded-lg border border-line bg-deep px-2 text-xs font-medium text-ink transition-colors hover:border-line-strong focus:border-accent focus:outline-none"
            >
              {pageSizeOptions.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          type="button"
          className={btn}
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="tabular px-2">
          Page <span className="text-ink font-semibold">{page}</span> of {totalPages}
        </span>
        <button
          type="button"
          className={btn}
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
