/**
 * format.js — Small helpers for turning numbers into the words the story uses.
 * Shared by the page and the Data components (CountyCard, charts).
 */

/** Builder codes used in the data files, with the names readers see. */
export const BUILDER_NAMES = {
  drh: 'D.R. Horton',
  len: 'Lennar',
  toll: 'Toll Brothers',
};

/** Colors for new-vs-existing price bins (blue = cheaper, red = pricier, gray = about the same). */
export const RATIO_BINS = [
  { max: 0.8, color: '#1757ac', label: '20%+ cheaper' },
  { max: 0.95, color: '#6aabf1', label: '5–20% cheaper' },
  { max: 1.05, color: '#bdbdbd', label: 'About the same' },
  { max: 1.2, color: '#f08a8a', label: '5–20% pricier' },
  { max: Infinity, color: '#c62f30', label: '20%+ pricier' },
];

/** State map: national builder homes for sale per 100,000 residents (gray = none, blue = more). */
export const STATE_HOMES_BINS = [
  { max: 0.05, color: '#e3e3e3', label: 'None' },
  { max: 5, color: '#84b9f3', label: 'Under 5' },
  { max: 10, color: '#519ced', label: '5 to 10' },
  { max: 15, color: '#2370cd', label: '10 to 15' },
  { max: Infinity, color: '#0e3d7e', label: '15 or more' },
];

/**
 * State map: construction workers' median yearly pay. Darker orange = lower
 * pay, so the darkest states on both views are the ones that matter most
 * to builders (the most homes, the cheapest labor).
 */
export const STATE_PAY_BINS = [
  { max: 50000, color: '#6b2907', label: 'Under $50,000' },
  { max: 55000, color: '#a03f0f', label: '$50,000 to $55,000' },
  { max: 60000, color: '#cf5418', label: '$55,000 to $60,000' },
  { max: 65000, color: '#ec7a3a', label: '$60,000 to $65,000' },
  { max: Infinity, color: '#f4a06c', label: '$65,000 or more' },
];

/** The color for a new ÷ existing price ratio. */
export function ratioColor(ratio) {
  if (ratio == null || Number.isNaN(ratio)) return '#bdbdbd';
  return RATIO_BINS.find((bin) => ratio < bin.max).color;
}

/** "12% cheaper", "3% pricier" or "about the same" for a new ÷ existing ratio. */
export function ratioWords(ratio) {
  if (ratio == null || Number.isNaN(ratio)) return 'no comparison';
  const pct = Math.round((ratio - 1) * 100);
  if (pct === 0) return 'about the same';
  return pct < 0 ? `${-pct}% cheaper` : `${pct}% pricier`;
}

/** "$1,234" (rounded to whole dollars), or an en dash when missing. */
export function dollars(value) {
  if (value == null || Number.isNaN(value)) return '–';
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

/** "1,234" with thousands separators, or an en dash when missing. */
export function count(value) {
  if (value == null || Number.isNaN(value)) return '–';
  return Math.round(value).toLocaleString('en-US');
}

/** "+5%" / "−12%" with a sign, or an en dash when missing. */
export function signedPct(value) {
  if (value == null || Number.isNaN(value)) return '–';
  const rounded = Math.round(value);
  if (rounded === 0) return '0%';
  return rounded > 0 ? `+${rounded}%` : `−${-rounded}%`;
}

/**
 * AP-style dates: "Dec. 8, 2026" from "2026-12-08", and "November 2026"
 * from "2026-11" (AP spells the month out when there's no day).
 */
export function apDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const short = [
    'Jan.',
    'Feb.',
    'March',
    'April',
    'May',
    'June',
    'July',
    'Aug.',
    'Sept.',
    'Oct.',
    'Nov.',
    'Dec.',
  ];
  const full = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  return d ? `${short[m - 1]} ${d}, ${y}` : `${full[m - 1]} ${y}`;
}
