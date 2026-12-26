// Payments Canada Standard 005 Julian date utilities (0YYDDD format).

export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInYear(year) {
  return isLeapYear(year) ? 366 : 365;
}

export function isValidJulian(val) {
  const s = String(val ?? '');
  if (!/^0\d{5}$/.test(s)) return false;
  const yy = Number(s.slice(1, 3));
  const ddd = Number(s.slice(3, 6));
  const year = 2000 + yy;
  return ddd >= 1 && ddd <= daysInYear(year);
}

export function isoToJulian(isoOrJulian) {
  const s = String(isoOrJulian ?? '').trim();
  if (/^0\d{5}$/.test(s)) {
    if (!isValidJulian(s)) throw new Error(`Invalid CPA 005 Julian date: ${s}`);
    return s;
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) throw new Error(`Invalid date "${isoOrJulian}" (expected YYYY-MM-DD or 0YYDDD)`);
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (year < 2000 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 31) {
    throw new Error(`Date out of CPA 005 range (2000-2099): ${isoOrJulian}`);
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) {
    throw new Error(`Non-existent calendar date: ${isoOrJulian}`);
  }
  const jan1 = Date.UTC(year, 0, 1);
  const ddd = Math.floor((dt.getTime() - jan1) / 86400000) + 1;
  const yy = String(year % 100).padStart(2, '0');
  return `0${yy}${String(ddd).padStart(3, '0')}`;
}

export function julianToIso(julian) {
  if (!isValidJulian(julian)) return '';
  const year = 2000 + Number(julian.slice(1, 3));
  const ddd = Number(julian.slice(3, 6));
  const dt = new Date(Date.UTC(year, 0, ddd));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayIsoUtc() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
