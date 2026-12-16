import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import RideForm from '../components/RideForm';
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
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-5">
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
            <span>Loading ride...</span>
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

        {!loading && !error && ride && (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm">
            <h1 className="text-xl font-bold text-slate-900 mb-1">Edit Ride</h1>
            <p className="text-sm text-slate-500 mb-6">
              Update route, departure time, capacity, or estimated fare.
            </p>
            <RideForm
              initialRide={ride}
              minSeatsAllowed={ride.seatsBooked || 1}
              submitLabel="Save Changes"
              onSubmit={handleUpdate}
            />
          </div>
        )}
      </main>
    </div>
  );
}
