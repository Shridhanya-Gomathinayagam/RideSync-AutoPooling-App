import { Link, NavLink } from 'react-router-dom';
import { Car, LogOut, PlusCircle, Search, ListChecks, Send, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

const navLinkClass = ({ isActive }) =>
  `inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium transition ${
    isActive
      ? 'bg-indigo-50 text-indigo-700'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <Link to="/dashboard" className="flex items-center gap-2.5 text-slate-900 font-bold text-lg">
          <span className="p-2 rounded-lg bg-indigo-600 text-white">
            <Car className="w-5 h-5" />
          </span>
          <span>AutoPool</span>
        </Link>

        {user && (
          <>
            <nav
              aria-label="Main navigation"
              className="order-3 sm:order-2 w-full sm:w-auto flex flex-wrap items-center gap-1 sm:gap-1.5 pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-100"
            >
              <NavLink to="/dashboard" className={navLinkClass}>
                <Search className="w-4 h-4" />
                <span>Find Rides</span>
              </NavLink>
              <NavLink to="/rides/new" className={navLinkClass}>
                <PlusCircle className="w-4 h-4" />
                <span>Create Ride</span>
              </NavLink>
              <NavLink to="/my-rides" className={navLinkClass}>
                <ListChecks className="w-4 h-4" />
                <span>My Rides</span>
              </NavLink>
              <NavLink to="/my-requests" className={navLinkClass}>
                <Send className="w-4 h-4" />
                <span>My Requests</span>
              </NavLink>
            </nav>

            <div className="order-2 sm:order-3 flex items-center gap-2 sm:gap-3">
              <div className="hidden lg:flex items-center gap-1.5 text-sm text-slate-600">
                <User className="w-4 h-4 text-slate-400" />
                <span className="font-medium text-slate-800">{user.name}</span>
                <span className="text-slate-400">({user.studentId})</span>
              </div>

              <NotificationBell />

              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
