import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Eye,
  Loader2,
  MapPin,
  XCircle,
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

export default function MyRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [withdrawingId, setWithdrawingId] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/requests/my')
      .then((res) => {
        if (active) setRequests(res.data.requests || []);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Failed to load your requests.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleWithdraw = async (requestId) => {
    setWithdrawingId(requestId);
    setError('');
    setFeedback('');
    try {
      const res = await api.patch(`/requests/${requestId}/cancel`);
      setRequests((prev) =>
        prev.map((r) => (r._id === requestId ? { ...r, status: res.data.request.status } : r))
      );
      setFeedback('Request withdrawn.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to withdraw request.');
    } finally {
      setWithdrawingId('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Requests</h1>
          <p className="text-sm text-slate-600">Track your outgoing ride join requests.</p>
        </div>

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

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
            <span>Loading your requests...</span>
          </div>
        ) : requests.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
            <p className="text-slate-700 font-medium">You have not submitted any join requests.</p>
            <Link
              to="/dashboard"
              className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
            >
              Browse Available Rides
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {requests.map((reqItem) => {
              const ride = reqItem.rideId;
              const isPending = reqItem.status === 'PENDING';

              return (
                <div
                  key={reqItem._id}
                  className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 text-sm">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900">
                        {ride
                          ? `${ride.pickupLocation} → ${ride.dropLocation}`
                          : 'Ride unavailable'}
                      </span>
                      <StatusBadge
                        status={reqItem.status}
                        label={REQUEST_LABELS[reqItem.status]}
                      />
                    </div>

                    <div className="flex items-center gap-2 text-slate-600">
                      <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span>
                        Your stops: {reqItem.pickupLocation} → {reqItem.dropLocation}
                      </span>
                    </div>

                    {ride && (
                      <div className="flex items-center gap-2 text-slate-500 text-xs">
                        <Calendar className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Departure: {new Date(ride.departureAt).toLocaleString()} ·{' '}
                          {ride.availableSeats} seat(s) left
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {ride && (
                      <Link
                        to={`/rides/${ride._id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Ride</span>
                      </Link>
                    )}

                    {isPending && (
                      <button
                        type="button"
                        disabled={withdrawingId === reqItem._id}
                        onClick={() => handleWithdraw(reqItem._id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>
                          {withdrawingId === reqItem._id ? 'Withdrawing...' : 'Withdraw'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
