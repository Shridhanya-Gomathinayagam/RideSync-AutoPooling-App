import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Eye,
  Loader2,
  MapPin,
  Search,
  XCircle,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import StatusBadge from '../components/StatusBadge';
import JourneyControls from '../components/JourneyControls';
import { COLORS, EmptyStateGraphic } from '../components/BrandGraphics';
import api from '../services/api';

const REQUEST_LABELS = {
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
  CANCELLED: 'Withdrawn',
};

export default function MyRequestsPage() {
  const navigate = useNavigate();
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
    <div className="min-h-screen bg-[#F6F6F8]">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1A1A1A]">My Requests</h1>
            <p className="text-sm text-[#1A1A1A]/70 mt-1">
              Track approval status for auto pools you&apos;ve requested to join.
            </p>
          </div>
          <Link
            to="/dashboard"
            style={{ backgroundColor: COLORS.vibrantPurple }}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-extrabold text-xs text-white border-2 border-[#1A1A1A] shadow-[3px_3px_0px_#1A1A1A] self-start"
          >
            <Search className="w-4 h-4" />
            <span>Explore More Rides</span>
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-2xl bg-[#F4C3D4] border-2 border-[#1A1A1A] px-4 py-3 text-sm font-bold text-[#1A1A1A]"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {feedback && (
          <div
            style={{ backgroundColor: COLORS.neonLime }}
            className="flex items-center gap-2.5 rounded-2xl border-2 border-[#1A1A1A] px-4 py-3 text-sm font-bold text-[#1A1A1A]"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-[#1A1A1A]/70 font-bold">
            <Loader2 className="w-5 h-5 animate-spin text-[#7C5CFC]" />
            <span>Loading your requests...</span>
          </div>
        ) : requests.length === 0 ? (
          <EmptyStateGraphic
            title="You have not submitted any join requests."
            subtitle="Browse open student auto rides and send a request to split your next commute."
            actionLabel="Browse Available Rides"
            onAction={() => navigate('/dashboard')}
          />
        ) : (
          <div className="space-y-4">
            {requests.map((reqItem) => {
              const ride = reqItem.rideId;
              const isPending = reqItem.status === 'PENDING';
              const step3Bg =
                reqItem.status === 'ACCEPTED'
                  ? 'bg-[#D6F56B]'
                  : isPending
                  ? 'bg-[#F6F6F8]'
                  : 'bg-[#F4C3D4]';

              return (
                <div
                  key={reqItem._id}
                  className="bg-white rounded-3xl border-2 border-[#1A1A1A] p-6 shadow-[4px_4px_0px_#1A1A1A]"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="space-y-2.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        {ride && (
                          <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-[#1A1A1A] text-white font-mono">
                            #{ride._id?.slice(-6).toUpperCase()}
                          </span>
                        )}
                        <StatusBadge
                          status={reqItem.status}
                          label={REQUEST_LABELS[reqItem.status]}
                        />
                      </div>

                      <h2 className="text-lg font-extrabold text-[#1A1A1A]">
                        {ride
                          ? `${ride.pickupLocation} → ${ride.dropLocation}`
                          : 'Ride unavailable'}
                      </h2>

                      <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-[#1A1A1A]/80">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#7C5CFC]" />
                          Your stops: {reqItem.pickupLocation} → {reqItem.dropLocation}
                        </span>
                        {ride && (
                          <span className="inline-flex items-center gap-1.5 text-[#1A1A1A]/65">
                            <Calendar className="w-3.5 h-3.5" />
                            {new Date(ride.departureAt).toLocaleString()} · {ride.availableSeats}{' '}
                            seat(s) left
                          </span>
                        )}
                      </div>

                      <div className="pt-2 flex items-center gap-2 max-w-md">
                        <div className="flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-[#7C5CFC] text-white text-[10px] font-extrabold flex items-center justify-center border border-[#1A1A1A]">
                            1
                          </span>
                          <span className="text-[11px] font-extrabold">Sent</span>
                        </div>
                        <div className="flex-1 h-1 rounded-full bg-[#7C5CFC]" />
                        <div className="flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-[#FFE866] text-[#1A1A1A] text-[10px] font-extrabold flex items-center justify-center border border-[#1A1A1A]">
                            2
                          </span>
                          <span className="text-[11px] font-extrabold">Review</span>
                        </div>
                        <div
                          className={`flex-1 h-1 rounded-full ${
                            isPending ? 'bg-[#C5C2B8]' : 'bg-[#1A1A1A]'
                          }`}
                        />
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`w-5 h-5 rounded-full text-[10px] font-extrabold flex items-center justify-center border border-[#1A1A1A] ${step3Bg}`}
                          >
                            3
                          </span>
                          <span className="text-[11px] font-extrabold">
                            {isPending ? 'Decision' : 'Updated'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      {reqItem.status === 'ACCEPTED' && (
                        <JourneyControls
                          request={reqItem}
                          rideStatus={ride?.status}
                          onError={setError}
                          onSuccess={setFeedback}
                          onUpdated={(updatedReq, updatedRide) => {
                            setRequests((prev) =>
                              prev.map((r) =>
                                r._id === updatedReq._id
                                  ? {
                                      ...r,
                                      journeyStatus: updatedReq.journeyStatus,
                                      startedAt: updatedReq.startedAt,
                                      completedAt: updatedReq.completedAt,
                                      ...(updatedRide && r.rideId
                                        ? { rideId: { ...r.rideId, ...updatedRide } }
                                        : {}),
                                    }
                                  : r
                              )
                            );
                          }}
                        />
                      )}

                      {ride && (
                        <Link
                          to={`/rides/${ride._id}`}
                          style={{ backgroundColor: COLORS.vibrantPurple }}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-extrabold text-xs text-white border-2 border-[#1A1A1A] shadow-[2px_2px_0px_#1A1A1A]"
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
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-extrabold text-xs text-[#1A1A1A] bg-[#F4C3D4] border-2 border-[#1A1A1A] disabled:opacity-50 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>
                            {withdrawingId === reqItem._id ? 'Withdrawing...' : 'Withdraw'}
                          </span>
                        </button>
                      )}
                    </div>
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
