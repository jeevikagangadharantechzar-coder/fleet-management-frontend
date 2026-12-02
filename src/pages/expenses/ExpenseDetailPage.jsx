import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  ArrowLeft,
  MapPin,
  ShieldAlert,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Fuel,
  History,
  Paperclip,
  Receipt,
  RotateCcw,
  Route,
  Truck,
  User,
  Wallet,
  XCircle,
} from 'lucide-react';
import ShardPanel from '../../components/cinematic/ShardPanel';
import GlassPanel from '../../components/cinematic/GlassPanel';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import { FormField, Input } from '../../components/ui/FormField';
import AttachmentManager, { RECEIPT_ACCEPT, RECEIPT_TYPES, useAttachmentDraft } from '../../components/ui/AttachmentManager';
import { TripLink } from '../../components/records/RecordViewer';
import { expenseService } from '../../services/fleetService';
import { getErrorMessage } from '../../services/api';
import useAuth from '../../hooks/useAuth';
import useOnDataChanged from '../../hooks/useOnDataChanged';
import useSettings, { money } from '../../hooks/useSettings';
import { EXPENSE_STATUS_META } from '../../utils/constants';
import { formatDate } from '../../utils/format';
import { mapUrl } from '../../utils/geo';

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

// History actions → label + timeline dot colour
const HISTORY_META = {
  submitted: ['Submitted', 'bg-sky-400'],
  updated: ['Updated', 'bg-slate-400'],
  resubmitted: ['Resubmitted', 'bg-sky-400'],
  approved: ['Approved', 'bg-green-400'],
  returned: ['Returned for correction', 'bg-violet-400'],
  rejected: ['Rejected', 'bg-red-400'],
  paid: ['Paid', 'bg-emerald-400'],
  reconciled: ['Reconciled', 'bg-teal-400'],
  unreconciled: ['Reconciliation removed', 'bg-slate-400'],
};
const historyMeta = (a = '') => HISTORY_META[a] || [a.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()), 'bg-slate-400'];

