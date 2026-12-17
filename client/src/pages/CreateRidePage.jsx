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
    <div className="min-h-screen bg-[#F6F6F8]">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#7C5CFC] hover:underline mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Available Rides</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1A1A1A]">
            Create a New Ride
          </h1>
          <p className="mt-1 text-sm text-[#1A1A1A]/70">
            You automatically occupy the first seat. Total seat capacity includes you.
          </p>
        </div>

        <RideForm submitLabel="Publish Ride" onSubmit={handleCreate} />
      </main>
    </div>
  );
}
