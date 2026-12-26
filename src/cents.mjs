// Strict integer-cent BigInt money arithmetic for Payments Canada Standard 005.
// Zero floating-point drift across 10-digit item amounts and 14-digit Z-trailer totals.

export const MAX_ITEM_CENTS = 9999999999n; // $99,999,999.99 (10 digits)
export const MAX_TRAILER_CENTS = 99999999999999n; // 14 digits

export function parseDollarsToCents(raw) {
  if (typeof raw === 'bigint') return raw;
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) throw new Error(`Invalid numeric amount: ${raw}`);
    raw = raw.toFixed(2);
  }
  const s = String(raw ?? '').trim().replace(/^\$/, '').replace(/,/g, '').trim();
  if (!s) return 0n;
  if (!/^-?\d+(?:\.\d{1,2})?$/.test(s)) {
    throw new Error(`Invalid dollar amount "${raw}" (expected up to 2 decimals)`);
  }
  const neg = s.startsWith('-');
  const body = neg ? s.slice(1) : s;
  const [whole, frac = ''] = body.split('.');
  const cents = BigInt(whole) * 100n + BigInt(frac.padEnd(2, '0'));
  return neg ? -cents : cents;
}

export function parseCentsFixed(slice) {
  const s = String(slice ?? '');
  if (!/^\d+$/.test(s)) return null;
  return BigInt(s);
}

export function formatCentsFixed(cents, width) {
  const val = typeof cents === 'bigint' ? cents : BigInt(cents);
  if (val < 0n) throw new Error(`Negative amount not allowed in CPA 005 fixed field: ${val}`);
  const str = val.toString();
  if (str.length > width) {
    throw new Error(`Amount ${str} exceeds ${width}-digit CPA 005 field width`);
  }
  return str.padStart(width, '0');
}

export function formatCents(cents, currency = '') {
  const val = typeof cents === 'bigint' ? cents : BigInt(cents || 0);
  const neg = val < 0n;
  const abs = neg ? -val : val;
  const dollars = abs / 100n;
  const rem = (abs % 100n).toString().padStart(2, '0');
  const withCommas = dollars.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const prefix = neg ? '-$' : '$';
  return currency ? `${prefix}${withCommas}.${rem} ${currency}` : `${prefix}${withCommas}.${rem}`;
}

export function formatCentsPlain(cents) {
  const val = typeof cents === 'bigint' ? cents : BigInt(cents || 0);
  const neg = val < 0n;
  const abs = neg ? -val : val;
  const dollars = abs / 100n;
  const rem = (abs % 100n).toString().padStart(2, '0');
  return `${neg ? '-' : ''}${dollars.toString()}.${rem}`;
}
