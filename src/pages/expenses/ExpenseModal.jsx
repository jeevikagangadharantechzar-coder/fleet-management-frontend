import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, MapPin, RotateCcw, ShieldAlert, Wallet, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import MotionModal from '../../components/cinematic/MotionModal';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import { FormField, Input } from '../../components/ui/FormField';
import AttachmentManager, { RECEIPT_ACCEPT, RECEIPT_TYPES, useAttachmentDraft } from '../../components/ui/AttachmentManager';
import { expenseService } from '../../services/fleetService';
import { getErrorMessage } from '../../services/api';
import useAuth from '../../hooks/useAuth';
import useSettings, { money } from '../../hooks/useSettings';
import { EXPENSE_STATUS_META } from '../../utils/constants';
import { formatDate } from '../../utils/format';
import { mapUrl } from '../../utils/geo';

/*
 * One expense: details, linked trip, receipt preview and the actions this user
 * may take – review (approve / return / reject), pay, reconcile, or (owner)
 * correct and resubmit.
 */
export default function ExpenseModal({ expenseId, onClose, onChanged }) {
  const { user, hasPermission } = useAuth();
  const settings = useSettings();
  const [e, setE] = useState(null);
  const [comment, setComment] = useState('');
  const [method, setMethod] = useState('Bank transfer');
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(null);
  // Receipt changes (removed / new files) are applied when the submitter saves or resubmits
  const receipts = useAttachmentDraft(e?.attachments);
  const { reset: resetReceipts } = receipts;

  useEffect(() => {
    if (!expenseId) return;
    setE(null);
    setComment('');
    setReference('');
    resetReceipts();
    expenseService
      .get(expenseId)
      .then(setE)
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [expenseId, resetReceipts]);

  // Remove the receipts marked with ×, then resubmit with any new files
  const saveReceipts = async () => {
    for (const attId of receipts.removed) await expenseService.removeAttachment(e._id, attId);
    return expenseService.resubmit(e._id, { comment }, receipts.files);
  };

  const run = async (key, fn, successMsg) => {
    setBusy(key);
    try {
      const res = await fn();
      toast.success(successMsg || res.message);
      onChanged?.();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const isOwner = e && String(e.submittedBy?._id) === String(user._id);
  const canReview = e?.status === 'Pending' && hasPermission('expenses.review') && !isOwner;
  const canPay = e?.status === 'Approved' && hasPermission('expenses.pay');
  const canReconcile = e?.status === 'Paid' && hasPermission('expenses.pay');
  const canResubmit = isOwner && ['Returned', 'Pending'].includes(e?.status) && hasPermission('expenses.submit');
  const highValue = e && settings && e.amount > settings.expenses.highValueThreshold;
  const meta = EXPENSE_STATUS_META[e?.status] || { label: e?.status, badge: 'gray' };
  // Red flags are for reviewers / finance only (drivers don't see what is checked)
  const seesFlags = hasPermission('expenses.view') || hasPermission('expenses.review');

  return (
    <MotionModal open={!!expenseId} onClose={onClose} size="xl" closeDisabled={!!busy} title={e ? `${e.expenseNumber} · ${e.category}` : 'Expense'}>
      {!e ? (
        <div className="flex justify-center py-12">
          <Spinner label="Loading expense..." />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge color={meta.badge} dot>
                {meta.label}
              </Badge>
              {e.reconciled && <Badge color="green">Reconciled</Badge>}
              {highValue && (
                <Badge color="yellow">
                  <AlertTriangle className="h-3 w-3" /> High value
                </Badge>
              )}
            </div>
            {seesFlags && <RedFlags flags={e.flags} />}
            <div>
              <p className="font-display text-3xl font-semibold text-ink">{money(e.amount, e.currency)}</p>
              {e.originalCurrency && (
                <p className="mt-1 text-sm text-muted">
                  Bill: <strong className="text-ink">{money(e.originalAmount, e.originalCurrency)}</strong> × {e.exchangeRate} = {money(e.amount, e.currency)}
                </p>
              )}
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <Fact label="Date">{formatDate(e.expenseDate)}</Fact>
              <Fact label="Submitted by">{e.submittedBy?.name}</Fact>
              <Fact label="Trip">{e.trip ? `${e.trip.tripNumber} · ${e.trip.pickupLocation} → ${e.trip.destination}` : '—'}</Fact>
              <Fact label="Vehicle / driver">{[e.vehicle?.registrationNumber, e.driver?.fullName].filter(Boolean).join(' · ') || '—'}</Fact>
              {e.fuelLitres ? <Fact label="Fuel">{e.fuelLitres} L</Fact> : null}
              {e.trip?.totalDistance ? <Fact label="Trip distance">{e.trip.totalDistance} km</Fact> : null}
              {e.fuelLitres && e.amount ? <Fact label="Price per litre">{e.originalCurrency ? `${money(e.originalAmount / e.fuelLitres, e.originalCurrency)} (${money(e.amount / e.fuelLitres, e.currency)})` : money(e.amount / e.fuelLitres, e.currency)}</Fact> : null}
              {seesFlags && (
                <Fact label="Submitted from">
                  {e.geo ? (
                    <a href={mapUrl(e.geo)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                      <MapPin className="h-3.5 w-3.5" /> {e.geo.place || 'View on map'}
                      {e.geo.accuracy ? <span className="text-faint">(±{e.geo.accuracy} m)</span> : null}
                    </a>
                  ) : (
                    <span className="text-amber-300">Location not shared</span>
                  )}
                </Fact>
              )}
            </dl>
            {e.description && <p className="rounded-xl border border-line bg-white/[0.02] px-3 py-2 text-sm text-muted">{e.description}</p>}
            {e.reviewComment && (
              <p className="rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-sm text-amber-200">
                Reviewer: {e.reviewComment}
              </p>
            )}
            {e.payment?.paidAt && (
              <p className="text-xs text-muted">
                Paid {formatDate(e.payment.paidAt, true)} via {e.payment.method}
                {e.payment.reference && ` · ${e.payment.reference}`}
              </p>
            )}

            {/* History */}
            <ol className="space-y-1.5 border-l border-line pl-4">
              {e.history.map((h, i) => (
                <li key={i} className="text-xs text-muted">
                  <span className="font-medium text-ink capitalize">{h.action}</span> by {h.by?.name || '—'} · {formatDate(h.at, true)}
                  {h.comment && <span className="block text-faint">“{h.comment}”</span>}
                </li>
              ))}
            </ol>
          </div>

          <div className="space-y-4">
            <AttachmentManager
              id="expense-receipts"
              title="Receipts"
              readOnly={!canResubmit}
              hint={`Photos or PDFs, up to ${settings?.expenses?.maxReceiptMb || 5} MB each. Changes are saved with the button below.`}
              emptyText={
                <span className="flex items-center gap-2 text-amber-300">
                  <AlertTriangle className="h-4 w-4" /> No receipt attached
                </span>
              }
              accept={RECEIPT_ACCEPT}
              allowedTypes={RECEIPT_TYPES}
              maxMb={settings?.expenses?.maxReceiptMb || 5}
              existing={receipts.visible}
              files={receipts.files}
              onFilesChange={receipts.setFiles}
              onRemoveExisting={receipts.removeExisting}
              fetchBlob={(att) => expenseService.attachmentBlob(e._id, att._id)}
            />

            {canReview && (
              <div className="space-y-3 rounded-2xl border border-line bg-white/[0.02] p-4">
                <p className="text-sm font-semibold text-ink">Review</p>
                <FormField label="Comment" htmlFor="rv-comment" hint="Required to return or reject">
                  <Input id="rv-comment" maxLength={500} value={comment} onChange={(ev) => setComment(ev.target.value)} />
                </FormField>
                <div className="flex flex-wrap gap-2">
                  <Button variant="success" icon={CheckCircle2} loading={busy === 'approve'} onClick={() => run('approve', () => expenseService.review(e._id, 'approve', comment))}>
                    Approve
                  </Button>
                  <Button variant="secondary" icon={RotateCcw} loading={busy === 'return'} onClick={() => run('return', () => expenseService.review(e._id, 'return', comment))}>
                    Return for correction
                  </Button>
                  <Button variant="danger" icon={XCircle} loading={busy === 'reject'} onClick={() => run('reject', () => expenseService.review(e._id, 'reject', comment))}>
                    Reject
                  </Button>
                </div>
              </div>
            )}

            {canPay && (
              <div className="space-y-3 rounded-2xl border border-line bg-white/[0.02] p-4">
                <p className="text-sm font-semibold text-ink">Record payment</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField label="Method" htmlFor="pay-method">
                    <Input id="pay-method" value={method} onChange={(ev) => setMethod(ev.target.value)} />
                  </FormField>
                  <FormField label="Reference" htmlFor="pay-ref">
                    <Input id="pay-ref" value={reference} onChange={(ev) => setReference(ev.target.value)} />
                  </FormField>
                </div>
                <Button icon={Wallet} loading={busy === 'pay'} onClick={() => run('pay', () => expenseService.pay(e._id, method, reference))}>
                  Mark as paid
                </Button>
              </div>
            )}

            {canReconcile && (
              <Button variant="secondary" loading={busy === 'rec'} onClick={() => run('rec', () => expenseService.reconcile(e._id, !e.reconciled))}>
                {e.reconciled ? 'Remove reconciliation' : 'Mark as reconciled'}
              </Button>
            )}

            {canResubmit && (
              <div className="space-y-3 rounded-2xl border border-line bg-white/[0.02] p-4">
                <p className="text-sm font-semibold text-ink">{e.status === 'Returned' ? 'Fix and resubmit' : 'Update receipts'}</p>
                <p className="text-xs text-muted">
                  {receipts.dirty
                    ? `${receipts.files.length} new, ${receipts.removed.length} removed – not saved yet.`
                    : 'Add receipts above or remove one with its ×, then save.'}
                </p>
                <FormField label="Note to reviewer" htmlFor="rs-comment">
                  <Input id="rs-comment" value={comment} onChange={(ev) => setComment(ev.target.value)} />
                </FormField>
                <Button loading={busy === 'resubmit'} disabled={e.status !== 'Returned' && !receipts.dirty && !comment} onClick={() => run('resubmit', saveReceipts)}>
                  {e.status === 'Returned' ? 'Resubmit' : 'Save'}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </MotionModal>
  );
}

function Fact({ label, children }) {
  return (
    <div>
      <dt className="text-[11px] tracking-wide text-faint uppercase">{label}</dt>
      <dd className="mt-0.5 text-ink">{children}</dd>
    </div>
  );
}

const SEVERITY = {
  high: { label: 'High', box: 'border-red-400/30 bg-red-500/10', text: 'text-red-200', badge: 'red' },
  medium: { label: 'Check', box: 'border-amber-400/30 bg-amber-400/10', text: 'text-amber-100', badge: 'yellow' },
  low: { label: 'Note', box: 'border-line bg-white/[0.03]', text: 'text-muted', badge: 'gray' },
};

// Fraud-check warnings (from the server). They never block a decision, they say where to look.
function RedFlags({ flags }) {
  if (!flags?.length) {
    return (
      <p className="flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-3 py-2 text-xs text-emerald-200">
        <CheckCircle2 className="h-4 w-4" /> No red flags from the automatic checks.
      </p>
    );
  }
  const order = { high: 0, medium: 1, low: 2 };
  const sorted = [...flags].sort((a, b) => order[a.severity] - order[b.severity]);
  return (
    <div className="space-y-1.5" role="list" aria-label="Red flags">
      {sorted.map((f, i) => {
        const m = SEVERITY[f.severity] || SEVERITY.medium;
        return (
          <div key={i} role="listitem" className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-sm ${m.box}`}>
            {f.severity === 'low' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-faint" /> : <ShieldAlert className={`mt-0.5 h-4 w-4 shrink-0 ${m.text}`} />}
            <span className={m.text}>
              {f.message}
              {f.related?.expenseNumber && <span className="ml-1 text-faint">({f.related.expenseNumber})</span>}
            </span>
            <span className="ml-auto shrink-0">
              <Badge color={m.badge}>{m.label}</Badge>
            </span>
          </div>
        );
      })}
    </div>
  );
}
