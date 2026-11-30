import { motion } from 'motion/react';
import { AlertCircle, Inbox } from 'lucide-react';
import Spinner from './Spinner';
import Button from './Button';
import Pagination from './Pagination';
import { tableRowEnter } from '../../utils/motion';

// columns: [{ key, header, render?(row), className? }]
// Reusable global table with integrated pagination matching dashboard card styling.
export default function DataTable({
  columns = [],
  rows = [],
  data,
  loading,
  error,
  onRetry,
  emptyMessage = 'No records found',
  emptyIcon: EmptyIcon = Inbox,
  rowKey = '_id',
  pagination, // { page, totalPages, total, limit, onPageChange }
}) {
  const tableRows = Array.isArray(rows) && rows.length > 0 ? rows : (Array.isArray(data) ? data : []);

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 py-14 text-center bg-surface border border-line rounded-2xl p-6 shadow-panel">
        <AlertCircle className="h-8 w-8 text-red-400" />
        <p className="text-sm text-muted">{error}</p>
        {onRetry && (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    );
  }

  const bodyKey = tableRows.map((r) => r[rowKey] || Math.random()).join('|');

  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-surface shadow-panel edge-light">
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-[#0d1624] text-left">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-5 py-3.5 text-left text-[11px] font-semibold tracking-[0.12em] whitespace-nowrap text-faint uppercase ${col.className || ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody key={bodyKey} className="divide-y divide-line/40">
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="py-16 text-center">
                  <div className="flex items-center justify-center gap-3">
                    <Spinner size="md" />
                    <span className="text-xs text-muted">Loading data...</span>
                  </div>
                </td>
              </tr>
            ) : tableRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-16 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <EmptyIcon className="h-8 w-8 text-faint" />
                    <p className="text-sm font-medium text-ink">{emptyMessage}</p>
                  </div>
                </td>
              </tr>
            ) : (
              tableRows.map((row, index) => (
                <motion.tr
                  key={row[rowKey] || index}
                  variants={tableRowEnter}
                  initial="initial"
                  animate="animate"
                  transition={{ delay: index * 0.03 }}
                  className="transition-colors hover:bg-white/[0.04]"
                >
                  {columns.map((col) => (
                    <td key={col.key} className={`px-5 py-3.5 text-sm text-slate-200 ${col.className || ''}`}>
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </motion.tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Global integrated pagination embedded directly within the table card footer */}
      {pagination && (
        <div className="border-t border-line bg-[#0c1422]">
          <Pagination
            meta={pagination.meta}
            page={pagination.page}
            totalPages={pagination.totalPages || pagination.pages}
            total={pagination.total}
            limit={pagination.limit}
            onPageChange={pagination.onPageChange}
          />
        </div>
      )}
    </div>
  );
}
