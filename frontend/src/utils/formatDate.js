import { useAdminMockStore } from '../store/adminMockStore';

export const DATE_FORMAT_OPTIONS = [
  { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY', example: '24/12/2026' },
  { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY', example: '12/24/2026' },
  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD', example: '2026-12-24' },
  { value: 'DD-MM-YYYY', label: 'DD-MM-YYYY', example: '24-12-2026' },
  { value: 'DD MMM YYYY', label: 'DD MMM YYYY', example: '24 Dec 2026' },
  { value: 'MMM DD, YYYY', label: 'MMM DD, YYYY', example: 'Dec 24, 2026' },
];

export const TIME_FORMAT_OPTIONS = [
  { value: '12h', label: '12-Hour (AM/PM)', example: '11:50 PM' },
  { value: '24h', label: '24-Hour', example: '23:50' },
];

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function pad2(n) {
  return String(n).padStart(2, '0');
}

function toDateObj(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function getConfiguredDateFormat() {
  try {
    return useAdminMockStore.getState()?.generalSettings?.dateFormat || 'DD/MM/YYYY';
  } catch {
    return 'DD/MM/YYYY';
  }
}

export function getConfiguredTimeFormat() {
  try {
    return useAdminMockStore.getState()?.generalSettings?.timeFormat || '12h';
  } catch {
    return '12h';
  }
}

export function formatDate(value, patternOverride) {
  const d = toDateObj(value);
  if (!d) return '';
  const pattern = patternOverride || getConfiguredDateFormat();
  const dd = pad2(d.getDate());
  const mm = pad2(d.getMonth() + 1);
  const mmm = MONTHS_SHORT[d.getMonth()];
  const yyyy = String(d.getFullYear());

  switch (pattern) {
    case 'MM/DD/YYYY':
      return `${mm}/${dd}/${yyyy}`;
    case 'YYYY-MM-DD':
      return `${yyyy}-${mm}-${dd}`;
    case 'DD-MM-YYYY':
      return `${dd}-${mm}-${yyyy}`;
    case 'DD MMM YYYY':
      return `${dd} ${mmm} ${yyyy}`;
    case 'MMM DD, YYYY':
      return `${mmm} ${dd}, ${yyyy}`;
    case 'DD/MM/YYYY':
    default:
      return `${dd}/${mm}/${yyyy}`;
  }
}

export function formatTime(value, timeFormatOverride) {
  const d = toDateObj(value);
  if (!d) return '';
  const tf = timeFormatOverride || getConfiguredTimeFormat();
  const mins = pad2(d.getMinutes());
  if (tf === '24h') {
    return `${pad2(d.getHours())}:${mins}`;
  }
  const h24 = d.getHours();
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${h12}:${mins} ${period}`;
}

export function formatDateTime(value, datePatternOverride, timeFormatOverride) {
  const d = toDateObj(value);
  if (!d) return '';
  return `${formatDate(d, datePatternOverride)}, ${formatTime(d, timeFormatOverride)}`;
}

export function useDateFormat() {
  const dateFormat = useAdminMockStore((s) => s.generalSettings?.dateFormat || 'DD/MM/YYYY');
  const timeFormat = useAdminMockStore((s) => s.generalSettings?.timeFormat || '12h');
  return {
    dateFormat,
    timeFormat,
    formatDate: (v) => formatDate(v, dateFormat),
    formatTime: (v) => formatTime(v, timeFormat),
    formatDateTime: (v) => formatDateTime(v, dateFormat, timeFormat),
  };
}
