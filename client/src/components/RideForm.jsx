import { useState } from 'react';
import { AlertCircle, Calendar, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { COLORS, RouteVisualizer } from './BrandGraphics';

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
  const [dateFocused, setDateFocused] = useState(false);
  const [timeFocused, setTimeFocused] = useState(false);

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

  const seatsNum = Math.max(1, Number(form.totalSeats) || 1);
  const fareNum = Number(form.totalFare) || 0;
  const bookedSeats = initialRide?.seatsBooked || 1;
  const openSeats = Math.max(0, seatsNum - bookedSeats);
  const estPerPerson = bookedSeats > 0 ? (fareNum / bookedSeats).toFixed(2) : '0.00';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="lg:col-span-7 bg-white rounded-3xl border-2 border-[#1A1A1A] p-4 sm:p-6 shadow-[4px_4px_0px_#1A1A1A] space-y-3.5"
      >
        {apiError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl bg-[#F4C3D4] border-2 border-[#1A1A1A] px-4 py-3 text-xs font-bold text-[#1A1A1A]"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{apiError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="pickupLocation" className="block text-xs font-extrabold uppercase mb-1.5">
              Main Pickup Location
            </label>
            <input
              id="pickupLocation"
              name="pickupLocation"
              type="text"
              value={form.pickupLocation}
              onChange={handleChange}
              placeholder="Main Campus Gate"
              className="w-full px-3.5 py-3 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
            />
            {errors.pickupLocation && (
              <p className="mt-1 text-xs font-bold text-red-600">{errors.pickupLocation}</p>
            )}
          </div>

          <div>
            <label htmlFor="dropLocation" className="block text-xs font-extrabold uppercase mb-1.5">
              Main Destination
            </label>
            <input
              id="dropLocation"
              name="dropLocation"
              type="text"
              value={form.dropLocation}
              onChange={handleChange}
              placeholder="Central Railway Station"
              className="w-full px-3.5 py-3 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
            />
            {errors.dropLocation && (
              <p className="mt-1 text-xs font-bold text-red-600">{errors.dropLocation}</p>
            )}
          </div>

          <div>
            <label htmlFor="travelDate" className="block text-xs font-extrabold uppercase mb-1.5">
              Travel Date
            </label>
            <div className="relative">
              <input
                id="travelDate"
                name="travelDate"
                type={form.travelDate || dateFocused ? 'date' : 'text'}
                placeholder="dd-mm-yyyy"
                value={form.travelDate}
                onFocus={() => setDateFocused(true)}
                onBlur={() => setDateFocused(false)}
                onChange={handleChange}
                className="w-full px-3.5 pr-10 py-3 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
              />
              {!form.travelDate && !dateFocused && (
                <Calendar className="w-4 h-4 text-[#1A1A1A]/70 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
            </div>
            {errors.travelDate && (
              <p className="mt-1 text-xs font-bold text-red-600">{errors.travelDate}</p>
            )}
          </div>

          <div>
            <label htmlFor="departureTime" className="block text-xs font-extrabold uppercase mb-1.5">
              Departure Time
            </label>
            <div className="relative">
              <input
                id="departureTime"
                name="departureTime"
                type={form.departureTime || timeFocused ? 'time' : 'text'}
                placeholder="--:--"
                value={form.departureTime}
                onFocus={() => setTimeFocused(true)}
                onBlur={() => setTimeFocused(false)}
                onChange={handleChange}
                className="w-full px-3.5 pr-10 py-3 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
              />
              {!form.departureTime && !timeFocused && (
                <Clock className="w-4 h-4 text-[#1A1A1A]/70 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
            </div>
            {errors.departureTime && (
              <p className="mt-1 text-xs font-bold text-red-600">{errors.departureTime}</p>
            )}
          </div>

          <div>
            <label htmlFor="autoName" className="block text-xs font-extrabold uppercase mb-1.5">
              Auto / Driver Name
            </label>
            <input
              id="autoName"
              name="autoName"
              type="text"
              value={form.autoName}
              onChange={handleChange}
              placeholder="Ramesh Auto"
              className="w-full px-3.5 py-3 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
            />
            {errors.autoName && (
              <p className="mt-1 text-xs font-bold text-red-600">{errors.autoName}</p>
            )}
          </div>

          <div>
            <label htmlFor="autoPhone" className="block text-xs font-extrabold uppercase mb-1.5">
              Auto / Driver Phone
            </label>
            <input
              id="autoPhone"
              name="autoPhone"
              type="tel"
              value={form.autoPhone}
              onChange={handleChange}
              placeholder="9123456780"
              className="w-full px-3.5 py-3 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
            />
            {errors.autoPhone && (
              <p className="mt-1 text-xs font-bold text-red-600">{errors.autoPhone}</p>
            )}
          </div>

          <div>
            <label htmlFor="totalSeats" className="block text-xs font-extrabold uppercase mb-1.5">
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
              className="w-full px-3.5 py-3 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
            />
            {errors.totalSeats && (
              <p className="mt-1 text-xs font-bold text-red-600">{errors.totalSeats}</p>
            )}
          </div>

          <div>
            <label htmlFor="totalFare" className="block text-xs font-extrabold uppercase mb-1.5">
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
              className="w-full px-3.5 py-3 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
            />
            {errors.totalFare && (
              <p className="mt-1 text-xs font-bold text-red-600">{errors.totalFare}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="notes" className="block text-xs font-extrabold uppercase mb-1.5">
            Optional Notes
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={2}
            maxLength={500}
            value={form.notes}
            onChange={handleChange}
            placeholder="Pickup landmark, luggage info, etc."
            className="w-full px-3.5 py-3 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          style={{ backgroundColor: COLORS.neonLime }}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-extrabold text-sm text-[#1A1A1A] border-2 border-[#1A1A1A] shadow-[4px_4px_0px_#1A1A1A] hover:translate-x-[1px] hover:translate-y-[1px] transition disabled:opacity-60 cursor-pointer"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <CheckCircle2 className="w-4 h-4" strokeWidth={2.5} />
          )}
          <span>{submitting ? 'Saving...' : submitLabel}</span>
        </button>
      </form>

      <aside className="lg:col-span-5 lg:sticky lg:top-24">
        <div
          className="rounded-3xl border-2 border-[#1A1A1A] p-6 text-white shadow-[5px_5px_0px_#1A1A1A]"
          style={{ backgroundColor: COLORS.deepIndigo }}
        >
          <div className="flex items-center justify-between mb-4">
            <span
              className="px-3 py-1 rounded-full text-xs font-extrabold text-[#1A1A1A] border border-[#1A1A1A]"
              style={{ backgroundColor: COLORS.neonLime }}
            >
              Live Fare-Split Preview
            </span>
          </div>

          <div className="bg-white/10 rounded-2xl p-4 border border-white/20 mb-5">
            <RouteVisualizer
              pickup={form.pickupLocation}
              destination={form.dropLocation}
              dark
            />
          </div>

          <div className="mb-5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-white/70 mb-2">
              Seat Allocation ({bookedSeats} Booked / {openSeats} Open)
            </p>
            <div className="grid grid-cols-4 gap-2">
              {Array.from({ length: Math.min(seatsNum, 8) }).map((_, idx) => {
                const isTaken = idx < bookedSeats;
                return (
                  <div
                    key={idx}
                    className={`p-2 rounded-xl border-2 border-[#1A1A1A] text-center font-extrabold text-xs ${
                      isTaken ? 'bg-[#7C5CFC] text-white' : 'bg-[#D6F56B] text-[#1A1A1A]'
                    }`}
                  >
                    {idx === 0 ? 'You' : isTaken ? 'Filled' : `Seat ${idx + 1}`}
                  </div>
                );
              })}
            </div>
          </div>

          <div
            className="rounded-2xl border-2 border-[#1A1A1A] p-4 text-[#1A1A1A] flex items-center justify-between"
            style={{ backgroundColor: COLORS.warmYellow }}
          >
            <div>
              <p className="text-xs font-extrabold uppercase">Current Estimate / Person</p>
              <p className="text-xs font-semibold text-[#1A1A1A]/75 mt-0.5">
                ₹{fareNum} across {bookedSeats} booked rider{bookedSeats > 1 ? 's' : ''}
              </p>
            </div>
            <div className="text-2xl font-extrabold">₹{estPerPerson}</div>
          </div>
        </div>
      </aside>
    </div>
  );
}
