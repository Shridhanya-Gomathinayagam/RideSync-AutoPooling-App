const STATUS_BG = {
  OPEN: '#D6F56B',
  ACCEPTED: '#D6F56B',
  FULL: '#C5C2B8',
  CLOSED: '#C5C2B8',
  PENDING: '#FFE866',
  CANCELLED: '#F4C3D4',
  REJECTED: '#F4C3D4',
  COMPLETED: '#A5D8FF',
  NOT_STARTED: '#F6F6F8',
  IN_PROGRESS: '#A5D8FF',
  JOURNEY_COMPLETED: '#D6F56B',
};

export default function StatusBadge({ status, label }) {
  const backgroundColor = STATUS_BG[status] || '#C5C2B8';
  return (
    <span
      style={{ backgroundColor }}
      className="inline-flex items-center rounded-full border-2 border-[#1A1A1A] px-3 py-0.5 text-xs font-extrabold text-[#1A1A1A]"
    >
      {label || status}
    </span>
  );
}
