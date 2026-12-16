import { useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';

const toLocalInputParts = (isoDate) => {
  if (!isoDate) return { travelDate: '', departureTime: '' };
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return { travelDate: '', departureTime: '' };
  const pad = (n) => String(n).padStart(2, '0');
  return {
    travelDate: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    departureTime: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
};

export default function RideForm({
  initialRide = null,
  minSeatsAllowed = 1,
  submitLabel = 'Publish Ride',
  onSubmit,
}) {
  const initialParts = toLocalInputParts(initialRide?.departureAt);

  const [form, setForm] = useState({
    pickupLocation: initialRide?.pickupLocation || '',
    dropLocation: initialRide?.dropLocation || '',
    travelDate: initialParts.travelDate,
    departureTime: initialParts.departureTime,
    autoName: initialRide?.autoName || '',
    autoPhone: initialRide?.autoPhone || '',
    totalSeats: initialRide?.totalSeats ?? 3,
    totalFare: initialRide?.totalFare ?? '',
    notes: initialRide?.notes || '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (!form.pickupLocation.trim()) next.pickupLocation = 'Pickup location is required';
    if (!form.dropLocation.trim()) next.dropLocation = 'Destination is required';
    if (!form.travelDate) next.travelDate = 'Travel date is required';
    if (!form.departureTime) next.departureTime = 'Departure time is required';

    if (form.travelDate && form.departureTime) {
      const combined = new Date(`${form.travelDate}T${form.departureTime}`);
      if (Number.isNaN(combined.getTime()) || combined <= new Date()) {
        next.departureTime = 'Departure date and time must be in the future';
      }
    }

    if (!form.autoName.trim()) next.autoName = 'Auto name is required';
    if (!form.autoPhone.trim() || !/^[0-9+\-\s()]{7,20}$/.test(form.autoPhone.trim())) {
      next.autoPhone = 'Valid auto/driver phone number is required';
    }

    const seats = Number(form.totalSeats);
    if (!Number.isInteger(seats) || seats < minSeatsAllowed || seats > 20) {
      next.totalSeats = `Total seats must be between ${minSeatsAllowed} and 20`;
    }

    const fare = Number(form.totalFare);
    if (form.totalFare === '' || Number.isNaN(fare) || fare < 0) {
      next.totalFare = 'Estimated total fare must be 0 or greater';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (apiError) setApiError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setApiError('');
    try {
      const departureAt = new Date(`${form.travelDate}T${form.departureTime}`).toISOString();
      await onSubmit({
        pickupLocation: form.pickupLocation.trim(),
        dropLocation: form.dropLocation.trim(),
        departureAt,
        autoName: form.autoName.trim(),
        autoPhone: form.autoPhone.trim(),
        totalSeats: Number(form.totalSeats),
        totalFare: Number(form.totalFare),
        notes: form.notes.trim(),
      });
    } catch (err) {
      setApiError(err.response?.data?.message || 'Unable to save ride. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const seatsNum = Number(form.totalSeats) || 1;
  const fareNum = Number(form.totalFare) || 0;
  const bookedSeats = initialRide?.seatsBooked || 1;
  const estPerPerson = bookedSeats > 0 ? (fareNum / bookedSeats).toFixed(2) : '0.00';

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {apiError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{apiError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="pickupLocation" className="block text-sm font-medium text-slate-700 mb-1">
            Main Pickup Location
          </label>
          <input
            id="pickupLocation"
            name="pickupLocation"
            type="text"
            value={form.pickupLocation}
            onChange={handleChange}
            placeholder="Main Campus Gate"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {errors.pickupLocation && (
            <p className="mt-1 text-xs text-rose-600">{errors.pickupLocation}</p>
          )}
        </div>

        <div>
          <label htmlFor="dropLocation" className="block text-sm font-medium text-slate-700 mb-1">
            Main Destination
          </label>
          <input
            id="dropLocation"
            name="dropLocation"
            type="text"
            value={form.dropLocation}
            onChange={handleChange}
            placeholder="Central Railway Station"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {errors.dropLocation && (
            <p className="mt-1 text-xs text-rose-600">{errors.dropLocation}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="travelDate" className="block text-sm font-medium text-slate-700 mb-1">
            Travel Date
          </label>
          <input
            id="travelDate"
            name="travelDate"
            type="date"
            value={form.travelDate}
            onChange={handleChange}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {errors.travelDate && <p className="mt-1 text-xs text-rose-600">{errors.travelDate}</p>}
        </div>

        <div>
          <label htmlFor="departureTime" className="block text-sm font-medium text-slate-700 mb-1">
            Departure Time
          </label>
          <input
            id="departureTime"
            name="departureTime"
            type="time"
            value={form.departureTime}
            onChange={handleChange}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {errors.departureTime && (
            <p className="mt-1 text-xs text-rose-600">{errors.departureTime}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="autoName" className="block text-sm font-medium text-slate-700 mb-1">
            Auto / Driver Name
          </label>
          <input
            id="autoName"
            name="autoName"
            type="text"
            value={form.autoName}
            onChange={handleChange}
            placeholder="Ramesh Auto"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {errors.autoName && <p className="mt-1 text-xs text-rose-600">{errors.autoName}</p>}
        </div>

        <div>
          <label htmlFor="autoPhone" className="block text-sm font-medium text-slate-700 mb-1">
            Auto / Driver Phone
          </label>
          <input
            id="autoPhone"
            name="autoPhone"
            type="tel"
            value={form.autoPhone}
            onChange={handleChange}
            placeholder="9123456780"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {errors.autoPhone && <p className="mt-1 text-xs text-rose-600">{errors.autoPhone}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="totalSeats" className="block text-sm font-medium text-slate-700 mb-1">
            Total Seat Capacity (includes you)
          </label>
          <input
            id="totalSeats"
            name="totalSeats"
            type="number"
            min={minSeatsAllowed}
            max={20}
            value={form.totalSeats}
            onChange={handleChange}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {errors.totalSeats && <p className="mt-1 text-xs text-rose-600">{errors.totalSeats}</p>}
        </div>

        <div>
          <label htmlFor="totalFare" className="block text-sm font-medium text-slate-700 mb-1">
            Estimated Total Fare (₹)
          </label>
          <input
            id="totalFare"
            name="totalFare"
            type="number"
            min={0}
            step="1"
            value={form.totalFare}
            onChange={handleChange}
            placeholder="150"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {errors.totalFare && <p className="mt-1 text-xs text-rose-600">{errors.totalFare}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="notes" className="block text-sm font-medium text-slate-700 mb-1">
          Optional Notes
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={3}
          maxLength={500}
          value={form.notes}
          onChange={handleChange}
          placeholder="Pickup landmark, luggage info, etc."
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-600 flex flex-wrap justify-between gap-2">
        <span>
          Booked seats: <strong>{bookedSeats}</strong> / {seatsNum} (
          <strong>{Math.max(0, seatsNum - bookedSeats)}</strong> available)
        </span>
        <span>
          Current estimate: <strong>₹{estPerPerson}/person</strong>
        </span>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition"
      >
        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
        <span>{submitting ? 'Saving...' : submitLabel}</span>
      </button>
    </form>
  );
}
