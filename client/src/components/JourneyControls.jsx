import { useState } from 'react';
import { CheckCircle2, Loader2, MapPinCheck, Play, X } from 'lucide-react';
import api from '../services/api';
import { COLORS } from './BrandGraphics';
import StatusBadge from './StatusBadge';

export const JOURNEY_LABELS = {
  NOT_STARTED: 'Not Started',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Journey Completed',
};

export default function JourneyControls({
  request,
  rideStatus,
  startEndpoint,
  completeEndpoint,
  onUpdated,
  onError,
  onSuccess,
}) {
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!request || request.status !== 'ACCEPTED') return null;

  const jStatus = request.journeyStatus || 'NOT_STARTED';
  const isCancelledRide = rideStatus === 'CANCELLED';

  const handleStart = async () => {
    setSubmitting(true);
    onError?.('');
    onSuccess?.('');
    try {
      const url = startEndpoint || `/ride-requests/${request._id}/start-journey`;
      const res = await api.patch(url);
      const updatedReq = res.data.request || {
        ...request,
        journeyStatus: res.data.ride?.creatorJourneyStatus || 'IN_PROGRESS',
        startedAt: res.data.ride?.creatorStartedAt || new Date().toISOString(),
      };
      onUpdated?.(updatedReq, res.data.ride || null);
      onSuccess?.('Journey started! Safe travels.');
    } catch (err) {
      onError?.(err.response?.data?.message || 'Unable to start journey.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleComplete = async () => {
    setSubmitting(true);
    onError?.('');
    onSuccess?.('');
    try {
      const url = completeEndpoint || `/ride-requests/${request._id}/complete-journey`;
      const res = await api.patch(url);
      setConfirmOpen(false);
      const updatedReq = res.data.request || {
        ...request,
        journeyStatus: res.data.ride?.creatorJourneyStatus || 'COMPLETED',
        completedAt: res.data.ride?.creatorCompletedAt || new Date().toISOString(),
      };
      onUpdated?.(updatedReq, res.data.ride || null);
      onSuccess?.('Journey completed! Glad you arrived safely.');
    } catch (err) {
      setConfirmOpen(false);
      onError?.(err.response?.data?.message || 'Unable to complete journey.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-3">
      {jStatus === 'NOT_STARTED' && !isCancelledRide && (
        <button
          type="button"
          disabled={submitting}
          onClick={handleStart}
          style={{ backgroundColor: COLORS.vibrantPurple }}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-extrabold text-xs text-white border-2 border-[#1A1A1A] shadow-[2px_2px_0px_#1A1A1A] hover:translate-x-[1px] hover:translate-y-[1px] transition disabled:opacity-60 cursor-pointer"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Play className="w-4 h-4" />
          )}
          <span>{submitting ? 'Starting...' : 'Start Journey'}</span>
        </button>
      )}

      {jStatus === 'IN_PROGRESS' && !isCancelledRide && (
        <button
          type="button"
          disabled={submitting}
          onClick={() => setConfirmOpen(true)}
          style={{ backgroundColor: COLORS.neonLime }}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-extrabold text-xs text-[#1A1A1A] border-2 border-[#1A1A1A] shadow-[2px_2px_0px_#1A1A1A] hover:translate-x-[1px] hover:translate-y-[1px] transition disabled:opacity-60 cursor-pointer"
        >
          <MapPinCheck className="w-4 h-4" />
          <span>I&apos;ve Reached My Destination</span>
        </button>
      )}

      {jStatus === 'COMPLETED' && (
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status="JOURNEY_COMPLETED" label="Journey Completed" />
          {request.completedAt && (
            <span className="text-[11px] font-bold text-[#1A1A1A]/70">
              at {new Date(request.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      )}

      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm destination arrival"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl border-2 border-[#1A1A1A] p-6 max-w-md w-full shadow-[6px_6px_0px_#1A1A1A] space-y-4">
            <div className="flex items-center justify-between">
              <span
                style={{ backgroundColor: COLORS.neonLime }}
                className="px-3 py-1 rounded-full text-xs font-extrabold border border-[#1A1A1A]"
              >
                Confirm Arrival
              </span>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                aria-label="Close confirmation"
                className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <h3 className="text-lg font-extrabold text-[#1A1A1A]">
              Have you reached your destination?
            </h3>
            <p className="text-xs font-medium text-[#1A1A1A]/75 leading-relaxed">
              This will mark your individual journey as completed and notify the ride creator.
            </p>
            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmOpen(false)}
                className="px-4 py-2 rounded-xl font-extrabold text-xs bg-[#F6F6F8] border-2 border-[#1A1A1A] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleComplete}
                style={{ backgroundColor: COLORS.neonLime }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-extrabold text-xs text-[#1A1A1A] border-2 border-[#1A1A1A] shadow-[2px_2px_0px_#1A1A1A] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>{submitting ? 'Completing...' : 'Yes, Complete Journey'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
