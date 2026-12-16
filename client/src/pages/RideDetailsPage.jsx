import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Edit,
  IndianRupee,
  Loader2,
  MapPin,
  Phone,
  Send,
  User,
  Users,
  XCircle,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const toLocalDatetimeValue = (isoDate) => {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

export default function RideDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [ride, setRide] = useState(null);
  const [myRequest, setMyRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const [joinForm, setJoinForm] = useState({
    pickupLocation: '',
    dropLocation: '',
    preferredBoardingAt: '',
    message: '',
  });
  const [joinSubmitting, setJoinSubmitting] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/rides/${id}`)
      .then((res) => {
        if (!active) return;
        const loadedRide = res.data.ride;
        setRide(loadedRide);
        setMyRequest(res.data.myRequest || null);
        setJoinForm((prev) => ({
          ...prev,
          pickupLocation: prev.pickupLocation || loadedRide.pickupLocation,
          dropLocation: prev.dropLocation || loadedRide.dropLocation,
          preferredBoardingAt:
            prev.preferredBoardingAt || toLocalDatetimeValue(loadedRide.departureAt),
        }));
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load ride details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleCancel = async () => {
    setCancelling(true);
    setError('');
    try {
      const res = await api.patch(`/rides/${id}/cancel`);
      setRide((prev) => ({ ...prev, ...res.data.ride }));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel ride.');
    } finally {
      setCancelling(false);
    }
  };

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!joinForm.pickupLocation.trim() || !joinForm.dropLocation.trim() || !joinForm.preferredBoardingAt) {
      setError('Pickup location, drop-off location, and preferred boarding time are required.');
      return;
    }

    setJoinSubmitting(true);
    try {
      const res = await api.post(`/rides/${id}/requests`, {
        pickupLocation: joinForm.pickupLocation.trim(),
        dropLocation: joinForm.dropLocation.trim(),
        preferredBoardingAt: new Date(joinForm.preferredBoardingAt).toISOString(),
        message: joinForm.message.trim(),
      });
      setMyRequest(res.data.request);
      setSuccess('Join request submitted! Waiting for the ride creator to review.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to submit join request.');
    } finally {
      setJoinSubmitting(false);
    }
  };

  const handleWithdraw = async () => {
    if (!myRequest) return;
    setWithdrawing(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.patch(`/requests/${myRequest._id}/cancel`);
      setMyRequest(res.data.request);
      setSuccess('Pending request withdrawn.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to withdraw request.');
    } finally {
      setWithdrawing(false);
    }
  };

  const isCreator = ride && ride.createdBy?._id === user?._id;
  const canModify = isCreator && !['CANCELLED', 'COMPLETED'].includes(ride.status);
  const canRequestJoin =
    ride &&
    !isCreator &&
    ride.status === 'OPEN' &&
    ride.availableSeats > 0 &&
    (!myRequest || !['PENDING', 'ACCEPTED'].includes(myRequest.status));

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-5">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        {loading && (
          <div className="py-12 flex items-center justify-center gap-2 text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
            <span>Loading ride details...</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {!loading && ride && (
          <>
            <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-mono text-slate-400">Ride ID: {ride._id}</span>
                  <h1 className="mt-1 text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                    <MapPin className="w-5 h-5 text-indigo-600 shrink-0" />
                    <span>{ride.pickupLocation}</span>
                    <span className="text-slate-400">→</span>
                    <span>{ride.dropLocation}</span>
                  </h1>
                </div>
                <StatusBadge status={ride.status} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-indigo-600 shrink-0" />
                  <div>
                    <div className="text-xs text-slate-500">Departure</div>
                    <div className="font-semibold text-slate-900">
                      {new Date(ride.departureAt).toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-center gap-3">
                  <Phone className="w-5 h-5 text-indigo-600 shrink-0" />
                  <div>
                    <div className="text-xs text-slate-500">Auto & Driver Contact</div>
                    <div className="font-semibold text-slate-900">
                      {ride.autoName} · {ride.autoPhone}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-center gap-3">
                  <Users className="w-5 h-5 text-indigo-600 shrink-0" />
                  <div>
                    <div className="text-xs text-slate-500">Seats</div>
                    <div className="font-semibold text-slate-900">
                      {ride.seatsBooked} booked / {ride.totalSeats} total ({ride.availableSeats}{' '}
                      available)
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-center gap-3">
                  <IndianRupee className="w-5 h-5 text-indigo-600 shrink-0" />
                  <div>
                    <div className="text-xs text-slate-500">Estimated Fare</div>
                    <div className="font-semibold text-slate-900">
                      ₹{ride.farePerPerson}/person (₹{ride.totalFare} total)
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 flex items-center gap-3 text-sm">
                <User className="w-5 h-5 text-slate-400 shrink-0" />
                <div>
                  <div className="text-xs text-slate-500">Ride Creator</div>
                  <div className="font-semibold text-slate-900">
                    {ride.createdBy?.name} ({ride.createdBy?.studentId})
                  </div>
                </div>
              </div>

              {ride.acceptedPassengers?.length > 0 && (
                <div className="space-y-2">
                  <h2 className="text-sm font-semibold text-slate-800">
                    Accepted Passengers ({ride.acceptedPassengers.length})
                  </h2>
                  <div className="space-y-2">
                    {ride.acceptedPassengers.map((p) => (
                      <div
                        key={p._id}
                        className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-2.5 text-sm flex flex-wrap justify-between gap-2"
                      >
                        <span className="font-medium text-slate-900">
                          {p.student?.name} ({p.student?.studentId})
                        </span>
                        <span className="text-slate-600 text-xs">
                          {p.pickupLocation} → {p.dropLocation}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {ride.notes && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm">
                  <div className="text-xs font-medium text-slate-500 mb-1">Notes</div>
                  <p className="text-slate-700">{ride.notes}</p>
                </div>
              )}

              {isCreator && (
                <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-3">
                  <Link
                    to={`/rides/${ride._id}/requests`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
                  >
                    <Users className="w-4 h-4" />
                    <span>Manage Requests</span>
                  </Link>
                  {canModify && (
                    <>
                      <Link
                        to={`/rides/${ride._id}/edit`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                      >
                        <Edit className="w-4 h-4" />
                        <span>Edit Ride</span>
                      </Link>
                      <button
                        type="button"
                        disabled={cancelling}
                        onClick={handleCancel}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>{cancelling ? 'Cancelling...' : 'Cancel Ride'}</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {!isCreator && myRequest?.status === 'PENDING' && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="text-sm text-amber-900">
                  <div className="font-semibold">Join Request Pending</div>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Your stops: {myRequest.pickupLocation} → {myRequest.dropLocation}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={withdrawing}
                  onClick={handleWithdraw}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50 transition"
                >
                  <XCircle className="w-4 h-4" />
                  <span>{withdrawing ? 'Withdrawing...' : 'Withdraw Request'}</span>
                </button>
              </div>
            )}

            {!isCreator && myRequest?.status === 'ACCEPTED' && (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 text-sm text-emerald-900">
                <div className="font-semibold">You are confirmed on this ride!</div>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Your stops: {myRequest.pickupLocation} → {myRequest.dropLocation}
                </p>
              </div>
            )}

            {canRequestJoin && (
              <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900">Request to Join This Ride</h2>
                <p className="text-xs text-slate-500 mt-0.5 mb-4">
                  Specify your pickup/drop-off points so the creator can confirm route compatibility.
                </p>
                <form onSubmit={handleJoinSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="joinPickup"
                        className="block text-sm font-medium text-slate-700 mb-1"
                      >
                        Your Pickup Location
                      </label>
                      <input
                        id="joinPickup"
                        type="text"
                        value={joinForm.pickupLocation}
                        onChange={(e) =>
                          setJoinForm((p) => ({ ...p, pickupLocation: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="joinDrop"
                        className="block text-sm font-medium text-slate-700 mb-1"
                      >
                        Your Drop-off Location
                      </label>
                      <input
                        id="joinDrop"
                        type="text"
                        value={joinForm.dropLocation}
                        onChange={(e) =>
                          setJoinForm((p) => ({ ...p, dropLocation: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="preferredBoardingAt"
                        className="block text-sm font-medium text-slate-700 mb-1"
                      >
                        Preferred Boarding Time
                      </label>
                      <input
                        id="preferredBoardingAt"
                        type="datetime-local"
                        value={joinForm.preferredBoardingAt}
                        onChange={(e) =>
                          setJoinForm((p) => ({ ...p, preferredBoardingAt: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="joinMessage"
                        className="block text-sm font-medium text-slate-700 mb-1"
                      >
                        Message (Optional)
                      </label>
                      <input
                        id="joinMessage"
                        type="text"
                        maxLength={300}
                        value={joinForm.message}
                        onChange={(e) => setJoinForm((p) => ({ ...p, message: e.target.value }))}
                        placeholder="Waiting near hostel gate"
                        className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={joinSubmitting}
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition"
                  >
                    <Send className="w-4 h-4" />
                    <span>{joinSubmitting ? 'Submitting...' : 'Submit Join Request'}</span>
                  </button>
                </form>
              </div>
            )}

            {!isCreator &&
              !['PENDING', 'ACCEPTED'].includes(myRequest?.status) &&
              (ride.status !== 'OPEN' || ride.availableSeats <= 0) && (
                <div className="rounded-2xl bg-slate-100 border border-slate-200 p-4 text-sm text-slate-600">
                  This ride is currently <strong>{ride.status}</strong> and is not accepting new
                  join requests.
                </div>
              )}
          </>
        )}
      </main>
    </div>
  );
}