function Row({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="text-right text-ink">{children ?? '—'}</dd>
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub, tone = 'text-accent' }) {
  return (
    <div className="glass-panel edge-light flex items-start gap-3 p-4">
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-deep/70 ${tone}`}>
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium tracking-wide text-muted uppercase">{label}</p>
        <div className="mt-0.5 truncate font-display text-lg font-semibold text-ink">{value}</div>
        {sub && <p className="truncate text-xs text-faint">{sub}</p>}
      </div>
    </div>
  );
}

/*
 * Full expense page (/expenses/:id) — replaces the expense pop-up.
 * Details, linked trip, receipts and history, plus the actions this user may take:
 * review (approve / return / reject), pay, reconcile, or (submitter) correct and resubmit.
 */
export default function ExpenseDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const settings = useSettings();
  const [e, setE] = useState(null);
  const [error, setError] = useState(null);
  const [comment, setComment] = useState('');
  const [method, setMethod] = useState('Bank transfer');
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(null);
  // Receipt changes (removed / new files) are applied when the submitter saves or resubmits
  const receipts = useAttachmentDraft(e?.attachments);
  const { reset: resetReceipts } = receipts;

  const load = useCallback(async () => {
    try {
      setE(await expenseService.get(id));
      setError(null);
    } catch (err) {
      setError(err?.response?.status === 404 || err?.response?.status === 403 ? 'Expense not found, or you do not have access to it.' : getErrorMessage(err));
    }
  }, [id]);

  useEffect(() => {
    setE(null);
    setComment('');
    setReference('');
    resetReceipts();
    load();
  }, [load, resetReceipts]);

  // Live: a review, payment or resubmission made elsewhere shows up here.
  useOnDataChanged(['expenses'], () => !busy && load());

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
      setComment('');
      setReference('');
      resetReceipts();
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const back = () => (window.history.length > 1 ? navigate(-1) : navigate('/expenses'));

  if (error && !e) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <PageHeader eyebrow="Fuel & Expenses" title="Expense not available" subtitle={error} />
        <Button variant="secondary" icon={ArrowLeft} onClick={back}>
          Go back
        </Button>
      </div>
    );
  }
  if (!e) return <Spinner className="py-24" label="Loading expense…" />;

  const isOwner = String(e.submittedBy?._id) === String(user._id);
  const canReview = e.status === 'Pending' && hasPermission('expenses.review') && !isOwner;
  const canPay = e.status === 'Approved' && hasPermission('expenses.pay');
  const canReconcile = e.status === 'Paid' && hasPermission('expenses.pay');
  const canResubmit = isOwner && ['Returned', 'Pending'].includes(e.status) && hasPermission('expenses.submit');
  const highValue = settings && e.amount > settings.expenses.highValueThreshold;
  const meta = EXPENSE_STATUS_META[e.status] || { label: e.status, badge: 'gray' };
  const hasActions = canReview || canPay || canReconcile || canResubmit;
  const maxMb = settings?.expenses?.maxReceiptMb || 5;
  // Red flags are for reviewers / finance only (drivers don't see what is checked)
  const seesFlags = hasPermission('expenses.view') || hasPermission('expenses.review');

  return (
    <div className="space-y-6">
      <ShardPanel index={0} delay={0.05} tiles={false}>
        <PageHeader
          eyebrow={`Expense ${e.expenseNumber}`}
          title={`${e.category} · ${money(e.amount, e.currency)}`}
          subtitle={e.trip ? `${e.trip.tripNumber} · ${e.trip.pickupLocation} → ${e.trip.destination}` : 'Not linked to a trip'}
          actions={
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
              <Button variant="secondary" size="sm" icon={ArrowLeft} onClick={back}>
                Back
              </Button>
            </div>
          }
        />
      </ShardPanel>

      {/* Reviewer feedback the submitter must act on */}
      {e.reviewComment && (
        <div
          className={`rounded-2xl border px-4 py-3 text-sm ${
            e.status === 'Rejected' ? 'border-red-400/25 bg-red-400/10 text-red-200' : 'border-amber-400/25 bg-amber-400/10 text-amber-200'
          }`}
        >
          <span className="font-semibold">{e.status === 'Rejected' ? 'Rejected' : e.status === 'Returned' ? 'Returned for correction' : 'Reviewer'}:</span> {e.reviewComment}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Receipt} label="Amount" value={money(e.amount, e.currency)} sub={highValue ? `Above the ${money(settings.expenses.highValueThreshold)} high-value limit` : e.category} tone="text-amber-300" />
        <Stat icon={CalendarDays} label="Expense date" value={formatDate(e.expenseDate)} sub={`Submitted ${formatDate(e.createdAt, true)}`} />
        <Stat icon={User} label="Submitted by" value={e.submittedBy?.name || '—'} sub={e.driver?.fullName && e.driver.fullName !== e.submittedBy?.name ? `Driver: ${e.driver.fullName}` : null} tone="text-indigo-300" />
        <Stat
          icon={Paperclip}
          label="Receipts"
          value={`${e.attachments?.length || 0} file${e.attachments?.length === 1 ? '' : 's'}`}
          sub={e.attachments?.length ? 'Shown below' : settings?.expenses?.receiptRequired ? 'Required before approval' : 'None attached'}
          tone={e.attachments?.length ? 'text-teal-300' : 'text-amber-300'}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* ------------------------------------------------ main column */}
        <div className="space-y-4 lg:col-span-8">
          {seesFlags && (
            <GlassPanel
              title="Red flags"
              subtitle="Automatic fraud checks – they never block a decision, they show where to look"
              icon={ShieldAlert}
              iconColor={e.flags?.length ? 'text-red-300' : 'text-emerald-300'}
            >
              <RedFlags flags={e.flags} />
            </GlassPanel>
          )}

          <GlassPanel title="Receipts" subtitle={canResubmit ? 'Add or remove files, then save in the panel on the right' : 'Click a file to view it'} icon={Paperclip} iconColor="text-teal-300">
            <AttachmentManager
              id="expense-receipts"
              title="Receipts"
              readOnly={!canResubmit}
              hint={`Photos or PDFs, up to ${maxMb} MB each.`}
              emptyText={
                <span className="flex items-center gap-2 text-amber-300">
                  <AlertTriangle className="h-4 w-4" /> No receipt attached
                </span>
              }
              accept={RECEIPT_ACCEPT}
              allowedTypes={RECEIPT_TYPES}
              maxMb={maxMb}
              existing={receipts.visible}
              files={receipts.files}
              onFilesChange={receipts.setFiles}
              onRemoveExisting={receipts.removeExisting}
              fetchBlob={(att) => expenseService.attachmentBlob(e._id, att._id)}
            />
          </GlassPanel>

          <GlassPanel title="Details" icon={FileText}>
            <dl className="divide-y divide-line">
              <Row label="Category">{e.category}</Row>
              <Row label="Amount">{money(e.amount, e.currency)}</Row>
              {e.originalCurrency && (
                <Row label="Bill in foreign currency">
                  {money(e.originalAmount, e.originalCurrency)} × {e.exchangeRate} = {money(e.amount, e.currency)}
                </Row>
              )}
              {e.fuelLitres ? (
                <Row label="Fuel">
                  <span className="flex items-center justify-end gap-1.5">
                    <Fuel className="h-3.5 w-3.5 text-teal-300" /> {e.fuelLitres} L
                    {e.amount ? (
                      <span className="text-faint">
                        ·{' '}
                        {e.originalCurrency
                          ? `${money(e.originalAmount / e.fuelLitres, e.originalCurrency)}/L (${money(e.amount / e.fuelLitres, e.currency)}/L)`
                          : `${money(e.amount / e.fuelLitres, e.currency)}/L`}
                      </span>
                    ) : null}
                  </span>
                </Row>
              ) : null}
              {seesFlags && (
                <Row label="Submitted from">
                  {e.geo ? (
                    <a href={mapUrl(e.geo)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                      <MapPin className="h-3.5 w-3.5" /> {e.geo.place || 'View on map'}
                      {e.geo.accuracy ? <span className="text-faint">(±{e.geo.accuracy} m)</span> : null}
                    </a>
                  ) : (
                    <span className="text-amber-300">Location not shared</span>
                  )}
                </Row>
              )}
              <Row label="Description">{e.description || <span className="text-faint">No description</span>}</Row>
              {e.payment?.paidAt && (
                <Row label="Payment">
                  {formatDate(e.payment.paidAt, true)} · {e.payment.method}
                  {e.payment.reference && <span className="block text-xs text-faint">Ref: {e.payment.reference}</span>}
                </Row>
              )}
              {e.reviewedBy?.name && <Row label="Reviewed by">{e.reviewedBy.name}</Row>}
            </dl>
          </GlassPanel>
        </div>

        {/* ------------------------------------------------ side column */}
        <div className="space-y-4 lg:col-span-4">
          {/* Actions first, so the next step is always in view */}
          {canReview && (
            <GlassPanel title="Review" subtitle="Approve, send back, or reject" icon={ClipboardCheck}>
              <div className="space-y-3">
                <FormField label="Comment" htmlFor="rv-comment" hint="Required to return or reject">
                  <Input id="rv-comment" maxLength={500} value={comment} onChange={(ev) => setComment(ev.target.value)} />
                </FormField>
                <div className="flex flex-wrap gap-2">
                  <Button variant="success" icon={CheckCircle2} loading={busy === 'approve'} onClick={() => run('approve', () => expenseService.review(e._id, 'approve', comment))}>
                    Approve
                  </Button>
                  <Button variant="secondary" icon={RotateCcw} loading={busy === 'return'} onClick={() => run('return', () => expenseService.review(e._id, 'return', comment))}>
                    Return
                  </Button>
                  <Button variant="danger" icon={XCircle} loading={busy === 'reject'} onClick={() => run('reject', () => expenseService.review(e._id, 'reject', comment))}>
                    Reject
                  </Button>
                </div>
              </div>
            </GlassPanel>
          )}

          {canPay && (
            <GlassPanel title="Record payment" subtitle="Reimburse the submitter" icon={Wallet} iconColor="text-emerald-300">
              <div className="space-y-3">
                <FormField label="Method" htmlFor="pay-method">
                  <Input id="pay-method" value={method} onChange={(ev) => setMethod(ev.target.value)} />
                </FormField>
                <FormField label="Reference" htmlFor="pay-ref" hint="Optional, e.g. bank transaction number">
                  <Input id="pay-ref" value={reference} onChange={(ev) => setReference(ev.target.value)} />
                </FormField>
                <Button icon={Wallet} loading={busy === 'pay'} onClick={() => run('pay', () => expenseService.pay(e._id, method, reference))}>
                  Mark as paid
                </Button>
              </div>
            </GlassPanel>
          )}

          {canReconcile && (
            <GlassPanel title="Reconciliation" subtitle="Matched with the bank / cash book" icon={CheckCircle2} iconColor="text-teal-300">
              <Button variant="secondary" loading={busy === 'rec'} onClick={() => run('rec', () => expenseService.reconcile(e._id, !e.reconciled))}>
                {e.reconciled ? 'Remove reconciliation' : 'Mark as reconciled'}
              </Button>
            </GlassPanel>
          )}

          {canResubmit && (
            <GlassPanel title={e.status === 'Returned' ? 'Fix and resubmit' : 'Update receipts'} icon={RotateCcw} iconColor="text-violet-300">
              <div className="space-y-3">
                <p className="text-xs text-muted">
                  {receipts.dirty ? `${receipts.files.length} new, ${receipts.removed.length} removed – not saved yet.` : 'Add receipts on the left or remove one with its ×, then save.'}
                </p>
                <FormField label="Note to reviewer" htmlFor="rs-comment">
                  <Input id="rs-comment" value={comment} onChange={(ev) => setComment(ev.target.value)} />
                </FormField>
                <Button loading={busy === 'resubmit'} disabled={e.status !== 'Returned' && !receipts.dirty && !comment} onClick={() => run('resubmit', saveReceipts)}>
                  {e.status === 'Returned' ? 'Resubmit' : 'Save'}
                </Button>
              </div>
            </GlassPanel>
          )}

          {!hasActions && (
            <p className="glass-panel px-4 py-3 text-xs text-muted">
              {e.status === 'Paid' ? 'This expense has been paid.' : e.status === 'Rejected' ? 'This expense was rejected.' : 'No action is needed from you on this expense.'}
            </p>
          )}

          <GlassPanel title="Trip" icon={Route} iconColor="text-sky-300">
            {e.trip ? (
              <dl className="divide-y divide-line">
                <Row label="Trip">
                  <TripLink trip={e.trip} />
                </Row>
                <Row label="Route">
                  {e.trip.pickupLocation} → {e.trip.destination}
                </Row>
                <Row label="Scheduled">{formatDate(e.trip.scheduledStartTime, true)}</Row>
                {e.trip.totalDistance ? <Row label="Distance">{e.trip.totalDistance} km</Row> : null}
              </dl>
            ) : (
              <p className="text-sm text-muted italic">Not linked to a trip.</p>
            )}
          </GlassPanel>

          <GlassPanel title="Vehicle & driver" icon={Truck}>
            <dl className="divide-y divide-line">
              <Row label="Vehicle">{e.vehicle?.registrationNumber}</Row>
              <Row label="Driver">{e.driver?.fullName}</Row>
            </dl>
          </GlassPanel>

          <GlassPanel title="History" subtitle="Every step, who made it and when" icon={History}>
            {e.history?.length ? (
              <ol className="relative space-y-4 border-l border-line-strong pl-5">
                {e.history.map((h, i) => {
                  const [label, dot] = historyMeta(h.action);
                  return (
                    <li key={i} className="relative">
                      <span className={`absolute top-1.5 -left-[25px] h-2.5 w-2.5 rounded-full ring-4 ring-surface ${dot}`} />
                      <p className="text-sm font-medium text-ink">{label}</p>
                      {h.comment && <p className="text-xs text-muted">“{h.comment}”</p>}
                      <p className="mt-0.5 text-[11px] text-faint">
                        {formatDate(h.at, true)} · {h.by?.name || '—'}
                      </p>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-sm text-muted">No history yet.</p>
            )}
          </GlassPanel>
        </div>
      </div>
    </div>
  );
}
