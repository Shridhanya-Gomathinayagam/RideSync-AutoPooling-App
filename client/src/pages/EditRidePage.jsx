import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import RideForm from '../components/RideForm';
import { COLORS } from '../components/BrandGraphics';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function EditRidePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [ride, setRide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get(`/rides/${id}`)
      .then((res) => {
        if (!active) return;
        const loaded = res.data.ride;
        if (loaded.createdBy?._id !== user?._id) {
          setError('Only the ride creator can edit this ride.');
        } else if (['CANCELLED', 'COMPLETED'].includes(loaded.status)) {
          setError(`Cannot edit a ${loaded.status.toLowerCase()} ride.`);
        } else {
          setRide(loaded);
        }
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load ride.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, user?._id]);

  const handleUpdate = async (payload) => {
    await api.patch(`/rides/${id}`, payload);
    navigate(`/rides/${id}`, { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F6F6F8]">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
        <div>
          <Link
            to={`/rides/${id}`}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#7C5CFC] hover:underline mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Ride Details</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1A1A1A]">Edit Ride</h1>
            <span
              style={{ backgroundColor: COLORS.warmYellow }}
              className="px-3 py-1 rounded-full text-xs font-extrabold border-2 border-[#1A1A1A]"
            >
              Updating Existing Pool
            </span>
          </div>
          <p className="text-sm text-[#1A1A1A]/70 mt-1">
            Update route, departure time, capacity, or estimated fare.
          </p>
        </div>

        {loading && (
          <div className="py-12 flex items-center justify-center gap-2 text-[#1A1A1A]/70 font-bold">
            <Loader2 className="w-5 h-5 animate-spin text-[#7C5CFC]" />
            <span>Loading ride...</span>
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

        {!loading && !error && ride && (
          <RideForm
            initialRide={ride}
            minSeatsAllowed={ride.seatsBooked || 1}
            submitLabel="Save Changes"
            onSubmit={handleUpdate}
          />
        )}
      </main>
    </div>
  );
}
