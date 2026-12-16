import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, PlusCircle } from 'lucide-react';
import Navbar from '../components/Navbar';
import RideCard from '../components/RideCard';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function MyRidesPage() {
  const { user } = useAuth();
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

  const now = new Date();
  const activeRides = createdRides.filter(
    (r) => !['CANCELLED', 'COMPLETED'].includes(r.status) && new Date(r.departureAt) >= now
  );
  const pastRides = createdRides.filter(
    (r) => ['CANCELLED', 'COMPLETED'].includes(r.status) || new Date(r.departureAt) < now
  );

  const displayed =
    tab === 'active' ? activeRides : tab === 'joined' ? joinedRides : pastRides;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Rides</h1>
            <p className="text-sm text-slate-600">Manage rides you created or joined.</p>
          </div>
          <Link
            to="/rides/new"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create Ride</span>
          </Link>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
          <button
            type="button"
            onClick={() => setTab('active')}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
              tab === 'active'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            Created & Upcoming ({activeRides.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('joined')}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
              tab === 'joined'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            Joined Rides ({joinedRides.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('past')}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
              tab === 'past'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            Past & Cancelled ({pastRides.length})
          </button>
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

        {success && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
            <span>Loading your rides...</span>
          </div>
        ) : displayed.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
            {tab === 'active'
              ? 'You have no upcoming created rides.'
              : tab === 'joined'
              ? 'You have not joined any rides yet.'
              : 'You have no past or cancelled rides.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
