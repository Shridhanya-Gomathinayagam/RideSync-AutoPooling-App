import { MapPin, Plus } from 'lucide-react';

export const COLORS = {
  vibrantPurple: '#7C5CFC',
  deepIndigo: '#26147E',
  neonLime: '#D6F56B',
  pastelPink: '#F4C3D4',
  skyBlue: '#A5D8FF',
  warmYellow: '#FFE866',
  offWhite: '#F6F6F8',
  pureWhite: '#FFFFFF',
  warmBeige: '#C5C2B8',
  charcoal: '#1A1A1A',
};

export function AutoRickshawIllustration({ className = 'w-80 h-auto', variant = 'hero' }) {
  return (
    <svg
      viewBox="0 0 400 250"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="RideSync Indian Auto-Rickshaw Illustration"
    >
      {/* Dashed Orbit Arc Above Roof */}
      <path
        d="M84 96 C 122 24, 278 24, 326 96"
        stroke={variant === 'hero' ? '#7C5CFC' : '#C5C2B8'}
        strokeWidth="2.5"
        strokeDasharray="6 6"
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* Subtle Speed Lines Behind Auto */}
      <line x1="36" y1="142" x2="72" y2="142" stroke="#1A1A1A" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
      <line x1="48" y1="154" x2="74" y2="154" stroke="#1A1A1A" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />

      {/* Exhaust Puffs */}
      <circle cx="48" cy="182" r="5" fill="#F6F6F8" opacity="0.85" />
      <path
        d="M62 184 C 60 177, 68 172, 74 176 C 78 171, 88 174, 88 182 C 92 185, 89 192, 82 192 L 66 192 C 61 192, 59 187, 62 184 Z"
        fill="#F6F6F8"
        opacity="0.95"
      />

      {/* Ground Shadow */}
      <ellipse cx="212" cy="206" rx="126" ry="8" fill="#1A1A1A" opacity="0.45" />

      {/* Main Indian Auto-Rickshaw */}
      <g transform="translate(82, 56)">
        {/* Black Curved Canopy Roof */}
        <path
          d="M14 78 C 14 28, 34 12, 82 12 L 176 12 C 194 12, 206 20, 212 36 L 222 76 L 14 78 Z"
          fill="#1A1A1A"
          stroke="#1A1A1A"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Subtle Canopy Roof Highlight */}
        <path
          d="M28 46 C 32 24, 50 18, 86 18 L 170 18"
          stroke="#3A3A3A"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Open Cabin Interior (Deep Indigo/Purple) */}
        <path
          d="M78 24 L 182 24 C 192 24, 198 30, 200 40 L 204 124 L 84 124 L 78 78 Z"
          fill="#26147E"
          stroke="#1A1A1A"
          strokeWidth="2.5"
        />
        {/* Rear Passenger Seat */}
        <path
          d="M84 74 L 106 74 C 110 74, 112 78, 112 84 L 112 114 L 84 114 Z"
          fill="#7C5CFC"
          stroke="#1A1A1A"
          strokeWidth="2"
        />
        <rect x="82" y="88" width="28" height="10" rx="3" fill="#FFE866" stroke="#1A1A1A" strokeWidth="2" />

        {/* Cabin Frame Pillars & Handlebar */}
        <line x1="136" y1="24" x2="136" y2="124" stroke="#1A1A1A" strokeWidth="4" />
        <rect x="142" y="64" width="10" height="44" rx="4" fill="#3A3A3A" stroke="#1A1A1A" strokeWidth="2" />
        <rect x="150" y="96" width="24" height="10" rx="4" fill="#1A1A1A" />
        {/* Steering Handlebar */}
        <path d="M188 70 L 176 74 L 174 82" stroke="#1A1A1A" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />

        {/* Front Windshield (Sky Blue) */}
        <path
          d="M198 22 L 214 22 C 222 36, 228 54, 230 68 L 204 68 Z"
          fill="#A5D8FF"
          stroke="#1A1A1A"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <line x1="208" y1="30" x2="218" y2="60" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />

        {/* Lower Yellow Body Shell */}
        <path
          d="M10 78 L 84 78 L 96 106 L 194 106 L 196 68 L 230 68 L 236 106 C 238 118, 232 132, 220 132 L 22 132 C 12 132, 8 122, 10 108 Z"
          fill="#FFE866"
          stroke="#1A1A1A"
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Rear Tail Light */}
        <rect x="7" y="98" width="6" height="14" rx="2" fill="#F4C3D4" stroke="#1A1A1A" strokeWidth="2" />

        {/* Decorative Accent Stripes on Yellow Side Panel */}
        <line x1="28" y1="92" x2="72" y2="92" stroke="#7C5CFC" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="28" y1="99" x2="64" y2="99" stroke="#7C5CFC" strokeWidth="2.5" strokeLinecap="round" />

        {/* Front Headlight / Bumper Housing */}
        <rect x="220" y="76" width="14" height="16" rx="4" fill="#1A1A1A" />
        <circle cx="228" cy="84" r="3.5" fill="#FFE866" />
        <rect x="224" y="100" width="12" height="14" rx="3" fill="#1A1A1A" />

        {/* Rear Fender (Neon Lime) */}
        <path
          d="M28 132 C 32 108, 72 108, 76 132 Z"
          fill="#D6F56B"
          stroke="#1A1A1A"
          strokeWidth="2.5"
        />

        {/* Front Fender (Yellow/Charcoal) */}
        <path
          d="M196 132 C 200 108, 238 108, 242 132 Z"
          fill="#FFE866"
          stroke="#1A1A1A"
          strokeWidth="2.5"
        />

        {/* Rear Wheel */}
        <circle cx="52" cy="134" r="20" fill="#1A1A1A" />
        <circle cx="52" cy="134" r="11" fill="#C5C2B8" stroke="#1A1A1A" strokeWidth="2" />
        <circle cx="52" cy="134" r="4.5" fill="#1A1A1A" />

        {/* Front Wheel */}
        <circle cx="218" cy="134" r="20" fill="#1A1A1A" />
        <circle cx="218" cy="134" r="11" fill="#C5C2B8" stroke="#1A1A1A" strokeWidth="2" />
        <circle cx="218" cy="134" r="4.5" fill="#1A1A1A" />
      </g>
    </svg>
  );
}

