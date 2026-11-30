import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Play, Plus, Trash2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import MotionModal from '../../components/cinematic/MotionModal';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import IconButton from '../../components/ui/IconButton';
import { FormField, Input, Textarea } from '../../components/ui/FormField';
import { maintenanceService } from '../../services/fleetService';
import { getErrorMessage } from '../../services/api';
import useAuth from '../../hooks/useAuth';
import useSettings, { money } from '../../hooks/useSettings';
import { PRIORITY_META, WORK_ORDER_STATUS_META } from '../../utils/constants';
import { formatDate } from '../../utils/format';

/*
 * Work order screen. Shows the step that fits the current status:
 *   Requested   -> Inspect (odometer, symptoms, diagnosis, labour + parts estimate)
 *   Inspecting  -> adjust estimate, Start work
 *   In Progress -> progress notes, Complete (actual cost, details, next service km) – releases the vehicle
 */
export default function WorkOrderModal({ id, onClose, onChanged }) {
  const { hasPermission } = useAuth();
  const settings = useSettings();
  const [wo, setWo] = useState(null);
  const [busy, setBusy] = useState(null);
  const [form, setForm] = useState({});
  const [labour, setLabour] = useState([]);
  const [parts, setParts] = useState([]);

  const load = () =>
    maintenanceService
      .get(id)
      .then((w) => {
        setWo(w);
        setLabour(w.labour?.length ? w.labour : []);
        setParts(w.parts?.length ? w.parts : []);
        setForm({ odometer: w.odometer ?? w.vehicle?.currentOdometer ?? '', symptoms: w.symptoms || '', diagnosis: w.diagnosis || '', note: '', actualCost: w.estimate || '', serviceDetails: '', nextServiceKm: '', reason: '' });
      })
      .catch((err) => toast.error(getErrorMessage(err)));

  useEffect(() => {
    if (id) {
      setWo(null);
      load();
    }
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const run = async (key, fn, close = false) => {
    setBusy(key);
    try {
      const res = await fn();
      toast.success(res.message);
      onChanged?.();
      if (close) onClose();
      else load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const canWork = hasPermission('maintenance.work');
  const estimate = labour.reduce((s, l) => s + (Number(l.hours) || 0) * (Number(l.rate) || 0), 0) + parts.reduce((s, p) => s + (Number(p.quantity) || 0) * (Number(p.unitCost) || 0), 0);
  const odo = Number(form.odometer) || 0;
  const meta = WORK_ORDER_STATUS_META[wo?.status] || { label: wo?.status, badge: 'gray' };

  const lineEditor = (canWork && wo && ['Requested', 'Inspecting', 'In Progress'].includes(wo.status)) && (
    <div className="space-y-3 rounded-2xl border border-line bg-white/[0.02] p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-ink">Labour &amp; parts</p>
        <span className="text-sm text-muted">Estimate {money(estimate)}</span>
      </div>
      {labour.map((l, i) => (
        <div key={`l${i}`} className="grid grid-cols-[1fr_70px_90px_auto] gap-2">
          <Input aria-label="Labour description" placeholder="Labour" value={l.description} onChange={(e) => setLabour(labour.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} />
          <Input aria-label="Hours" type="number" min="0" placeholder="Hrs" value={l.hours} onChange={(e) => setLabour(labour.map((x, j) => (j === i ? { ...x, hours: e.target.value } : x)))} />
          <Input aria-label="Rate" type="number" min="0" placeholder="Rate" value={l.rate} onChange={(e) => setLabour(labour.map((x, j) => (j === i ? { ...x, rate: e.target.value } : x)))} />
          <IconButton icon={Trash2} title="Remove" tone="danger" onClick={() => setLabour(labour.filter((_, j) => j !== i))} />
        </div>
      ))}
      {parts.map((p, i) => (
        <div key={`p${i}`} className="grid grid-cols-[1fr_70px_90px_auto] gap-2">
          <Input aria-label="Part" placeholder="Part" value={p.name} onChange={(e) => setParts(parts.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
          <Input aria-label="Quantity" type="number" min="0" placeholder="Qty" value={p.quantity} onChange={(e) => setParts(parts.map((x, j) => (j === i ? { ...x, quantity: e.target.value } : x)))} />
          <Input aria-label="Unit cost" type="number" min="0" placeholder="Cost" value={p.unitCost} onChange={(e) => setParts(parts.map((x, j) => (j === i ? { ...x, unitCost: e.target.value } : x)))} />
          <IconButton icon={Trash2} title="Remove" tone="danger" onClick={() => setParts(parts.filter((_, j) => j !== i))} />
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" icon={Plus} onClick={() => setLabour([...labour, { description: '', hours: 1, rate: 0 }])}>
          Labour
        </Button>
        <Button size="sm" variant="secondary" icon={Plus} onClick={() => setParts([...parts, { name: '', quantity: 1, unitCost: 0 }])}>
          Part
        </Button>
        {wo.status !== 'Requested' && (
          <Button size="sm" loading={busy === 'est'} onClick={() => run('est', () => maintenanceService.estimate(wo._id, { labour, parts, diagnosis: form.diagnosis }))}>
            Save estimate
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <MotionModal open={!!id} onClose={onClose} size="xl" closeDisabled={!!busy} title={wo ? `${wo.woNumber} · ${wo.title}` : 'Work order'}>
      {!wo ? (
        <div className="flex justify-center py-12">
          <Spinner label="Loading work order..." />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge color={meta.badge} dot>
                {meta.label}
              </Badge>
              <Badge color={PRIORITY_META[wo.priority]?.badge}>{wo.priority}</Badge>
              <Badge color="gray">{wo.requestType}</Badge>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <Fact label="Vehicle">{wo.vehicle ? `${wo.vehicle.registrationNumber} · ${wo.vehicle.name}` : '—'}</Fact>
              <Fact label="Type">{wo.maintenanceType}</Fact>
              <Fact label="Requested by">{wo.requestedBy?.name}</Fact>
              <Fact label="Requested">{formatDate(wo.createdAt, true)}</Fact>
              {wo.odometer != null && <Fact label="Odometer">{wo.odometer} km</Fact>}
              <Fact label="Estimate">{money(wo.estimate)}</Fact>
              {wo.actualCost != null && <Fact label="Actual cost">{money(wo.actualCost)}</Fact>}
              {wo.nextServiceKm != null && <Fact label="Next service">{wo.nextServiceKm} km</Fact>}
            </dl>
            {wo.symptoms && <p className="rounded-xl border border-line bg-white/[0.02] px-3 py-2 text-sm text-muted">Symptoms: {wo.symptoms}</p>}
            {wo.diagnosis && <p className="rounded-xl border border-line bg-white/[0.02] px-3 py-2 text-sm text-muted">Diagnosis: {wo.diagnosis}</p>}
            {wo.serviceDetails && <p className="rounded-xl border border-green-400/20 bg-green-400/5 px-3 py-2 text-sm text-green-200">Work done: {wo.serviceDetails}</p>}
            <ol className="space-y-1.5 border-l border-line pl-4">
              {wo.progress.map((p, i) => (
                <li key={i} className="text-xs text-muted">
                  {p.note} <span className="text-faint">· {p.by?.name} · {formatDate(p.at, true)}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="space-y-4">
            {canWork && wo.status === 'Requested' && (
              <div className="space-y-3 rounded-2xl border border-line bg-white/[0.02] p-4">
                <p className="text-sm font-semibold text-ink">Inspect – takes the vehicle off the road</p>
                <FormField label="Odometer (km)" htmlFor="wo-odo" required>
                  <Input id="wo-odo" type="number" min={wo.vehicle?.currentOdometer || 0} value={form.odometer} onChange={set('odometer')} />
                </FormField>
                <FormField label="Symptoms" htmlFor="wo-s">
                  <Textarea id="wo-s" rows={2} value={form.symptoms} onChange={set('symptoms')} />
                </FormField>
                <FormField label="Diagnosis" htmlFor="wo-d">
                  <Textarea id="wo-d" rows={2} value={form.diagnosis} onChange={set('diagnosis')} />
                </FormField>
              </div>
            )}
            {canWork && wo.status === 'Inspecting' && (
              <FormField label="Diagnosis" htmlFor="wo-d2">
                <Textarea id="wo-d2" rows={2} value={form.diagnosis} onChange={set('diagnosis')} />
              </FormField>
            )}

            {lineEditor}

            {canWork && wo.status === 'Requested' && (
              <Button icon={ClipboardCheck} loading={busy === 'inspect'} onClick={() => run('inspect', () => maintenanceService.inspect(wo._id, { odometer: Number(form.odometer), symptoms: form.symptoms, diagnosis: form.diagnosis, labour, parts }))}>
                Save inspection
              </Button>
            )}
            {canWork && wo.status === 'Inspecting' && (
              <Button icon={Play} loading={busy === 'start'} onClick={() => run('start', async () => {
                await maintenanceService.estimate(wo._id, { labour, parts, diagnosis: form.diagnosis });
                return maintenanceService.start(wo._id);
              })}>
                Start work
              </Button>
            )}

            {canWork && wo.status === 'In Progress' && (
              <>
                <div className="flex gap-2">
                  <Input aria-label="Progress note" placeholder="Progress note…" value={form.note} onChange={set('note')} />
                  <Button variant="secondary" loading={busy === 'note'} disabled={!form.note.trim()} onClick={() => run('note', () => maintenanceService.progress(wo._id, form.note))}>
                    Add
                  </Button>
                </div>
                <div className="space-y-3 rounded-2xl border border-green-400/20 bg-green-400/5 p-4">
                  <p className="text-sm font-semibold text-ink">Complete &amp; mark vehicle ready</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormField label="Actual cost" htmlFor="wo-cost" required>
                      <Input id="wo-cost" type="number" min="0" value={form.actualCost} onChange={set('actualCost')} />
                    </FormField>
                    <FormField label="Next service at (km)" htmlFor="wo-next" hint={`Default ${odo + (settings?.maintenance?.serviceIntervalKm || 0)} km`}>
                      <Input id="wo-next" type="number" min={odo + 1} value={form.nextServiceKm} onChange={set('nextServiceKm')} />
                    </FormField>
                  </div>
                  <FormField label="Work done / service details" htmlFor="wo-det" required>
                    <Textarea id="wo-det" rows={2} value={form.serviceDetails} onChange={set('serviceDetails')} />
                  </FormField>
                  <Button
                    variant="success"
                    icon={CheckCircle2}
                    loading={busy === 'complete'}
                    onClick={() => run('complete', () => maintenanceService.complete(wo._id, { actualCost: Number(form.actualCost), serviceDetails: form.serviceDetails, nextServiceKm: form.nextServiceKm === '' ? undefined : Number(form.nextServiceKm) }), true)}
                  >
                    Complete work order
                  </Button>
                </div>
              </>
            )}

            {hasPermission('maintenance.cancel') && ['Requested', 'Inspecting', 'In Progress'].includes(wo.status) && (
              <div className="flex gap-2">
                <Input aria-label="Cancellation reason" placeholder="Reason to cancel…" value={form.reason} onChange={set('reason')} />
                <Button variant="danger" icon={XCircle} loading={busy === 'cancel'} disabled={!form.reason.trim()} onClick={() => run('cancel', () => maintenanceService.cancel(wo._id, form.reason), true)}>
                  Cancel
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
