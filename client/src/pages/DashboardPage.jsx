import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Loader2, PlusCircle, RotateCcw, Search } from 'lucide-react';
import Navbar from '../components/Navbar';
import RideCard from '../components/RideCard';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const INITIAL_FILTERS = {
  pickup: '',
  drop: '',
  date: '',
  minSeats: '',
  sort: 'departure_asc',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState('');

  const fetchRides = useCallback(async (activeFilters) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (activeFilters.pickup.trim()) params.pickup = activeFilters.pickup.trim();
      if (activeFilters.drop.trim()) params.drop = activeFilters.drop.trim();
      if (activeFilters.date) params.date = activeFilters.date;
      if (activeFilters.minSeats) params.minSeats = activeFilters.minSeats;
      if (activeFilters.sort) params.sort = activeFilters.sort;

      const res = await api.get('/rides', { params });
      setRides(res.data.rides || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load available rides.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRides(INITIAL_FILTERS);
  }, [fetchRides]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchRides(filters);
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    fetchRides(INITIAL_FILTERS);
  };

  const handleCancelRide = async (rideId) => {
    setCancellingId(rideId);
    setError('');
    try {
      await api.patch(`/rides/${rideId}/cancel`);
      setRides((prev) => prev.filter((r) => r._id !== rideId));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel ride.');
    } finally {
      setCancellingId('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Available Rides</h1>
            <p className="text-sm text-slate-600">
              Find students heading in your direction and share the auto fare.
            </p>
          </div>
          <Link
            to="/rides/new"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create Ride</span>
          </Link>
        </div>

        <form
          onSubmit={handleSearch}
          className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
        >
          <input
            name="pickup"
            type="text"
            aria-label="Search pickup"
            value={filters.pickup}
            onChange={handleFilterChange}
            placeholder="Pickup location"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <input
            name="drop"
            type="text"
            aria-label="Search destination"
            value={filters.drop}
            onChange={handleFilterChange}
            placeholder="Destination"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <input
            name="date"
            type="date"
            aria-label="Travel date"
            value={filters.date}
            onChange={handleFilterChange}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <input
            name="minSeats"
            type="number"
            min={1}
            aria-label="Minimum available seats"
            value={filters.minSeats}
            onChange={handleFilterChange}
            placeholder="Min seats"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <select
            name="sort"
            aria-label="Sort rides"
            value={filters.sort}
            onChange={handleFilterChange}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="departure_asc">Earliest Departure</option>
            <option value="fare_asc">Lowest Total Fare</option>
            <option value="seats_desc">Most Seats</option>
          </select>
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
            >
              <Search className="w-4 h-4" />
              <span>Search</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset filters"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-2.5 py-2 text-slate-600 hover:bg-slate-50 transition"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="py-12 flex items-center justify-center text-slate-500 gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
            <span>Loading available rides...</span>
          </div>
        ) : rides.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
            <p className="text-slate-700 font-medium">No upcoming rides match your filters.</p>
            <p className="text-sm text-slate-500">
              Try adjusting your search or publish a new ride for other students to join.
            </p>
            <Link
              to="/rides/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Post a Ride</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rides.map((ride) => (
              <RideCard
                key={ride._id}
                ride={ride}
                currentUserId={user?._id}
                onCancel={handleCancelRide}
                cancellingId={cancellingId}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
