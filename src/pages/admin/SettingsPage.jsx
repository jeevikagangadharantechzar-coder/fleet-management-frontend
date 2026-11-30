import { useEffect, useState } from 'react';
import { Plus, Save, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/ui/PageHeader';
import ShardPanel from '../../components/cinematic/ShardPanel';
import GlassPanel from '../../components/cinematic/GlassPanel';
import Button from '../../components/ui/Button';
import Checkbox from '../../components/ui/Checkbox';
import IconButton from '../../components/ui/IconButton';
import Spinner from '../../components/ui/Spinner';
import { FormField, Input, Select } from '../../components/ui/FormField';
import settingsService from '../../services/settingsService';
import { refreshSettings } from '../../hooks/useSettings';
import { getErrorMessage } from '../../services/api';
import useAuth from '../../hooks/useAuth';

// Company settings: profile, option lists and business rules (stored in the database).
export default function SettingsPage() {
  const { hasPermission } = useAuth();
  const canEdit = hasPermission('settings.edit');
  const [s, setS] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    settingsService.get().then(setS).catch((err) => toast.error(getErrorMessage(err)));
  }, []);

  if (!s) {
    return (
      <div className="flex justify-center py-16">
        <Spinner label="Loading settings..." />
      </div>
    );
  }

  const set = (path, value) =>
    setS((prev) => {
      const next = structuredClone(prev);
      const keys = path.split('.');
      let o = next;
      keys.slice(0, -1).forEach((k) => (o = o[k]));
      o[keys.at(-1)] = value;
      return next;
    });

  const save = async () => {
    setSaving(true);
    try {
      const res = await settingsService.update({
        company: s.company,
        vehicleTypes: s.vehicleTypes,
        licenceClasses: s.licenceClasses,
        vehicleDocumentTypes: s.vehicleDocumentTypes,
        expenseCategories: s.expenseCategories,
        maintenanceTypes: s.maintenanceTypes,
        trips: s.trips,
        expenses: { ...s.expenses, highValueThreshold: Number(s.expenses.highValueThreshold), maxReceiptMb: Number(s.expenses.maxReceiptMb) },
        maintenance: { serviceIntervalKm: Number(s.maintenance.serviceIntervalKm), serviceDueWarningKm: Number(s.maintenance.serviceDueWarningKm) },
        alertWindows: s.alertWindows.map(Number),
      });
      setS(res.data);
      await refreshSettings();
      toast.success('Settings saved');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <ShardPanel index={0} delay={0.05} tiles={false}>
        <PageHeader
          eyebrow="Administration"
          title="Settings"
          subtitle="Company profile, the option lists every form uses, and the business rules the system enforces."
          actions={
            canEdit && (
              <Button icon={Save} onClick={save} loading={saving}>
                Save settings
              </Button>
            )
          }
        />
      </ShardPanel>

      <fieldset disabled={!canEdit} className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <GlassPanel title="Company profile" bodyClassName="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
          {['name', 'email', 'phone', 'currency'].map((k) => (
            <FormField key={k} label={k[0].toUpperCase() + k.slice(1)} htmlFor={`c-${k}`}>
              <Input id={`c-${k}`} value={s.company[k] || ''} maxLength={k === 'currency' ? 3 : 120} onChange={(e) => set(`company.${k}`, e.target.value)} />
            </FormField>
          ))}
          <FormField label="Address" htmlFor="c-address" className="sm:col-span-2">
            <Input id="c-address" value={s.company.address || ''} onChange={(e) => set('company.address', e.target.value)} />
          </FormField>
        </GlassPanel>

        <GlassPanel title="Business rules" bodyClassName="space-y-4 p-5">
          <Checkbox checked={s.trips.requireApproval} onChange={(v) => set('trips.requireApproval', v)} label="New trips need manager approval" description="When on, trips go to Pending Approval before dispatch." />
          <Checkbox checked={s.expenses.receiptRequired} onChange={(v) => set('expenses.receiptRequired', v)} label="Receipt required to approve an expense" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label={`High-value expense above (${s.company.currency})`} htmlFor="b-high" hint="Needs the “approve high-value” permission">
              <Input id="b-high" type="number" min="0" value={s.expenses.highValueThreshold} onChange={(e) => set('expenses.highValueThreshold', e.target.value)} />
            </FormField>
            <FormField label="Max receipt size (MB)" htmlFor="b-mb">
              <Input id="b-mb" type="number" min="1" max="20" value={s.expenses.maxReceiptMb} onChange={(e) => set('expenses.maxReceiptMb', e.target.value)} />
            </FormField>
            <FormField label="Service interval (km)" htmlFor="b-int">
              <Input id="b-int" type="number" min="100" value={s.maintenance.serviceIntervalKm} onChange={(e) => set('maintenance.serviceIntervalKm', e.target.value)} />
            </FormField>
            <FormField label="Warn before service (km)" htmlFor="b-warn">
              <Input id="b-warn" type="number" min="0" value={s.maintenance.serviceDueWarningKm} onChange={(e) => set('maintenance.serviceDueWarningKm', e.target.value)} />
            </FormField>
          </div>
          <ListEditor label="Expiry alert windows (days before)" values={s.alertWindows.map(String)} onChange={(v) => set('alertWindows', v)} type="number" />
        </GlassPanel>

        <GlassPanel title="Vehicle types" subtitle="Each type can require a licence class" bodyClassName="space-y-2 p-5">
          {s.vehicleTypes.map((t, i) => (
            <div key={i} className="grid grid-cols-[1fr_140px_auto] gap-2">
              <Input aria-label="Vehicle type" value={t.name} onChange={(e) => set('vehicleTypes', s.vehicleTypes.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
              <Select
                aria-label="Licence class"
                placeholder="No class"
                options={s.licenceClasses.map((c) => ({ value: c, label: c }))}
                value={t.licenceClass}
                onChange={(e) => set('vehicleTypes', s.vehicleTypes.map((x, j) => (j === i ? { ...x, licenceClass: e.target.value } : x)))}
              />
              <IconButton icon={Trash2} title="Remove" tone="danger" onClick={() => set('vehicleTypes', s.vehicleTypes.filter((_, j) => j !== i))} />
            </div>
          ))}
          {canEdit && (
            <Button size="sm" variant="secondary" icon={Plus} onClick={() => set('vehicleTypes', [...s.vehicleTypes, { name: '', licenceClass: '' }])}>
              Add type
            </Button>
          )}
        </GlassPanel>

        <GlassPanel title="Option lists" bodyClassName="space-y-5 p-5">
          <ListEditor label="Licence classes" values={s.licenceClasses} onChange={(v) => set('licenceClasses', v.map((x) => x.toUpperCase()))} />
          <ListEditor label="Expense categories" values={s.expenseCategories} onChange={(v) => set('expenseCategories', v)} />
          <ListEditor label="Maintenance types" values={s.maintenanceTypes} onChange={(v) => set('maintenanceTypes', v)} />
          <ListEditor label="Vehicle document types" values={s.vehicleDocumentTypes} onChange={(v) => set('vehicleDocumentTypes', v)} />
        </GlassPanel>
      </fieldset>
    </div>
  );
}

// Chip list with add/remove – reusable for any list of strings.
function ListEditor({ label, values, onChange, type = 'text' }) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const v = draft.trim();
    if (v && !values.includes(v)) onChange([...values, v]);
    setDraft('');
  };
  return (
    <div>
      <p className="mb-2 text-xs font-medium tracking-wide text-muted">{label}</p>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {values.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full border border-line bg-white/[0.04] py-0.5 pr-1 pl-2.5 text-xs text-ink">
            {v}
            <button type="button" aria-label={`Remove ${v}`} className="rounded-full p-0.5 text-faint hover:text-red-300" onClick={() => onChange(values.filter((x) => x !== v))}>
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <Input aria-label={`Add to ${label}`} type={type} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())} placeholder="Add…" />
        <Button size="sm" variant="secondary" onClick={add} disabled={!draft.trim()}>
          Add
        </Button>
      </div>
    </div>
  );
}
