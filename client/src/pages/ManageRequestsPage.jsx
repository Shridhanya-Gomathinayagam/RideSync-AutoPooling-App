import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import StatusBadge from '../components/StatusBadge';
import { JOURNEY_LABELS } from '../components/JourneyControls';
import { COLORS, EmptyStateGraphic, RouteVisualizer } from '../components/BrandGraphics';
import api from '../services/api';

const REQUEST_LABELS = {
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
  CANCELLED: 'Withdrawn',
};

export default function ManageRequestsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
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
    <div className="min-h-screen bg-[#F6F6F8]">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
        <Link
          to={`/rides/${id}`}
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#7C5CFC] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Ride Details</span>
        </Link>

        {loading && (
          <div className="py-12 flex items-center justify-center gap-2 text-[#1A1A1A]/70 font-bold">
            <Loader2 className="w-5 h-5 animate-spin text-[#7C5CFC]" />
            <span>Loading incoming requests...</span>
          </div>
        )}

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

        {!loading && ride && (
          <>
            <div
              className="rounded-3xl border-2 border-[#1A1A1A] p-6 text-white shadow-[5px_5px_0px_#1A1A1A]"
              style={{ backgroundColor: COLORS.deepIndigo }}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex-1 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-0.5 rounded-lg text-xs font-extrabold bg-[#D6F56B] text-[#1A1A1A] font-mono">
                      #{ride._id?.slice(-6).toUpperCase()}
                    </span>
                    <StatusBadge status={ride.status} />
                  </div>
                  <h1 className="text-xl sm:text-2xl font-extrabold">
                    Incoming Requests: {ride.pickupLocation} → {ride.dropLocation}
                  </h1>
                  <RouteVisualizer
                    pickup={ride.pickupLocation}
                    destination={ride.dropLocation}
                    dark
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 shrink-0">
                  <div className="bg-white/10 border border-white/20 rounded-2xl p-3.5 text-center">
                    <p className="text-[10px] font-bold uppercase text-white/70">Seats</p>
                    <p className="text-base font-extrabold mt-0.5">
                      {ride.seatsBooked}/{ride.totalSeats} ({ride.availableSeats} left)
                    </p>
                  </div>
                  <div
                    style={{ backgroundColor: COLORS.warmYellow }}
                    className="text-[#1A1A1A] border-2 border-[#1A1A1A] rounded-2xl p-3.5 text-center"
                  >
                    <p className="text-[10px] font-extrabold uppercase">Est. Share</p>
                    <p className="text-base font-extrabold mt-0.5">₹{ride.farePerPerson}/person</p>
                  </div>
                </div>
              </div>
            </div>

            {requests.length === 0 ? (
              <EmptyStateGraphic
                title="No incoming requests yet"
                subtitle="When students ask to join your auto pool, their pickup stop and profile will appear here."
                actionLabel="Back to Ride Details"
                onAction={() => navigate(`/rides/${id}`)}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {requests.map((reqItem) => {
                  const isPending = reqItem.status === 'PENDING';
                  const noSeats = ride.availableSeats <= 0;
                  const initials = reqItem.studentId?.name
                    ? reqItem.studentId.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()
                    : 'ST';

                  return (
                    <div
                      key={reqItem._id}
                      className="bg-white rounded-3xl border-2 border-[#1A1A1A] p-6 shadow-[4px_4px_0px_#1A1A1A] flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div
                              style={{ backgroundColor: COLORS.skyBlue }}
                              className="w-11 h-11 rounded-2xl border-2 border-[#1A1A1A] font-extrabold text-sm flex items-center justify-center shrink-0"
                            >
                              {initials}
                            </div>
                            <div>
                              <h2 className="text-base font-extrabold text-[#1A1A1A]">
                                {reqItem.studentId?.name}
                              </h2>
                              <p className="text-xs font-bold text-[#1A1A1A]/65">
                                ID: {reqItem.studentId?.studentId}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge
                              status={reqItem.status}
                              label={REQUEST_LABELS[reqItem.status]}
                            />
                            {reqItem.status === 'ACCEPTED' && (
                              <StatusBadge
                                status={
                                  (reqItem.journeyStatus || 'NOT_STARTED') === 'COMPLETED'
                                    ? 'JOURNEY_COMPLETED'
                                    : reqItem.journeyStatus || 'NOT_STARTED'
                                }
                                label={JOURNEY_LABELS[reqItem.journeyStatus || 'NOT_STARTED']}
                              />
                            )}
                          </div>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-[#F6F6F8] border border-[#C5C2B8] space-y-2">
                          <RouteVisualizer
                            pickup={reqItem.pickupLocation}
                            destination={reqItem.dropLocation}
                            compact
                          />
                          <div className="flex items-center gap-1.5 text-xs font-bold text-[#7C5CFC]">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              Preferred boarding:{' '}
                              {new Date(reqItem.preferredBoardingAt).toLocaleString()}
                            </span>
                          </div>
                        </div>

                        {reqItem.message && (
                          <div className="p-3 rounded-xl bg-[#F4C3D4]/25 border border-[#1A1A1A]/20 text-xs font-medium text-[#1A1A1A]/85">
                            “{reqItem.message}”
                          </div>
                        )}
                      </div>

                      {isPending && (
                        <div className="grid grid-cols-2 gap-3 pt-1">
                          <button
                            type="button"
                            disabled={processingId === reqItem._id}
                            onClick={() => handleAction(reqItem._id, 'reject')}
                            className="py-3 rounded-xl font-extrabold text-xs text-[#1A1A1A] bg-[#F4C3D4] border-2 border-[#1A1A1A] flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                            <span>Reject</span>
                          </button>
                          <button
                            type="button"
                            disabled={processingId === reqItem._id || noSeats}
                            onClick={() => handleAction(reqItem._id, 'accept')}
                            style={{ backgroundColor: COLORS.neonLime }}
                            className="py-3 rounded-xl font-extrabold text-xs text-[#1A1A1A] border-2 border-[#1A1A1A] shadow-[2px_2px_0px_#1A1A1A] flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                            <span>{noSeats ? 'Ride Full' : 'Accept'}</span>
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
