import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Loader2,
  Send,
  Trash2,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import StatusBadge from '../components/StatusBadge';
import JourneyControls, { JOURNEY_LABELS } from '../components/JourneyControls';
import { COLORS, RouteVisualizer } from '../components/BrandGraphics';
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

    if (
      !joinForm.pickupLocation.trim() ||
      !joinForm.dropLocation.trim() ||
      !joinForm.preferredBoardingAt
    ) {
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
    <div className="min-h-screen bg-[#F6F6F8]">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#7C5CFC] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          {ride && (
            <code className="px-2.5 py-1 rounded-lg bg-white border border-[#1A1A1A] text-xs font-extrabold break-all max-w-full">
              Ride ID: {ride._id}
            </code>
          )}
        </div>

        {loading && (
          <div className="py-12 flex items-center justify-center gap-2 text-[#1A1A1A]/70 font-bold">
            <Loader2 className="w-5 h-5 animate-spin text-[#7C5CFC]" />
            <span>Loading ride details...</span>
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

        {success && (
          <div
            style={{ backgroundColor: COLORS.neonLime }}
            className="flex items-center gap-2.5 rounded-2xl border-2 border-[#1A1A1A] px-4 py-3 text-sm font-bold text-[#1A1A1A]"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {!loading && ride && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white rounded-3xl border-2 border-[#1A1A1A] p-4 sm:p-6 shadow-[4px_4px_0px_#1A1A1A] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="px-3 py-1 rounded-xl text-xs font-extrabold bg-[#1A1A1A] text-white font-mono">
                      #{ride._id?.slice(-6).toUpperCase()}
                    </span>
                    <StatusBadge status={ride.status} />
                  </div>
                  <div
                    style={{ backgroundColor: COLORS.warmYellow }}
                    className="px-4 py-1.5 rounded-xl border-2 border-[#1A1A1A] font-extrabold text-sm text-[#1A1A1A]"
                  >
                    ₹{ride.farePerPerson}/person · ₹{ride.totalFare} total
                  </div>
                </div>

                <div
                  className="rounded-2xl border-2 border-[#1A1A1A] p-3.5 text-white"
                  style={{ backgroundColor: COLORS.deepIndigo }}
                >
                  <RouteVisualizer
                    pickup={ride.pickupLocation}
                    destination={ride.dropLocation}
                    dark
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-2xl bg-[#F6F6F8] border border-[#C5C2B8]">
                    <p className="text-[11px] font-extrabold uppercase text-[#1A1A1A]/60">
                      Departure Date & Time
                    </p>
                    <p className="text-sm font-extrabold text-[#1A1A1A] mt-1">
                      {new Date(ride.departureAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#F6F6F8] border border-[#C5C2B8]">
                    <p className="text-[11px] font-extrabold uppercase text-[#1A1A1A]/60">
                      Auto & Driver Contact
                    </p>
                    <p className="text-sm font-extrabold text-[#1A1A1A] mt-1">
                      {ride.autoName} · {ride.autoPhone}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#F6F6F8] border border-[#C5C2B8]">
                    <p className="text-[11px] font-extrabold uppercase text-[#1A1A1A]/60">
                      Ride Creator (Host)
                    </p>
                    <p className="text-sm font-extrabold text-[#1A1A1A] mt-1">
                      {ride.createdBy?.name} ({ride.createdBy?.studentId})
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#F6F6F8] border border-[#C5C2B8]">
                    <p className="text-[11px] font-extrabold uppercase text-[#1A1A1A]/60">
                      Seat Breakdown
                    </p>
                    <p className="text-sm font-extrabold text-[#7C5CFC] mt-1">
                      {ride.seatsBooked} booked / {ride.totalSeats} total ({ride.availableSeats}{' '}
                      available)
                    </p>
                  </div>
                </div>

                {ride.notes && (
                  <div className="p-4 rounded-2xl bg-[#A5D8FF]/35 border-2 border-[#1A1A1A]">
                    <p className="text-xs font-extrabold uppercase text-[#1A1A1A] mb-1">Notes</p>
                    <p className="text-sm text-[#1A1A1A]/85">{ride.notes}</p>
                  </div>
                )}
              </div>

              {ride.acceptedPassengers?.length > 0 && (
                <div className="bg-white rounded-3xl border-2 border-[#1A1A1A] p-6 shadow-[4px_4px_0px_#1A1A1A] space-y-3">
                  <h2 className="text-lg font-extrabold text-[#1A1A1A] flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#7C5CFC]" />
                    <span>Accepted Passengers ({ride.acceptedPassengers.length})</span>
                  </h2>
                  <div className="space-y-2.5">
                    {ride.acceptedPassengers.map((p) => {
                      const pJourney = p.journeyStatus || 'NOT_STARTED';
                      const badgeStatus =
                        pJourney === 'COMPLETED' ? 'JOURNEY_COMPLETED' : pJourney;
                      return (
                        <div
                          key={p._id}
                          className="p-3.5 rounded-2xl bg-[#F6F6F8] border-2 border-[#1A1A1A] flex flex-wrap items-center justify-between gap-2 text-sm"
                        >
                          <div>
                            <span className="font-extrabold text-[#1A1A1A]">
                              {p.student?.name} ({p.student?.studentId})
                            </span>
                            <p className="text-xs font-bold text-[#7C5CFC]">
                              {p.pickupLocation} → {p.dropLocation}
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <StatusBadge
                              status={badgeStatus}
                              label={JOURNEY_LABELS[pJourney]}
                            />
                            {pJourney === 'COMPLETED' && p.completedAt && (
                              <span className="text-[10px] font-bold text-[#1A1A1A]/60">
                                {new Date(p.completedAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-4">
              {isCreator && (
                <div className="bg-white rounded-3xl border-2 border-[#1A1A1A] p-5 shadow-[4px_4px_0px_#1A1A1A] space-y-3">
                  <span
                    style={{ backgroundColor: COLORS.skyBlue }}
                    className="inline-block px-3 py-1 rounded-full text-xs font-extrabold border border-[#1A1A1A]"
                  >
                    Host Control Center
                  </span>
                  <h2 className="text-xl font-extrabold text-[#1A1A1A]">Manage Your Auto Pool</h2>

                  <div className="p-4 rounded-2xl bg-[#F6F6F8] border-2 border-[#1A1A1A] space-y-2.5">
                    <p className="text-xs font-extrabold uppercase text-[#1A1A1A]/70">
                      Your Host Journey
                    </p>
                    <JourneyControls
                      request={{
                        _id: ride._id,
                        status: 'ACCEPTED',
                        journeyStatus: ride.creatorJourneyStatus || 'NOT_STARTED',
                        completedAt: ride.creatorCompletedAt || null,
                      }}
                      rideStatus={ride.status}
                      startEndpoint={`/rides/${ride._id}/start-journey`}
                      completeEndpoint={`/rides/${ride._id}/complete-journey`}
                      onError={setError}
                      onSuccess={setSuccess}
                      onUpdated={(_updatedReq, updatedRide) => {
                        if (updatedRide) {
                          setRide((prev) => ({ ...prev, ...updatedRide }));
                        }
                      }}
                    />
                  </div>

                  <div className="space-y-3 pt-1">
                    <Link
                      to={`/rides/${ride._id}/requests`}
                      style={{ backgroundColor: COLORS.neonLime }}
                      className="w-full py-3.5 px-4 rounded-xl font-extrabold text-sm text-[#1A1A1A] border-2 border-[#1A1A1A] shadow-[3px_3px_0px_#1A1A1A] flex items-center justify-center gap-2"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>Manage Requests</span>
                    </Link>

                    {canModify && (
                      <>
                        <Link
                          to={`/rides/${ride._id}/edit`}
                          style={{ backgroundColor: COLORS.vibrantPurple }}
                          className="w-full py-3 px-4 rounded-xl font-extrabold text-sm text-white border-2 border-[#1A1A1A] flex items-center justify-center gap-2"
                        >
                          <Edit3 className="w-4 h-4" />
                          <span>Edit Ride</span>
                        </Link>
                        <button
                          type="button"
                          disabled={cancelling}
                          onClick={handleCancel}
                          className="w-full py-3 px-4 rounded-xl font-extrabold text-sm text-[#1A1A1A] bg-[#F4C3D4] border-2 border-[#1A1A1A] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>{cancelling ? 'Cancelling...' : 'Cancel Ride'}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {!isCreator && myRequest?.status === 'PENDING' && (
                <div className="bg-white rounded-3xl border-2 border-[#1A1A1A] p-6 shadow-[5px_5px_0px_#1A1A1A] space-y-4">
                  <span
                    style={{ backgroundColor: COLORS.warmYellow }}
                    className="inline-block px-3 py-1 rounded-full text-xs font-extrabold border border-[#1A1A1A]"
                  >
                    Join Request Pending
                  </span>
                  <h2 className="text-xl font-extrabold text-[#1A1A1A]">
                    Waiting for {ride.createdBy?.name}
                  </h2>
                  <p className="text-xs font-semibold text-[#1A1A1A]/75">
                    Your stops: {myRequest.pickupLocation} → {myRequest.dropLocation}
                  </p>
                  <button
                    type="button"
                    disabled={withdrawing}
                    onClick={handleWithdraw}
                    className="w-full py-3 rounded-xl font-extrabold text-xs text-[#1A1A1A] bg-[#F4C3D4] border-2 border-[#1A1A1A] flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>{withdrawing ? 'Withdrawing...' : 'Withdraw Request'}</span>
                  </button>
                </div>
              )}

              {!isCreator && myRequest?.status === 'ACCEPTED' && (
                <div
                  style={{ backgroundColor: COLORS.pureWhite }}
                  className="rounded-3xl border-2 border-[#1A1A1A] p-6 shadow-[5px_5px_0px_#1A1A1A] space-y-4"
                >
                  <div>
                    <span
                      style={{ backgroundColor: COLORS.neonLime }}
                      className="inline-block px-3 py-1 rounded-full text-xs font-extrabold border border-[#1A1A1A] mb-2"
                    >
                      Confirmed Passenger
                    </span>
                    <div className="font-extrabold text-lg text-[#1A1A1A]">
                      You are confirmed on this ride!
                    </div>
                    <p className="text-xs font-semibold text-[#1A1A1A]/75 mt-1">
                      Your stops: {myRequest.pickupLocation} → {myRequest.dropLocation}
                    </p>
                  </div>

                  <JourneyControls
                    request={myRequest}
                    rideStatus={ride.status}
                    onError={setError}
                    onSuccess={setSuccess}
                    onUpdated={(updatedReq, updatedRide) => {
                      setMyRequest(updatedReq);
                      setRide((prev) => {
                        const base = updatedRide ? { ...prev, ...updatedRide } : { ...prev };
                        if (base.acceptedPassengers) {
                          base.acceptedPassengers = base.acceptedPassengers.map((p) =>
                            p._id === updatedReq._id
                              ? {
                                  ...p,
                                  journeyStatus: updatedReq.journeyStatus,
                                  startedAt: updatedReq.startedAt,
                                  completedAt: updatedReq.completedAt,
                                }
                              : p
                          );
                        }
                        return base;
                      });
                    }}
                  />
                </div>
              )}

              {canRequestJoin && (
                <div className="bg-white rounded-3xl border-2 border-[#1A1A1A] p-6 shadow-[5px_5px_0px_#1A1A1A]">
                  <span
                    style={{ backgroundColor: COLORS.neonLime }}
                    className="inline-block px-3 py-1 rounded-full text-xs font-extrabold border border-[#1A1A1A] mb-3"
                  >
                    {ride.availableSeats} Seat{ride.availableSeats > 1 ? 's' : ''} Left · ₹
                    {ride.farePerPerson}/person
                  </span>
                  <h2 className="text-xl font-extrabold text-[#1A1A1A] mb-1">
                    Request to Join This Ride
                  </h2>
                  <p className="text-xs text-[#1A1A1A]/70 mb-4">
                    Specify your pickup/drop-off points so the creator can confirm route
                    compatibility.
                  </p>
                  <form onSubmit={handleJoinSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="joinPickup" className="block text-xs font-extrabold uppercase mb-1">
                        Your Pickup Location
                      </label>
                      <input
                        id="joinPickup"
                        type="text"
                        value={joinForm.pickupLocation}
                        onChange={(e) =>
                          setJoinForm((p) => ({ ...p, pickupLocation: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="joinDrop" className="block text-xs font-extrabold uppercase mb-1">
                        Your Drop-off Location
                      </label>
                      <input
                        id="joinDrop"
                        type="text"
                        value={joinForm.dropLocation}
                        onChange={(e) =>
                          setJoinForm((p) => ({ ...p, dropLocation: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="preferredBoardingAt"
                        className="block text-xs font-extrabold uppercase mb-1"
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
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="joinMessage" className="block text-xs font-extrabold uppercase mb-1">
                        Message (Optional)
                      </label>
                      <input
                        id="joinMessage"
                        type="text"
                        maxLength={300}
                        value={joinForm.message}
                        onChange={(e) => setJoinForm((p) => ({ ...p, message: e.target.value }))}
                        placeholder="Waiting near hostel gate"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={joinSubmitting}
                      style={{ backgroundColor: COLORS.neonLime }}
                      className="w-full py-3.5 rounded-xl font-extrabold text-sm text-[#1A1A1A] border-2 border-[#1A1A1A] shadow-[3px_3px_0px_#1A1A1A] flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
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
                  <div className="rounded-3xl bg-white border-2 border-[#1A1A1A] p-6 shadow-[4px_4px_0px_#1A1A1A] text-sm font-semibold text-[#1A1A1A]/80">
                    This ride is currently <strong>{ride.status}</strong> and is not accepting new
                    join requests.
                  </div>
                )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
