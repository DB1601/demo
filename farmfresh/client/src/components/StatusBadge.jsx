const STATUS_CONFIG = {
  pending:    { label: 'Pending',    color: 'badge-yellow', dot: 'bg-yellow-400' },
  confirmed:  { label: 'Confirmed',  color: 'badge-blue',   dot: 'bg-blue-400' },
  preparing:  { label: 'Preparing',  color: 'badge-blue',   dot: 'bg-blue-400' },
  ready:      { label: 'Ready',      color: 'badge-green',  dot: 'bg-primary-400' },
  picked:     { label: 'Picked Up',  color: 'badge-orange', dot: 'bg-accent-400' },
  in_transit: { label: 'In Transit', color: 'badge-orange', dot: 'bg-accent-400' },
  delivered:  { label: 'Delivered',  color: 'badge-green',  dot: 'bg-primary-400' },
  cancelled:  { label: 'Cancelled',  color: 'badge-red',    dot: 'bg-red-400' },
  expired:    { label: 'Expired',    color: 'badge-gray',   dot: 'bg-surface-400' },
  active:     { label: 'Active',     color: 'badge-green',  dot: 'bg-primary-400' },
  unlocked:   { label: 'Unlocked 🔓', color: 'badge-purple', dot: 'bg-purple-400' },
  paid:       { label: 'Paid',       color: 'badge-green',  dot: 'bg-primary-400' },
  unpaid:     { label: 'Unpaid',     color: 'badge-yellow', dot: 'bg-yellow-400' },
  failed:     { label: 'Failed',     color: 'badge-red',    dot: 'bg-red-400' },
};

export default function StatusBadge({ status, size = 'sm' }) {
  const config = STATUS_CONFIG[status] || { label: status, color: 'badge-gray', dot: 'bg-surface-400' };
  return (
    <span className={config.color}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot} inline-block`} />
      {config.label}
    </span>
  );
}
