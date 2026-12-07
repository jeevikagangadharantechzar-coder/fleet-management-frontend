import { useEffect, useState } from 'react';
import { Download, Plus, Save, Trash2, X } from 'lucide-react';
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
import { CURRENCY_OPTIONS, currencyName, isCurrency } from '../../utils/currency';
import { formatDate } from '../../utils/format';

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
        // Exchange rates are not used for now (section hidden below) – saved rates are left untouched.
        // exchangeRates: s.exchangeRates.filter((r) => r.currency).map((r) => ({ currency: r.currency, rate: Number(r.rate) })),
        fraudChecks: {
          ...s.fraudChecks,
          fuelPricePerLitre: Number(s.fraudChecks.fuelPricePerLitre) || 0,
          fuelPriceTolerancePct: Number(s.fraudChecks.fuelPriceTolerancePct),
          fuelEfficiencyTolerancePct: Number(s.fraudChecks.fuelEfficiencyTolerancePct),
          offRouteKm: Number(s.fraudChecks.offRouteKm),
        },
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
          {['name', 'email', 'phone'].map((k) => (
            <FormField key={k} label={k[0].toUpperCase() + k.slice(1)} htmlFor={`c-${k}`}>
              <Input id={`c-${k}`} value={s.company[k] || ''} maxLength={120} onChange={(e) => set(`company.${k}`, e.target.value)} />
            </FormField>
          ))}
          <FormField label="Currency" htmlFor="c-currency" hint="New expenses use this. Existing expenses keep the currency they were recorded in.">
            <Select
              id="c-currency"
              value={s.company.currency || 'INR'}
              onChange={(e) => set('company.currency', e.target.value)}
              options={isCurrency(s.company.currency) || !s.company.currency ? CURRENCY_OPTIONS : [{ value: s.company.currency, label: `${s.company.currency} (not recognised)` }, ...CURRENCY_OPTIONS]}
            />
          </FormField>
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

        {/* Exchange rates – not needed for now. Uncomment to bring the section back
            (also uncomment `exchangeRates` in save() and `rates` in trips/TripExpenseModal.jsx).
        <ExchangeRates s={s} setS={setS} canEdit={canEdit} /> */}

        <GlassPanel title="Fraud checks" subtitle="Red flags shown to reviewers. They never block a claim on their own." bodyClassName="space-y-4 p-5">
          <Checkbox checked={s.fraudChecks.requireOdometerPhoto} onChange={(v) => set('fraudChecks.requireOdometerPhoto', v)} label="Odometer photo required to start and complete a trip" />
          <Checkbox
            checked={s.fraudChecks.requireLocation}
            onChange={(v) => set('fraudChecks.requireLocation', v)}
            label="Phone location required"
            description="Start, complete and expenses are refused unless the phone shares its GPS location. Needs HTTPS on the live site."
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label={`Today's fuel price (${s.company.currency} per litre)`} htmlFor="f-price" hint="0 turns the price check off">
              <Input id="f-price" type="number" min="0" step="0.01" value={s.fraudChecks.fuelPricePerLitre} onChange={(e) => set('fraudChecks.fuelPricePerLitre', e.target.value)} />
            </FormField>
            <FormField label="Price tolerance (%)" htmlFor="f-ptol" hint="Litres × price vs amount claimed">
              <Input id="f-ptol" type="number" min="0" max="100" value={s.fraudChecks.fuelPriceTolerancePct} onChange={(e) => set('fraudChecks.fuelPriceTolerancePct', e.target.value)} />
            </FormField>
            <FormField label="Fuel above normal allowed (%)" htmlFor="f-etol" hint="Uses each vehicle's mileage (km/L)">
              <Input id="f-etol" type="number" min="0" max="300" value={s.fraudChecks.fuelEfficiencyTolerancePct} onChange={(e) => set('fraudChecks.fuelEfficiencyTolerancePct', e.target.value)} />
            </FormField>
            <FormField label="Off-route distance (km)" htmlFor="f-route" hint="Expense submitted further than this from the route">
              <Input id="f-route" type="number" min="1" max="500" value={s.fraudChecks.offRouteKm} onChange={(e) => set('fraudChecks.offRouteKm', e.target.value)} />
            </FormField>
          </div>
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

/*
 * Currencies drivers may record expenses in, each with its rate to the company currency.
 * "Fetch latest rates" fills today's market rates (editable); nothing is saved until "Save settings".
 */
function ExchangeRates({ s, setS, canEdit }) {
  const base = s.company.currency;
  const [fetching, setFetching] = useState(false);
  const [latest, setLatest] = useState(null);
  const rows = s.exchangeRates || [];
  const used = new Set([base, ...rows.map((r) => r.currency)]);
  const setRows = (next) => setS((prev) => ({ ...prev, exchangeRates: next }));

  const fetchLatest = async () => {
    setFetching(true);
    try {
      const data = await settingsService.latestRates();
      if (data.base !== base) {
        toast.error(`Save the new company currency (${base}) first, then fetch rates.`);
        return;
      }
      setLatest(data);
      const updated = rows.map((r) => (data.rates[r.currency] ? { ...r, rate: data.rates[r.currency] } : r));
      setRows(updated);
      const n = rows.filter((r) => data.rates[r.currency]).length;
      toast.success(rows.length ? `Updated ${n} rate${n === 1 ? '' : 's'} – check them, then Save settings` : 'Rates loaded – add a currency to use them');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setFetching(false);
    }
  };

  const add = () => {
    const first = CURRENCY_OPTIONS.find((o) => !used.has(o.value));
    if (first) setRows([...rows, { currency: first.value, rate: latest?.rates[first.value] ?? '' }]);
  };

  return (
    <GlassPanel
      title="Exchange rates"
      subtitle={`Expenses paid in these currencies are converted to ${base}`}
      bodyClassName="space-y-3 p-5"
    >
      {rows.length === 0 && <p className="text-sm text-muted">Only {base} expenses are allowed. Add a currency to let drivers record bills paid in it.</p>}
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto_140px_auto_auto] items-center gap-2">
          <Select
            aria-label="Currency"
            value={r.currency}
            onChange={(e) => setRows(rows.map((x, j) => (j === i ? { currency: e.target.value, rate: latest?.rates[e.target.value] ?? '' } : x)))}
            options={CURRENCY_OPTIONS.filter((o) => o.value === r.currency || !used.has(o.value))}
          />
          <span className="text-sm whitespace-nowrap text-muted">1 {r.currency} =</span>
          <Input aria-label={`Rate for ${r.currency}`} type="number" min="0" step="any" value={r.rate} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, rate: e.target.value } : x)))} />
          <span className="text-sm text-muted">{base}</span>
          <IconButton icon={Trash2} title={`Remove ${currencyName(r.currency)}`} tone="danger" onClick={() => setRows(rows.filter((_, j) => j !== i))} />
        </div>
      ))}
      {canEdit && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button size="sm" variant="secondary" icon={Plus} onClick={add}>
            Add currency
          </Button>
          <Button size="sm" variant="secondary" icon={Download} onClick={fetchLatest} loading={fetching}>
            Fetch latest rates
          </Button>
        </div>
      )}
      <p className="text-xs text-faint">
        {latest
          ? `Market rates from ${latest.source}, ${formatDate(latest.updatedAt, true)}. Edit any value before saving.`
          : s.exchangeRatesUpdatedAt
            ? `Rates last saved ${formatDate(s.exchangeRatesUpdatedAt, true)}.`
            : "Fetch today's market rates or type your own."}{' '}
        Expenses keep the rate they were recorded with.
      </p>
    </GlassPanel>
  );
}