export function BrandLogo({ darkText = true }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center border-2 border-[#1A1A1A] shadow-[2px_2px_0px_#1A1A1A]"
        style={{ backgroundColor: COLORS.neonLime }}
      >
        <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
          <path
            d="M5 16C5 10.5 8.5 7 14 7H18.5L21 15H5V16Z"
            fill="#7C5CFC"
            stroke="#1A1A1A"
            strokeWidth="2"
          />
          <rect x="4" y="15" width="19" height="5.5" rx="2.5" fill="#FFE866" stroke="#1A1A1A" strokeWidth="2" />
          <circle cx="8.5" cy="22" r="2.5" fill="#1A1A1A" />
          <circle cx="19.5" cy="22" r="2.5" fill="#1A1A1A" />
          <rect x="19" y="5" width="5" height="3.5" rx="1" fill="#F4C3D4" stroke="#1A1A1A" strokeWidth="1.5" />
        </svg>
      </div>
      <div className="flex flex-col leading-none text-left">
        <span
          className={`font-display font-extrabold text-xl tracking-tight ${
            darkText ? 'text-[#1A1A1A]' : 'text-white'
          }`}
        >
          Ride<span style={{ color: darkText ? COLORS.vibrantPurple : COLORS.neonLime }}>Sync</span>
        </span>
        <span
          className={`text-[10px] font-bold uppercase tracking-widest mt-0.5 ${
            darkText ? 'text-[#1A1A1A]/60' : 'text-white/70'
          }`}
        >
          Campus Auto Pool
        </span>
      </div>
    </div>
  );
}

