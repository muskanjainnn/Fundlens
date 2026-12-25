const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrPreciseFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

const inrNavFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

export function formatINR(value: number | null | undefined, compact = false): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'Not Available';
  }
  if (compact) {
    const abs = Math.abs(value);
    const sign = value < 0 ? '-' : '';
    if (abs >= 1e7) {
      return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
    }
    if (abs >= 1e5) {
      return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
    }
  }
  return inrFormatter.format(Math.round(value));
}

export function formatINRExact(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'Not Available';
  }
  return inrPreciseFormatter.format(value);
}

export function formatNav(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'Not Available';
  }
  return `₹${inrNavFormatter.format(value)}`;
}

export function formatPercent(
  value: number | null | undefined,
  options: { showPlus?: boolean; decimals?: number } = {}
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'Not Available';
  }
  const { showPlus = true, decimals = 2 } = options;
  const prefix = showPlus && value > 0 ? '+' : '';
  return `${prefix}${value.toFixed(decimals)}%`;
}

export function formatRatio(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'Not Available';
  }
  return value.toFixed(decimals);
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatDisplayDate(dateStr: string | null | undefined): string {
  if (!dateStr) return 'Not Available';
  // Accepts DD-MM-YYYY or YYYY-MM-DD or ISO
  if (/^\d{2}-\d{2}-\d{4}$/.test(dateStr)) {
    const [dd, mm, yyyy] = dateStr.split('-').map(Number);
    const month = MONTH_NAMES[mm - 1];
    if (month) return `${dd.toString().padStart(2, '0')} ${month} ${yyyy}`;
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
    const [yyyy, mm, dd] = dateStr.slice(0, 10).split('-').map(Number);
    const month = MONTH_NAMES[mm - 1];
    if (month) return `${dd.toString().padStart(2, '0')} ${month} ${yyyy}`;
  }
  const d = new Date(dateStr);
  if (!Number.isNaN(d.getTime())) {
    return `${d.getDate().toString().padStart(2, '0')} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
  }
  return dateStr;
}

export function formatTimestamp(isoStr: string | null | undefined): string {
  if (!isoStr) return 'Not Available';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return 'Not Available';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatIndianNumber(num: number): string {
  return new Intl.NumberFormat('en-IN').format(num);
}
