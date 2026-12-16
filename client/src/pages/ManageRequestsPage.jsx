import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  User,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import StatusBadge from '../components/StatusBadge';
import api from '../services/api';

const REQUEST_LABELS = {
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
  CANCELLED: 'Withdrawn',
};

export default function ManageRequestsPage() {
  const { id } = useParams();
  const [ride, setRide] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [processingId, setProcessingId] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([api.get(`/rides/${id}`), api.get(`/rides/${id}/requests`)])
      .then(([rideRes, reqRes]) => {
        if (!active) return;
        setRide(rideRes.data.ride);
        setRequests(reqRes.data.requests || []);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load ride requests.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleAction = async (requestId, action) => {
    setProcessingId(requestId);
    setError('');
    setFeedback('');
    try {
      const res = await api.patch(`/requests/${requestId}/${action}`);
      setRequests((prev) =>
        prev.map((r) => (r._id === requestId ? res.data.request : r))
      );
      if (res.data.ride) {
        setRide((prev) => ({ ...prev, ...res.data.ride }));
      }
      setFeedback(
        action === 'accept' ? 'Request accepted and seat reserved.' : 'Request rejected.'
      );
    } catch (err) {
      setError(err.response?.data?.message || `Unable to ${action} request.`);
    } finally {
      setProcessingId('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-5">
        <Link
          to={`/rides/${id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Ride Details</span>
        </Link>

        {loading && (
          <div className="py-12 flex items-center justify-center gap-2 text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
            <span>Loading incoming requests...</span>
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

        {feedback && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {!loading && ride && (
          <>
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  Incoming Requests: {ride.pickupLocation} → {ride.dropLocation}
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Seats: <strong>{ride.seatsBooked}</strong>/{ride.totalSeats} booked (
                  <strong>{ride.availableSeats}</strong> left) · Est. ₹{ride.farePerPerson}/person
                </p>
              </div>
              <StatusBadge status={ride.status} />
            </div>

            {requests.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
                No students have requested to join this ride yet.
              </div>
            ) : (
              <div className="space-y-3">
                {requests.map((reqItem) => {
                  const isPending = reqItem.status === 'PENDING';
                  const noSeats = ride.availableSeats <= 0;

                  return (
                    <div
                      key={reqItem._id}
                      className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 text-sm">
                        <div className="flex items-center gap-2 flex-wrap">
                          <User className="w-4 h-4 text-slate-400" />
                          <span className="font-semibold text-slate-900">
                            {reqItem.studentId?.name}
                          </span>
                          <span className="text-slate-500">({reqItem.studentId?.studentId})</span>
                          <StatusBadge
                            status={reqItem.status}
                            label={REQUEST_LABELS[reqItem.status]}
                          />
                        </div>

                        <div className="flex items-center gap-2 text-slate-700">
                          <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
                          <span>
                            {reqItem.pickupLocation} → {reqItem.dropLocation}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-slate-500 text-xs">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Preferred boarding:{' '}
                            {new Date(reqItem.preferredBoardingAt).toLocaleString()}
                          </span>
                        </div>

                        {reqItem.message && (
                          <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-1.5 border border-slate-100">
                            “{reqItem.message}”
                          </p>
                        )}
                      </div>

                      {isPending && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={processingId === reqItem._id || noSeats}
                            onClick={() => handleAction(reqItem._id, 'accept')}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{noSeats ? 'Ride Full' : 'Accept'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={processingId === reqItem._id}
                            onClick={() => handleAction(reqItem._id, 'reject')}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