export function RouteVisualizer({ pickup, destination, compact = false, dark = false }) {
  return (
    <div className={`w-full ${compact ? 'py-0.5' : 'py-1.5'}`}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-2">
        <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 border-2 border-[#1A1A1A] mt-0.5 sm:mt-0"
            style={{ backgroundColor: COLORS.neonLime }}
          >
            <div className="w-2.5 h-2.5 rounded-full bg-[#1A1A1A]" />
          </div>
          <div className="min-w-0">
            <p
              className={`text-[10px] font-bold uppercase tracking-wider ${
                dark ? 'text-white/60' : 'text-[#1A1A1A]/55'
              }`}
            >
              Pickup
            </p>
            <p
              className={`font-bold break-words ${compact ? 'text-sm' : 'text-base'} ${
                dark ? 'text-white' : 'text-[#1A1A1A]'
              }`}
            >
              {pickup || 'Select Pickup'}
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center justify-center px-1 shrink-0 w-16 md:w-20">
          <svg viewBox="0 0 96 24" className="w-full h-6 overflow-visible">
            <line
              x1="4"
              y1="12"
              x2="92"
              y2="12"
              stroke={dark ? '#A5D8FF' : '#7C5CFC'}
              strokeWidth="2.5"
              strokeDasharray="4 4"
              strokeLinecap="round"
            />
            <circle cx="48" cy="12" r="9" fill="#7C5CFC" stroke="#1A1A1A" strokeWidth="1.5" />
            <path
              d="M44 12H52M52 12L49 9M52 12L49 15"
              stroke="#FFFFFF"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="flex sm:hidden items-center pl-3">
          <div
            className="h-4 border-l-2 border-dashed"
            style={{ borderColor: dark ? '#A5D8FF' : '#7C5CFC' }}
          />
        </div>

        <div className="flex items-start sm:items-center sm:justify-end gap-2 min-w-0 flex-1 sm:text-right">
          <div
            className="sm:order-2 w-7 h-7 rounded-full flex items-center justify-center shrink-0 border-2 border-[#1A1A1A] mt-0.5 sm:mt-0"
            style={{ backgroundColor: COLORS.pastelPink }}
          >
            <MapPin className="w-3.5 h-3.5 text-[#1A1A1A]" strokeWidth={2.5} />
          </div>
          <div className="min-w-0 sm:order-1">
            <p
              className={`text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${
                dark ? 'text-white/60' : 'text-[#1A1A1A]/55'
              }`}
            >
              Drop-off
            </p>
            <p
              className={`font-bold break-words ${compact ? 'text-sm' : 'text-base'} ${
                dark ? 'text-white' : 'text-[#1A1A1A]'
              }`}
            >
              {destination || 'Select Drop-off'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function EmptyStateGraphic({ title, subtitle, actionLabel, onAction, actionTo }) {
  return (
    <div className="bg-white border-2 border-[#1A1A1A] rounded-3xl p-8 sm:p-10 text-center shadow-[4px_4px_0px_#1A1A1A] max-w-lg mx-auto my-4">
      <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-[#F6F6F8] border-2 border-[#1A1A1A] flex items-center justify-center">
        <svg width="48" height="48" viewBox="0 0 64 64" fill="none">
          <path d="M10 46H54" stroke="#1A1A1A" strokeWidth="3" strokeLinecap="round" strokeDasharray="5 5" />
          <path d="M18 36C18 24 24 18 34 18H42L46 36H18Z" fill="#A5D8FF" stroke="#1A1A1A" strokeWidth="2.5" />
          <rect x="15" y="34" width="34" height="9" rx="4" fill="#FFE866" stroke="#1A1A1A" strokeWidth="2.5" />
          <circle cx="23" cy="45" r="4" fill="#1A1A1A" />
          <circle cx="43" cy="45" r="4" fill="#1A1A1A" />
          <circle cx="48" cy="14" r="6" fill="#F4C3D4" stroke="#1A1A1A" strokeWidth="2" />
        </svg>
      </div>
      <h3 className="text-xl font-extrabold text-[#1A1A1A] mb-1.5">{title}</h3>
      <p className="text-sm text-[#1A1A1A]/70 mb-5 leading-relaxed">{subtitle}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-extrabold text-sm text-[#1A1A1A] border-2 border-[#1A1A1A] shadow-[3px_3px_0px_#1A1A1A] hover:translate-x-[1px] hover:translate-y-[1px] transition-all cursor-pointer"
          style={{ backgroundColor: COLORS.neonLime }}
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}
