import { useState, useEffect } from 'react';
import MotionModal from '../../components/cinematic/MotionModal';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import tripService from '../../services/tripService';
import { formatDate } from '../../utils/format';
import { Clock, ShieldCheck, Truck, UserCheck, AlertCircle, Receipt } from 'lucide-react';

export default function TripDetailsModal({ trip, isOpen, onClose }) {
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !trip) return;
    setLoading(true);
    tripService
      .getTripHistory(trip._id)
      .then((h) => setHistory(h))
      .catch(() => setHistory(null))
      .finally(() => setLoading(false));
  }, [isOpen, trip]);

  if (!isOpen || !trip) return null;

  return (
    <MotionModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Trip Dossier: ${trip.tripNumber}`}
      subtitle={`${trip.pickupLocation || trip.origin} → ${trip.destination}`}
    >
      <div className="space-y-6 max-h-[75vh] overflow-y-auto pr-1">
        {/* Core parameters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-900/60 p-4 rounded-xl border border-slate-800 text-xs">
          <div>
            <span className="text-slate-400 block mb-0.5">Customer</span>
            <span className="text-white font-semibold">{trip.customerName || 'N/A'}</span>
            <span className="text-slate-400 block">{trip.customerPhone}</span>
          </div>
          <div>
            <span className="text-slate-400 block mb-0.5">Schedule Window</span>
            <span className="text-slate-200 block">Start: {formatDate(trip.scheduledStartTime || trip.startTime)}</span>
            <span className="text-slate-400 block">End: {formatDate(trip.expectedEndTime || trip.endTime)}</span>
          </div>
          <div>
            <span className="text-slate-400 block mb-0.5">Status & Priority</span>
            <div className="flex items-center gap-2 mt-1">
              <span className="font-semibold text-accent">{trip.status}</span>
              <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                {trip.priority || 'Normal'}
              </span>
            </div>
          </div>
        </div>

        {/* Vehicle & Driver Assignment */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 text-xs">
            <div className="flex items-center gap-2 text-brand font-semibold mb-2">
              <Truck className="w-4 h-4" /> Assigned Vehicle
            </div>
            {trip.vehicle ? (
              <div className="space-y-0.5 text-slate-300">
                <div className="text-white font-medium">{trip.vehicle.registrationNumber || trip.vehicle.licensePlate}</div>
                <div>{trip.vehicle.name || `${trip.vehicle.make} ${trip.vehicle.model}`} ({trip.vehicle.type})</div>
                <div className="text-slate-400">Odometer: {trip.vehicle.currentOdometer || 0} km</div>
              </div>
            ) : (
              <span className="text-slate-500 italic">No vehicle assigned</span>
            )}
          </div>

          <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 text-xs">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold mb-2">
              <UserCheck className="w-4 h-4" /> Assigned Driver
            </div>
            {trip.driver ? (
              <div className="space-y-0.5 text-slate-300">
                <div className="text-white font-medium">{trip.driver.fullName || trip.driver.user?.name}</div>
                <div>Licence: {trip.driver.licenseNumber}</div>
                <div className="text-slate-400">Phone: {trip.driver.phone || trip.driver.user?.phone}</div>
              </div>
            ) : (
              <span className="text-slate-500 italic">No driver assigned</span>
            )}
          </div>
        </div>

        {/* Odometer & Metrics */}
        {(trip.startingOdometer !== undefined || trip.endingOdometer !== undefined) && (
          <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 text-xs grid grid-cols-3 gap-2">
            <div>
              <span className="text-slate-400 block">Starting Odometer</span>
              <span className="text-white font-mono font-medium text-sm">{trip.startingOdometer ?? '—'} km</span>
            </div>
            <div>
              <span className="text-slate-400 block">Ending Odometer</span>
              <span className="text-white font-mono font-medium text-sm">{trip.endingOdometer ?? '—'} km</span>
            </div>
            <div>
              <span className="text-slate-400 block">Total Distance</span>
              <span className="text-emerald-400 font-mono font-bold text-sm">{trip.totalDistance || trip.totalDistanceKm || 0} km</span>
            </div>
          </div>
        )}

        {/* Recorded Expenses */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
            <span className="flex items-center gap-1.5"><Receipt className="w-3.5 h-3.5 text-amber-400" /> Recorded Trip Expenses</span>
            <span className="text-emerald-400 font-mono font-bold">
              Total: ₹{(trip.expenses || []).reduce((acc, curr) => acc + (curr.amount || 0), 0).toFixed(2)}
            </span>
          </div>
          {trip.expenses && trip.expenses.length > 0 ? (
            <div className="space-y-1.5">
              {trip.expenses.map((exp, idx) => (
                <div key={idx} className="flex items-center justify-between bg-slate-900/40 px-3 py-2 rounded-lg border border-slate-800 text-xs">
                  <div>
                    <span className="font-semibold text-white mr-2">{exp.expenseType}</span>
                    <span className="text-slate-400">{exp.description || 'No description'}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-emerald-400 font-medium">₹{Number(exp.amount).toFixed(2)}</span>
                    <div className="text-[10px] text-slate-500">{new Date(exp.date).toLocaleDateString()}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-slate-500 italic bg-slate-900/30 p-3 rounded-lg border border-slate-800/60">
              No expenses recorded for this trip.
            </div>
          )}
        </div>

        {/* Audit Status History */}
        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-accent" /> Status Audit Trail
          </span>
          <div className="space-y-1.5">
            {(history?.statusHistory || trip.statusHistory || []).map((h, i) => (
              <div key={i} className="flex items-start justify-between bg-slate-900/40 px-3 py-2 rounded-lg border border-slate-800 text-xs">
                <div>
                  <span className="font-semibold text-slate-200">{h.action}</span>
                  {h.details && <p className="text-slate-400 text-[11px] mt-0.5">{h.details}</p>}
                  {h.reason && <p className="text-amber-400/90 italic text-[11px] mt-0.5">Reason: {h.reason}</p>}
                </div>
                <div className="text-right text-[10px] text-slate-500">
                  <div>{formatDate(h.timestamp)}</div>
                  <div className="text-slate-400">{h.performedBy?.name || 'System'}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-700/50">
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </MotionModal>
  );
}

