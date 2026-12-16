import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Navbar from '../components/Navbar';
import RideForm from '../components/RideForm';
import api from '../services/api';

export default function CreateRidePage() {
  const navigate = useNavigate();

  const handleCreate = async (payload) => {
    const res = await api.post('/rides', payload);
    navigate(`/rides/${res.data.ride._id}`, { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-5">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Available Rides</span>
        </Link>

        <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Create a New Ride</h1>
          <p className="mt-1 mb-6 text-sm text-slate-500">
            You automatically occupy the first seat. Total seat capacity includes you.
          </p>
          <RideForm submitLabel="Publish Ride" onSubmit={handleCreate} />
        </div>
      </main>
    </div>
  );
}
