export function formatCurrency(amount) {
  const val = Number(amount) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(val);
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatRelativeTime(iso) {
  if (!iso) return 'Just now';
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function getOrderStatusStyle(status) {
  switch (status) {
    case 'Pending':
      return { text: 'text-amber-700', dot: 'bg-amber-500' };
    case 'Confirmed':
      return { text: 'text-sky-700', dot: 'bg-sky-500' };
    case 'Preparing':
      return { text: 'text-[#EA580C]', dot: 'bg-[#EA580C]' };
    case 'Ready':
      return { text: 'text-emerald-700', dot: 'bg-emerald-600' };
    case 'Out for Delivery':
      return { text: 'text-indigo-700', dot: 'bg-indigo-600' };
    case 'Delivered':
      return { text: 'text-emerald-800', dot: 'bg-emerald-700' };
    case 'Cancelled':
      return { text: 'text-red-700', dot: 'bg-red-600' };
    default:
      return { text: 'text-zinc-700', dot: 'bg-zinc-500' };
  }
}

export function exportRowsToCsv(filename, rows) {
  if (!Array.isArray(rows) || rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const cell = String(row[h] ?? '').replace(/"/g, '""');
          return `"${cell}"`;
        })
        .join(',')
    ),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
