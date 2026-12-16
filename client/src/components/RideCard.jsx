import { Link } from 'react-router-dom';
import { Calendar, ChevronRight, Edit3, Phone, Trash2 } from 'lucide-react';
import { COLORS, RouteVisualizer } from './BrandGraphics';
import StatusBadge from './StatusBadge';

export default function RideCard({ ride, currentUserId, onCancel, cancellingId }) {
  const isCreator = ride.createdBy?._id === currentUserId;
  const departure = new Date(ride.departureAt);
  const canModify = isCreator && !['CANCELLED', 'COMPLETED'].includes(ride.status);

  return (
    <article className="bg-white rounded-3xl border-2 border-[#1A1A1A] p-5 sm:p-6 shadow-[4px_4px_0px_#1A1A1A] hover:shadow-[6px_6px_0px_#7C5CFC] transition-all flex flex-col justify-between gap-4">
      <div>
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-[#1A1A1A] text-white font-mono">
              #{ride._id?.slice(-6).toUpperCase()}
            </span>
            {isCreator && (
              <span
                style={{ backgroundColor: COLORS.skyBlue }}
                className="px-2.5 py-1 rounded-lg text-xs font-extrabold text-[#1A1A1A] border border-[#1A1A1A]"
              >
                Your Pool
              </span>
            )}
          </div>
          <StatusBadge status={ride.status} />
        </div>

        <div className="bg-[#F6F6F8] rounded-2xl border border-[#C5C2B8] p-3.5 mb-4">
          <RouteVisualizer
            pickup={ride.pickupLocation}
            destination={ride.dropLocation}
            compact
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4 text-xs">
          <div className="flex items-center gap-2 bg-[#F6F6F8] px-3 py-2 rounded-xl">
            <Calendar className="w-4 h-4 text-[#7C5CFC] shrink-0" />
            <div>
              <p className="text-[10px] font-bold uppercase text-[#1A1A1A]/55">Departure</p>
              <p className="font-extrabold text-[#1A1A1A]">
                {departure.toLocaleDateString()} •{' '}
                {departure.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-[#F6F6F8] px-3 py-2 rounded-xl">
            <Phone className="w-4 h-4 text-[#1A1A1A] shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase text-[#1A1A1A]/55">Auto & Contact</p>
              <p className="font-extrabold text-[#1A1A1A] break-words">
                {ride.autoName} · {ride.autoPhone}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl border-2 border-[#1A1A1A] bg-white">
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              {Array.from({ length: Math.min(ride.totalSeats, 8) }).map((_, idx) => {
                const filled = idx < ride.seatsBooked;
                return (
                  <span
                    key={idx}
                    className={`w-6 h-6 rounded-lg border border-[#1A1A1A] flex items-center justify-center text-[10px] font-extrabold ${
                      filled ? 'bg-[#7C5CFC] text-white' : 'bg-[#D6F56B] text-[#1A1A1A]'
                    }`}
                  >
                    {filled ? '✓' : '+'}
                  </span>
                );
              })}
            </div>
            <p className="text-xs font-bold text-[#1A1A1A]">
              {ride.seatsBooked}/{ride.totalSeats} booked ({ride.availableSeats} left)
            </p>
          </div>

          <div
            style={{ backgroundColor: COLORS.warmYellow }}
            className="px-3.5 py-2 rounded-xl border-2 border-[#1A1A1A] text-right"
          >
            <p className="text-[10px] font-extrabold uppercase text-[#1A1A1A]/75">
              Est. Per Person
            </p>
            <p className="text-base font-extrabold text-[#1A1A1A] leading-tight">
              ₹{ride.farePerPerson}
              <span className="text-[11px] font-bold text-[#1A1A1A]/70 ml-1">
                / ₹{ride.totalFare} total
              </span>
            </p>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-[#C5C2B8]/70 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#1A1A1A]/70">
          Host: <span className="font-extrabold text-[#1A1A1A]">{ride.createdBy?.name}</span>
        </p>

        <div className="flex items-center gap-2">
          {canModify && (
            <>
              <Link
                to={`/rides/${ride._id}/edit`}
                aria-label="Edit"
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#F6F6F8] hover:bg-[#A5D8FF] border-2 border-[#1A1A1A] text-xs font-extrabold text-[#1A1A1A] transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </Link>
              {onCancel && (
                <button
                  type="button"
                  disabled={cancellingId === ride._id}
                  onClick={() => onCancel(ride._id)}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#F6F6F8] hover:bg-[#F4C3D4] border-2 border-[#1A1A1A] text-xs font-extrabold text-[#1A1A1A] disabled:opacity-50 transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{cancellingId === ride._id ? 'Cancelling...' : 'Cancel Ride'}</span>
                </button>
              )}
            </>
          )}

          <Link
            to={`/rides/${ride._id}`}
            style={{ backgroundColor: COLORS.vibrantPurple }}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-xl text-xs font-extrabold text-white border-2 border-[#1A1A1A] shadow-[2px_2px_0px_#1A1A1A] hover:translate-x-[1px] hover:translate-y-[1px] transition"
          >
            <span>View Details</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
