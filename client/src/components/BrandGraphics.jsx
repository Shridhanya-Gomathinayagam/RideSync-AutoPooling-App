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
      viewBox="0 0 420 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="RideSync Indian Auto-Rickshaw Illustration"
    >
      <path
        d="M28 210 C 80 40, 340 40, 392 210"
        stroke={variant === 'hero' ? '#7C5CFC' : '#C5C2B8'}
        strokeWidth="2.5"
        strokeDasharray="7 7"
        opacity="0.55"
      />
      <g transform="translate(52, 128)">
        <circle cx="14" cy="14" r="14" fill="#D6F56B" stroke="#1A1A1A" strokeWidth="2" />
        <circle cx="14" cy="14" r="5" fill="#1A1A1A" />
      </g>
      <g transform="translate(340, 128)">
        <circle cx="14" cy="14" r="14" fill="#FFE866" stroke="#1A1A1A" strokeWidth="2" />
        <path
          d="M14 7L16.2 11.5L21 12.2L17.5 15.6L18.3 20.4L14 18.1L9.7 20.4L10.5 15.6L7 12.2L11.8 11.5L14 7Z"
          fill="#1A1A1A"
        />
      </g>
      <rect x="20" y="216" width="380" height="14" rx="7" fill="#1A1A1A" />
      <line
        x1="44"
        y1="223"
        x2="376"
        y2="223"
        stroke="#FFE866"
        strokeWidth="2.5"
        strokeDasharray="16 12"
        strokeLinecap="round"
      />
      <line x1="28" y1="150" x2="62" y2="150" stroke="#D6F56B" strokeWidth="3" strokeLinecap="round" />
      <line x1="16" y1="168" x2="54" y2="168" stroke="#A5D8FF" strokeWidth="3" strokeLinecap="round" />
      <line x1="36" y1="186" x2="66" y2="186" stroke="#F4C3D4" strokeWidth="3" strokeLinecap="round" />

      <g transform="translate(76, 46)">
        <path
          d="M36 92 C 36 42, 76 22, 134 22 L 182 22 C 194 22, 202 30, 204 42 L 212 92 Z"
          fill="#1A1A1A"
          stroke="#1A1A1A"
          strokeWidth="3"
        />
        <path d="M84 25 C 76 48, 74 70, 74 92" stroke="#7C5CFC" strokeWidth="2.5" />
        <path d="M136 22 C 132 48, 130 70, 130 92" stroke="#7C5CFC" strokeWidth="2.5" />
        <path
          d="M66 92 L 74 44 C 76 36, 84 32, 94 32 L 166 32 C 174 32, 180 38, 182 46 L 188 92 Z"
          fill="#A5D8FF"
          stroke="#1A1A1A"
          strokeWidth="2.5"
        />
        <circle cx="105" cy="57" r="11" fill="#F4C3D4" stroke="#1A1A1A" strokeWidth="2" />
        <path d="M88 91 C 88 76, 122 76, 122 91" fill="#7C5CFC" stroke="#1A1A1A" strokeWidth="2" />
        <circle cx="148" cy="55" r="11.5" fill="#FFE866" stroke="#1A1A1A" strokeWidth="2" />
        <path d="M130 91 C 130 75, 166 75, 166 91" fill="#D6F56B" stroke="#1A1A1A" strokeWidth="2" />
        <path
          d="M28 118 C 28 100, 38 92, 56 92 L 212 92 L 228 124 C 232 132, 226 144, 214 144 L 40 144 C 30 144, 28 134, 28 118 Z"
          fill="#D6F56B"
          stroke="#1A1A1A"
          strokeWidth="3"
        />
        <rect x="30" y="106" width="188" height="14" fill="#FFE866" stroke="#1A1A1A" strokeWidth="2" />
        <rect x="44" y="109" width="18" height="8" rx="2" fill="#1A1A1A" />
        <rect x="70" y="109" width="18" height="8" rx="2" fill="#1A1A1A" />
        <rect x="96" y="109" width="18" height="8" rx="2" fill="#1A1A1A" />
        <rect x="122" y="109" width="18" height="8" rx="2" fill="#1A1A1A" />
        <rect x="148" y="109" width="18" height="8" rx="2" fill="#1A1A1A" />
        <g transform="translate(194, 48)">
          <rect x="0" y="14" width="4" height="30" fill="#1A1A1A" />
          <rect x="2" y="0" width="28" height="16" rx="4" fill="#F4C3D4" stroke="#1A1A1A" strokeWidth="2" />
          <circle cx="16" cy="8" r="3" fill="#1A1A1A" />
        </g>
        <path
          d="M188 32 L 218 32 L 234 92 L 204 92 Z"
          fill="#FFFFFF"
          fillOpacity="0.85"
          stroke="#1A1A1A"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <line x1="205" y1="42" x2="216" y2="82" stroke="#A5D8FF" strokeWidth="3" strokeLinecap="round" />
        <circle cx="233" cy="112" r="9" fill="#FFE866" stroke="#1A1A1A" strokeWidth="2.5" />
        <path
          d="M214 144 C 218 122, 248 122, 254 146"
          fill="#7C5CFC"
          stroke="#1A1A1A"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path d="M44 144 C 48 118, 92 118, 96 144" fill="#1A1A1A" />
        <circle cx="70" cy="150" r="22" fill="#1A1A1A" />
        <circle cx="70" cy="150" r="11" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2" />
        <circle cx="70" cy="150" r="4" fill="#7C5CFC" />
        <circle cx="232" cy="150" r="21" fill="#1A1A1A" />
        <circle cx="232" cy="150" r="10.5" fill="#FFFFFF" stroke="#1A1A1A" strokeWidth="2" />
        <circle cx="232" cy="150" r="4" fill="#D6F56B" />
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
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 border-2 border-[#1A1A1A]"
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
              className={`font-bold truncate ${compact ? 'text-sm' : 'text-base'} ${
                dark ? 'text-white' : 'text-[#1A1A1A]'
              }`}
            >
              {pickup || 'Select Pickup'}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-center px-1 shrink-0 w-14 sm:w-20">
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

        <div className="flex items-center justify-end gap-2 min-w-0 flex-1 text-right">
          <div className="min-w-0">
            <p
              className={`text-[10px] font-bold uppercase tracking-wider ${
                dark ? 'text-white/60' : 'text-[#1A1A1A]/55'
              }`}
            >
              Drop-off
            </p>
            <p
              className={`font-bold truncate ${compact ? 'text-sm' : 'text-base'} ${
                dark ? 'text-white' : 'text-[#1A1A1A]'
              }`}
            >
              {destination || 'Select Drop-off'}
            </p>
          </div>
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 border-2 border-[#1A1A1A]"
            style={{ backgroundColor: COLORS.pastelPink }}
          >
            <MapPin className="w-3.5 h-3.5 text-[#1A1A1A]" strokeWidth={2.5} />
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
