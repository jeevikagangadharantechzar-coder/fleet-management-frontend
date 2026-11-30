import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import MotionModal from '../../components/cinematic/MotionModal';
import Button from '../../components/ui/Button';
import { FormField, Input, Select } from '../../components/ui/FormField';
import AttachmentManager, { RECEIPT_ACCEPT, RECEIPT_TYPES } from '../../components/ui/AttachmentManager';
import tripService from '../../services/tripService';
import { getErrorMessage } from '../../services/api';
import useSettings from '../../hooks/useSettings';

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
  const [fuelLitres, setFuelLitres] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState([]);

  useEffect(() => {
    if (isOpen) {
      setCategory(settings?.expenseCategories?.[0] || '');
      setAmount('');
      setFuelLitres('');
      setDescription('');
      setFiles([]);
    }
  }, [isOpen, settings]);

  if (!isOpen || !trip) return null;
  const currency = settings?.company?.currency || '';
  const maxMb = settings?.expenses?.maxReceiptMb || 5;
  const receiptRequired = settings?.expenses?.receiptRequired;
  const isFuel = /fuel/i.test(category);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const num = Number(amount);
    if (!num || num <= 0) {
      toast.error('Enter a valid positive amount.');
      return;
    }
    setLoading(true);
    try {
      const res = await tripService.addTripExpense(trip._id, { category, amount: num, description, fuelLitres: isFuel ? fuelLitres : undefined }, files);
      toast.success(`${res.data.expenseNumber} submitted for review`);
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
          <FormField label={`Amount ${currency ? `(${currency})` : ''}`} htmlFor="exp-amount" required>
            <Input id="exp-amount" type="number" inputMode="decimal" step="0.01" min="0.01" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </FormField>
        </div>
        {isFuel && (
          <FormField label="Fuel quantity (litres)" htmlFor="exp-litres" hint="Optional">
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
