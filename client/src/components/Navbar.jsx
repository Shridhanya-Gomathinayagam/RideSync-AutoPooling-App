import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Clock, LogOut, Menu, Navigation, Plus, Search, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandGraphics';
import NotificationBell from './NotificationBell';

const navLinkClass = ({ isActive }) =>
  `flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
    isActive
      ? 'bg-[#7C5CFC] text-white border border-[#1A1A1A] shadow-[2px_2px_0px_#1A1A1A]'
      : 'text-[#1A1A1A]/75 hover:text-[#1A1A1A] hover:bg-white'
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'ST';

  return (
    <header className="sticky top-0 z-40 bg-white border-b-2 border-[#1A1A1A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between py-3 gap-3">
          <Link to="/dashboard" className="focus:outline-none">
            <BrandLogo darkText />
          </Link>

          {user && (
            <>
              <nav
                aria-label="Main navigation"
                className="hidden lg:flex items-center gap-1.5 bg-[#F6F6F8] p-1.5 rounded-2xl border border-[#C5C2B8]"
              >
                <NavLink to="/dashboard" className={navLinkClass}>
                  <Search className="w-4 h-4" strokeWidth={2.5} />
                  <span>Find Rides</span>
                </NavLink>
                <NavLink to="/rides/new" className={navLinkClass}>
                  <Plus className="w-4 h-4" strokeWidth={2.5} />
                  <span>Create Ride</span>
                </NavLink>
                <NavLink to="/my-rides" className={navLinkClass}>
                  <Navigation className="w-4 h-4" strokeWidth={2.5} />
                  <span>My Rides</span>
                </NavLink>
                <NavLink to="/my-requests" className={navLinkClass}>
                  <Clock className="w-4 h-4" strokeWidth={2.5} />
                  <span>My Requests</span>
                </NavLink>
              </nav>

              <div className="flex items-center gap-2.5 sm:gap-3">
                <NotificationBell />

                <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#A5D8FF]/40 border-2 border-[#1A1A1A]">
                  <div className="w-7 h-7 rounded-lg bg-[#7C5CFC] text-white font-extrabold text-xs flex items-center justify-center border border-[#1A1A1A]">
                    {initials}
                  </div>
                  <div className="leading-tight">
                    <p className="text-xs font-extrabold text-[#1A1A1A]">{user.name}</p>
                    <p className="text-[11px] font-bold text-[#1A1A1A]/70">{user.studentId}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={logout}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold text-[#1A1A1A] bg-white hover:bg-[#F4C3D4] border-2 border-[#1A1A1A] transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" strokeWidth={2.5} />
                  <span>Logout</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  className="lg:hidden w-10 h-10 rounded-xl bg-[#F6F6F8] border-2 border-[#1A1A1A] flex items-center justify-center cursor-pointer"
                  aria-label="Toggle Menu"
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {user && mobileMenuOpen && (
        <div className="lg:hidden bg-white border-t-2 border-[#1A1A1A] px-4 py-4 space-y-3">
          <div className="flex items-center justify-between p-3 rounded-xl bg-[#A5D8FF]/35 border border-[#1A1A1A]">
            <div>
              <p className="text-sm font-extrabold text-[#1A1A1A]">{user.name}</p>
              <p className="text-xs font-bold text-[#1A1A1A]/70">ID: {user.studentId}</p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-[#D6F56B] border border-[#1A1A1A]">
              Student
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <NavLink
              to="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className={navLinkClass}
            >
              <Search className="w-4 h-4" />
              <span>Find Rides</span>
            </NavLink>
            <NavLink
              to="/rides/new"
              onClick={() => setMobileMenuOpen(false)}
              className={navLinkClass}
            >
              <Plus className="w-4 h-4" />
              <span>Create Ride</span>
            </NavLink>
            <NavLink
              to="/my-rides"
              onClick={() => setMobileMenuOpen(false)}
              className={navLinkClass}
            >
              <Navigation className="w-4 h-4" />
              <span>My Rides</span>
            </NavLink>
            <NavLink
              to="/my-requests"
              onClick={() => setMobileMenuOpen(false)}
              className={navLinkClass}
            >
              <Clock className="w-4 h-4" />
              <span>My Requests</span>
            </NavLink>
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              logout();
            }}
            className="w-full flex items-center justify-center gap-2 p-3 rounded-xl text-sm font-extrabold bg-[#F4C3D4] border-2 border-[#1A1A1A] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      )}
    </header>
  );
}
