import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, CheckCheck, Loader2 } from 'lucide-react';
import api from '../services/api';
import { COLORS } from './BrandGraphics';

export default function NotificationBell() {
  const navigate = useNavigate();
  const containerRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount ?? 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const handleToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      fetchNotifications();
    }
  };

  const handleMarkRead = async (id) => {
    try {
      const res = await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount(res.data.unreadCount ?? Math.max(0, unreadCount - 1));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update notification.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to mark all as read.');
    }
  };

  const handleOpenNotification = async (notif) => {
    if (!notif.isRead) {
      await handleMarkRead(notif._id);
    }
    setOpen(false);
    if (notif.rideId) {
      const isCreatorEvent =
        notif.type === 'REQUEST_CREATED' || notif.type === 'REQUEST_WITHDRAWN';
      navigate(isCreatorEvent ? `/rides/${notif.rideId}/requests` : `/rides/${notif.rideId}`);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Notifications"
        aria-expanded={open}
        className="relative w-10 h-10 rounded-xl bg-[#F6F6F8] hover:bg-[#FFE866] border-2 border-[#1A1A1A] flex items-center justify-center transition-colors cursor-pointer"
      >
        <Bell className="w-4 h-4 text-[#1A1A1A]" strokeWidth={2.3} />
        {unreadCount > 0 && (
          <span
            aria-label={`${unreadCount} unread notifications`}
            style={{ backgroundColor: COLORS.neonLime }}
            className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full text-[11px] font-extrabold text-[#1A1A1A] border-2 border-[#1A1A1A] flex items-center justify-center"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label="Notifications panel"
          className="absolute right-0 mt-3 w-[calc(100vw-2rem)] max-w-sm sm:w-96 bg-white border-2 border-[#1A1A1A] rounded-2xl shadow-[6px_6px_0px_#1A1A1A] z-40 overflow-hidden"
        >
          <div
            style={{ backgroundColor: COLORS.deepIndigo }}
            className="px-4 py-3 border-b-2 border-[#1A1A1A] flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm text-white">Ride Alerts</span>
              <span
                style={{ backgroundColor: COLORS.neonLime }}
                className="px-2 py-0.5 rounded-full text-xs font-extrabold text-[#1A1A1A]"
              >
                {unreadCount} new
              </span>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#D6F56B] hover:underline cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#C5C2B8]/50">
            {loading && notifications.length === 0 ? (
              <div className="p-6 flex items-center justify-center gap-2 text-xs font-bold text-[#1A1A1A]/70">
                <Loader2 className="w-4 h-4 animate-spin text-[#7C5CFC]" />
                <span>Loading notifications...</span>
              </div>
            ) : error ? (
              <div className="p-4 text-xs font-bold text-[#1A1A1A] bg-[#F4C3D4]">
                {error}
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-extrabold text-[#1A1A1A]">
                  You&apos;re all caught up!
                </p>
                <p className="text-xs text-[#1A1A1A]/60 mt-1">
                  No ride notifications right now.
                </p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif._id}
                  className={`p-3.5 text-xs flex items-start justify-between gap-3 transition-colors ${
                    notif.isRead ? 'bg-white hover:bg-[#F6F6F8]' : 'bg-[#F4C3D4]/25'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenNotification(notif)}
                    className="flex-1 text-left space-y-1 cursor-pointer"
                  >
                    <div className="flex items-start gap-2">
                      <span
                        aria-label={notif.isRead ? 'Read' : 'Unread'}
                        className="mt-1.5 w-2.5 h-2.5 rounded-full shrink-0"
                        style={{
                          backgroundColor: notif.isRead
                            ? COLORS.warmBeige
                            : COLORS.vibrantPurple,
                        }}
                      />
                      <p
                        className={`leading-relaxed ${
                          notif.isRead
                            ? 'text-[#1A1A1A]/75 font-medium'
                            : 'font-extrabold text-[#1A1A1A]'
                        }`}
                      >
                        {notif.message}
                      </p>
                    </div>
                    <p className="text-[11px] font-semibold text-[#7C5CFC] pl-4">
                      {new Date(notif.createdAt).toLocaleString()}
                    </p>
                  </button>

                  {!notif.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(notif._id)}
                      aria-label="Mark as read"
                      className="shrink-0 rounded-lg border border-[#1A1A1A] bg-white px-2 py-1 text-[11px] font-bold text-[#1A1A1A] hover:bg-[#D6F56B] cursor-pointer"
                    >
                      <Check className="w-3 h-3 inline mr-0.5" />
                      Read
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
