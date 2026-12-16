import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  Loader2,
  MapPin,
  Navigation,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import RideCard from '../components/RideCard';
import {
  AutoRickshawIllustration,
  COLORS,
  EmptyStateGraphic,
} from '../components/BrandGraphics';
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
  const navigate = useNavigate();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [dateFocused, setDateFocused] = useState(false);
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
    <div className="min-h-screen bg-[#F6F6F8]">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        <section
          className="rounded-3xl border-2 border-[#1A1A1A] p-6 sm:p-10 text-white relative overflow-hidden shadow-[6px_6px_0px_#1A1A1A]"
          style={{ backgroundColor: COLORS.deepIndigo }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className="px-3 py-1 rounded-full text-xs font-extrabold text-[#1A1A1A] border border-[#1A1A1A]"
                  style={{ backgroundColor: COLORS.neonLime }}
                >
                  Live Campus Auto Pools
                </span>
                <span
                  className="px-3 py-1 rounded-full text-xs font-extrabold text-[#1A1A1A] border border-[#1A1A1A]"
                  style={{ backgroundColor: COLORS.warmYellow }}
                >
                  Split Fares Fairly
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.12]">
                Available Rides{' '}
                <span style={{ color: COLORS.neonLime }}>Near Campus.</span>
              </h1>

              <p className="text-sm sm:text-base text-white/80 max-w-xl leading-relaxed">
                Discover student auto-rickshaws heading in your direction. Request an open seat or
                publish your own pool in seconds.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/rides/new"
                  style={{ backgroundColor: COLORS.neonLime }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-extrabold text-sm text-[#1A1A1A] border-2 border-[#1A1A1A] shadow-[4px_4px_0px_#1A1A1A] hover:translate-x-[1px] hover:translate-y-[1px] transition-all"
                >
                  <Plus className="w-4 h-4" strokeWidth={3} />
                  <span>Create Ride</span>
                </Link>
                <Link
                  to="/my-rides"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm text-white bg-white/10 hover:bg-white/20 border-2 border-white/25 transition"
                >
                  <span>View My Rides</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center">
              <AutoRickshawIllustration className="w-full max-w-sm h-auto" variant="hero" />
            </div>
          </div>
        </section>

        <section className="bg-white rounded-3xl border-2 border-[#1A1A1A] p-5 sm:p-6 shadow-[4px_4px_0px_#1A1A1A]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-lg border border-[#1A1A1A] flex items-center justify-center"
                style={{ backgroundColor: COLORS.skyBlue }}
              >
                <SlidersHorizontal className="w-4 h-4 text-[#1A1A1A]" />
              </div>
              <h2 className="text-lg font-extrabold text-[#1A1A1A]">Find Available Autos</h2>
            </div>
            <span className="text-xs font-bold text-[#1A1A1A]/65">
              Showing {rides.length} active {rides.length === 1 ? 'pool' : 'pools'}
            </span>
          </div>

          <form
            onSubmit={handleSearch}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5"
          >
            <div className="lg:col-span-3 relative">
              <MapPin className="w-4 h-4 text-[#7C5CFC] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                name="pickup"
                type="text"
                aria-label="Search pickup"
                value={filters.pickup}
                onChange={handleFilterChange}
                placeholder="Pickup location"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
              />
            </div>

            <div className="lg:col-span-3 relative">
              <Navigation className="w-4 h-4 text-[#1A1A1A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                name="drop"
                type="text"
                aria-label="Search destination"
                value={filters.drop}
                onChange={handleFilterChange}
                placeholder="Destination"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
              />
            </div>

            <div className="lg:col-span-2 relative">
              <input
                name="date"
                type={filters.date || dateFocused ? 'date' : 'text'}
                aria-label="Travel date"
                placeholder="dd-mm-yyyy"
                value={filters.date}
                onFocus={() => setDateFocused(true)}
                onBlur={() => setDateFocused(false)}
                onChange={handleFilterChange}
                className="w-full px-3 pr-9 py-2.5 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
              />
              {!filters.date && !dateFocused && (
                <Calendar className="w-4 h-4 text-[#1A1A1A]/70 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
            </div>

            <div className="lg:col-span-2">
              <input
                name="minSeats"
                type="number"
                min={1}
                aria-label="Minimum available seats"
                value={filters.minSeats}
                onChange={handleFilterChange}
                placeholder="Min seats"
                className="w-full px-3 py-2.5 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
              />
            </div>

            <div className="lg:col-span-2">
              <select
                name="sort"
                aria-label="Sort rides"
                value={filters.sort}
                onChange={handleFilterChange}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] text-sm font-semibold focus:bg-white focus:outline-none"
              >
                <option value="departure_asc">Earliest Departure</option>
                <option value="fare_asc">Lowest Total Fare</option>
                <option value="seats_desc">Most Seats</option>
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-12 flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset filters"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold text-[#1A1A1A] bg-[#F6F6F8] hover:bg-[#C5C2B8]/40 border-2 border-[#1A1A1A] cursor-pointer transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
              <button
                type="submit"
                style={{ backgroundColor: COLORS.vibrantPurple }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-extrabold text-white border-2 border-[#1A1A1A] shadow-[2px_2px_0px_#1A1A1A] cursor-pointer transition"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search</span>
              </button>
            </div>
          </form>
        </section>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-2xl bg-[#F4C3D4] border-2 border-[#1A1A1A] px-4 py-3 text-sm font-bold text-[#1A1A1A]"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="py-12 flex items-center justify-center text-[#1A1A1A]/75 gap-2 font-bold">
            <Loader2 className="w-5 h-5 animate-spin text-[#7C5CFC]" />
            <span>Loading available rides...</span>
          </div>
        ) : rides.length === 0 ? (
          <EmptyStateGraphic
            title="No upcoming rides match your filters."
            subtitle="Try adjusting your search or publish a new auto ride for other students to join."
            actionLabel="Post a Ride"
            onAction={() => navigate('/rides/new')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
