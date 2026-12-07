import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import MotionModal from '../../components/cinematic/MotionModal';
import Button from '../../components/ui/Button';
import { FormField, Input, Select } from '../../components/ui/FormField';
import AttachmentManager, { RECEIPT_ACCEPT, RECEIPT_TYPES } from '../../components/ui/AttachmentManager';
import tripService from '../../services/tripService';
import { getErrorMessage } from '../../services/api';
import useSettings, { money } from '../../hooks/useSettings';
import { currencyName } from '../../utils/currency';
import { getPosition, NO_LOCATION_MSG } from '../../utils/geo';

/*
 * Record a trip expense with its receipt. Categories, currency, the receipt
 * rule and the size limit all come from company Settings. The expense goes to
 * the accountant's review queue.
 */
export default function TripExpenseModal({ trip, isOpen, onClose, onSuccess }) {
  const settings = useSettings();
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [billCurrency, setBillCurrency] = useState('');
  const [fuelLitres, setFuelLitres] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState([]);

  useEffect(() => {
    if (isOpen) {
      setCategory(settings?.expenseCategories?.[0] || '');
      setAmount('');
      setBillCurrency(settings?.company?.currency || '');
      setFuelLitres('');
      setDescription('');
      setFiles([]);
    }
  }, [isOpen, settings]);

  if (!isOpen || !trip) return null;
  const currency = settings?.company?.currency || '';
  // Bills may be in the company currency or any currency with a rate in Settings.
  // Exchange rates are not used for now: bills are always in the company currency.
  // const rates = settings?.exchangeRates || [];
  const rates = [];
  const rate = billCurrency && billCurrency !== currency ? rates.find((r) => r.currency === billCurrency)?.rate : null;
  const converted = rate && Number(amount) > 0 ? Math.round(Number(amount) * rate * 100) / 100 : null;
  const currencyOptions = [currency, ...rates.map((r) => r.currency)].filter(Boolean).map((c) => ({ value: c, label: `${c} – ${currencyName(c)}` }));
  const maxMb = settings?.expenses?.maxReceiptMb || 5;
  const receiptRequired = settings?.expenses?.receiptRequired;
  const isFuel = /fuel|diesel|petrol|cng/i.test(category);
  const requireLocation = settings?.fraudChecks?.requireLocation;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const num = Number(amount);
    if (!num || num <= 0) {
      toast.error('Enter a valid positive amount.');
      return;
    }
    if (isFuel && !(Number(fuelLitres) > 0)) {
      toast.error('Enter the litres shown on the fuel bill.');
      return;
    }
    setLoading(true);
    try {
      // Where the phone is when the expense is submitted (compared with the trip route)
      const geo = await getPosition();
      if (!geo && requireLocation) {
        toast.error(NO_LOCATION_MSG);
        return;
      }
      const res = await tripService.addTripExpense(trip._id, { category, amount: num, currency: billCurrency || undefined, description, fuelLitres: isFuel ? fuelLitres : undefined }, files, geo);
      toast.success(`${res.data.expenseNumber} submitted for review`);
      if (!geo) toast(NO_LOCATION_MSG, { icon: '📍' });
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <MotionModal
      isOpen={isOpen}
      onClose={onClose}
      closeDisabled={loading}
      title="Record trip expense"
      subtitle={`Trip ${trip.tripNumber} (${trip.pickupLocation} → ${trip.destination})`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" form="trip-expense-form" loading={loading} disabled={!settings}>
            Submit expense
          </Button>
        </>
      }
    >
      <form id="trip-expense-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Category" htmlFor="exp-category" required>
            <Select
              id="exp-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={(settings?.expenseCategories || []).map((c) => ({ value: c, label: c }))}
            />
          </FormField>
          <FormField label="Amount (as on the bill)" htmlFor="exp-amount" required>
            <div className="flex gap-2">
              <Input id="exp-amount" type="number" inputMode="decimal" step="0.01" min="0.01" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
              {currencyOptions.length > 1 ? (
                <Select aria-label="Bill currency" className="w-28 shrink-0" value={billCurrency} onChange={(e) => setBillCurrency(e.target.value)} options={currencyOptions.map((o) => ({ value: o.value, label: o.value }))} />
              ) : (
                <span className="flex items-center px-2 text-sm text-muted">{currency}</span>
              )}
            </div>
            {rate && (
              <p className="mt-1 text-xs text-muted">
                {converted ? <strong className="text-ink">≈ {money(converted, currency)}</strong> : null}
                {converted ? ' · ' : ''}1 {billCurrency} = {money(rate, currency)}
              </p>
            )}
          </FormField>
        </div>
        {isFuel && (
          <FormField label="Fuel quantity (litres)" htmlFor="exp-litres" required hint="As printed on the fuel bill">
            <Input id="exp-litres" type="number" inputMode="decimal" step="0.01" min="0" value={fuelLitres} onChange={(e) => setFuelLitres(e.target.value)} />
          </FormField>
        )}
        <FormField label="Description / vendor" htmlFor="exp-desc">
          <Input id="exp-desc" placeholder="e.g. fuel station, toll plaza" maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} />
        </FormField>
        <AttachmentManager
          id="exp-receipts"
          title="Receipts"
          hint={`Photos or PDFs, up to ${maxMb} MB each.${receiptRequired ? ' Required before the expense can be approved – you can also add them later.' : ''}`}
          emptyText="No receipt attached yet."
          accept={RECEIPT_ACCEPT}
          allowedTypes={RECEIPT_TYPES}
          maxMb={maxMb}
          files={files}
          onFilesChange={setFiles}
        />
      </form>
    </MotionModal>
  );
}
