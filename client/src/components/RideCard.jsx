import { Link } from 'react-router-dom';
import { Calendar, MapPin, Phone, Users, IndianRupee, Edit, XCircle, Eye } from 'lucide-react';
import StatusBadge from './StatusBadge';

export default function RideCard({ ride, currentUserId, onCancel, cancellingId }) {
  const isCreator = ride.createdBy?._id === currentUserId;
  const departure = new Date(ride.departureAt);
  const canModify = isCreator && !['CANCELLED', 'COMPLETED'].includes(ride.status);

  return (
    <article className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-xs font-mono text-slate-400">
              Ride #{ride._id?.slice(-6).toUpperCase()}
            </span>
            <h3 className="mt-0.5 text-base font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
              <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>{ride.pickupLocation}</span>
              <span className="text-slate-400">→</span>
              <span>{ride.dropLocation}</span>
            </h3>
          </div>
          <StatusBadge status={ride.status} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
            <span>
              {departure.toLocaleDateString()} at{' '}
              {departure.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-slate-400 shrink-0" />
            <span>
              {ride.autoName} · {ride.autoPhone}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-400 shrink-0" />
            <span>
              {ride.seatsBooked}/{ride.totalSeats} booked ({ride.availableSeats} left)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-slate-400 shrink-0" />
            <span>
              Est. ₹{ride.farePerPerson}/person (₹{ride.totalFare} total)
            </span>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          Posted by <span className="font-medium text-slate-700">{ride.createdBy?.name}</span>
        </p>
      </div>

      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
        <Link
          to={`/rides/${ride._id}`}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>View Details</span>
        </Link>

        {canModify && (
          <>
            <Link
              to={`/rides/${ride._id}/edit`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Edit</span>
            </Link>
            {onCancel && (
              <button
                type="button"
                disabled={cancellingId === ride._id}
                onClick={() => onCancel(ride._id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>{cancellingId === ride._id ? 'Cancelling...' : 'Cancel Ride'}</span>
              </button>
            )}
          </>
        )}
      </div>
    </article>
  );
}
