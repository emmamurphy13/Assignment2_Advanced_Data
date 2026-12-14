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

/**
 * State map colors: the same three blues on both views, darkest where the
 * builders build the most and where construction pay is lowest.
 */
const STATE_BLUES = ['#84b9f3', '#2370cd', '#0e3d7e'];

/** State map: national builder homes for sale per 100,000 residents. */
export const STATE_HOMES_BINS = [
  { max: 5, color: STATE_BLUES[0], label: 'Under 5' },
  { max: 15, color: STATE_BLUES[1], label: '5 to 15' },
  { max: Infinity, color: STATE_BLUES[2], label: '15 or more' },
];

/** State map: construction workers' median yearly pay (darker = lower pay). */
export const STATE_PAY_BINS = [
  { max: 50000, color: STATE_BLUES[2], label: 'Under $50,000' },
  { max: 60000, color: STATE_BLUES[1], label: '$50,000 to $60,000' },
  { max: Infinity, color: STATE_BLUES[0], label: '$60,000 or more' },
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
