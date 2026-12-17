import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, Plus } from 'lucide-react';
import Navbar from '../components/Navbar';
import RideCard from '../components/RideCard';
import { COLORS, EmptyStateGraphic } from '../components/BrandGraphics';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function MyRidesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [createdRides, setCreatedRides] = useState([]);
  const [joinedRides, setJoinedRides] = useState([]);
  const [tab, setTab] = useState('active');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [cancellingId, setCancellingId] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/rides/my')
      .then((res) => {
        if (!active) return;
        setCreatedRides(res.data.rides || []);
        setJoinedRides(res.data.joinedRides || []);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Failed to load your rides.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleCancel = async (rideId) => {
    setCancellingId(rideId);
    setError('');
    setSuccess('');
    try {
      const res = await api.patch(`/rides/${rideId}/cancel`);
      setCreatedRides((prev) => prev.map((r) => (r._id === rideId ? res.data.ride : r)));
      setSuccess('Ride cancelled successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel ride.');
    } finally {
      setCancellingId('');
    }
  };

  const activeRides = createdRides.filter(
    (r) => !['CANCELLED', 'COMPLETED'].includes(r.status)
  );
  const activeJoinedRides = joinedRides.filter(
    (r) => !['CANCELLED', 'COMPLETED'].includes(r.status)
  );
  const pastMap = new Map();
  [...createdRides, ...joinedRides]
    .filter((r) => ['CANCELLED', 'COMPLETED'].includes(r.status))
    .forEach((r) => pastMap.set(r._id, r));
  const pastRides = Array.from(pastMap.values());

  const displayed =
    tab === 'active' ? activeRides : tab === 'joined' ? activeJoinedRides : pastRides;

  const tabs = [
    { id: 'active', label: `Created & Upcoming (${activeRides.length})` },
    { id: 'joined', label: `Joined Rides (${activeJoinedRides.length})` },
    { id: 'past', label: `Past & Cancelled (${pastRides.length})` },
  ];

  return (
    <div className="min-h-screen bg-[#F6F6F8]">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1A1A1A]">My Rides</h1>
            <p className="text-sm text-[#1A1A1A]/70 mt-1">
              Track rides you created, pools you joined, and past campus trips.
            </p>
          </div>
          <Link
            to="/rides/new"
            style={{ backgroundColor: COLORS.neonLime }}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-extrabold text-xs text-[#1A1A1A] border-2 border-[#1A1A1A] shadow-[3px_3px_0px_#1A1A1A] self-start"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            <span>Create Ride</span>
          </Link>
        </div>

        <div className="flex flex-wrap gap-2.5 bg-white p-2 rounded-2xl border-2 border-[#1A1A1A]">
          {tabs.map((t) => {
            const isActive = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                  isActive
                    ? 'bg-[#7C5CFC] text-white border border-[#1A1A1A] shadow-[2px_2px_0px_#1A1A1A]'
                    : 'text-[#1A1A1A]/75 hover:bg-[#F6F6F8]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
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

        {success && (
          <div
            style={{ backgroundColor: COLORS.neonLime }}
            className="flex items-center gap-2.5 rounded-2xl border-2 border-[#1A1A1A] px-4 py-3 text-sm font-bold text-[#1A1A1A]"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-[#1A1A1A]/70 font-bold">
            <Loader2 className="w-5 h-5 animate-spin text-[#7C5CFC]" />
            <span>Loading your rides...</span>
          </div>
        ) : displayed.length === 0 ? (
          <EmptyStateGraphic
            title={
              tab === 'active'
                ? 'You have no upcoming created rides.'
                : tab === 'joined'
                ? 'You have not joined any rides yet.'
                : 'You have no past or cancelled rides.'
            }
            subtitle={
              tab === 'active'
                ? 'Booked an auto to the station or mall? Publish it so batchmates can split the fare.'
                : 'Explore live rides departing from campus gates and request a seat.'
            }
            actionLabel={tab === 'active' ? 'Create Ride' : 'Find Rides'}
            onAction={() => navigate(tab === 'active' ? '/rides/new' : '/dashboard')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {displayed.map((ride) => (
              <RideCard
                key={ride._id}
                ride={ride}
                currentUserId={user?._id}
                onCancel={handleCancel}
                cancellingId={cancellingId}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
