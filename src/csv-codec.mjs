// Bidirectional CSV codec for Canadian CPA 005 batches.
// Reverse export includes UTF-8 BOM and strict Excel formula-injection neutralization.

import { formatCentsPlain } from './cents.mjs';
import { normalizeDirection, resolveTransactionRouting } from './cpa005-spec.mjs';

const HEADER_ALIASES = {
  direction: ['direction', 'type', 'record_type', 'cd', 'credit_debit'],
  cpaCode: ['cpa_code', 'transaction_code', 'transaction_type', 'tx_code', 'code'],
  amount: ['amount', 'amount_cad', 'amount_dollars', 'payment_amount'],
  dueDate: ['due_date', 'payment_date', 'value_date', 'funds_date', 'date'],
  institutionIdNumber: ['institution_id_number', 'routing_number', 'routing', 'cpa_routing'],
  institutionId: ['institution_id', 'bank_id', 'fi_number', 'institution', 'bank_code'],
  transitNumber: ['transit_number', 'branch_transit', 'transit', 'branch'],
  accountNumber: ['account_number', 'account', 'bank_account', 'acct'],
  customerName: ['customer_name', 'payee_name', 'payor_name', 'name', 'recipient'],
  crossReference: ['cross_reference', 'cross_reference_number', 'reference', 'invoice', 'ref'],
  sundryInfo: ['sundry_info', 'sundry', 'memo', 'notes', 'description']
};

export function sanitizeCsvCell(val) {
  const s = String(val ?? '');
  if (!s) return '';
  const ch = s[0];
  if (ch === '=' || ch === '+' || ch === '@' || ch === '\t' || ch === '\r') {
    return `'${s}`;
  }
  if (ch === '-' && !/^-\d+(?:\.\d+)?$/.test(s)) {
    return `'${s}`;
  }
  return s;
}

export function escapeCsvCell(val) {
  const safe = sanitizeCsvCell(val);
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function parseCsvRows(text) {
  const clean = String(text ?? '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

function normalizeHeader(h) {
  return String(h ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

export function parseEftCsv(csvText) {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    throw new Error('CSV must include a header row and at least one payment row.');
  }
  const headers = rows[0].map(normalizeHeader);
  const colIndex = {};
  for (const [key, aliases] of Object.entries(HEADER_ALIASES)) {
    const idx = headers.findIndex((h) => aliases.includes(h));
    if (idx !== -1) colIndex[key] = idx;
  }
  const required = ['direction', 'amount', 'dueDate', 'accountNumber', 'customerName'];
  const missing = required.filter((k) => colIndex[k] === undefined);
  if (missing.length) {
    throw new Error(`Missing required CSV columns: ${missing.join(', ')}`);
  }
  if (colIndex.institutionIdNumber === undefined && (colIndex.institutionId === undefined || colIndex.transitNumber === undefined)) {
    throw new Error('CSV must include either routing_number (0IIITTTTT) or institution_id + transit_number.');
  }

  const items = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const rowNum = i + 1;
    const get = (k, def = '') => (colIndex[k] !== undefined ? String(r[colIndex[k]] ?? '').trim() : def);
    const direction = normalizeDirection(get('direction', ''), rowNum);
    const item = {
      rowNum,
      direction,
      cpaCode: get('cpaCode', direction === 'D' ? '430' : '200'),
      amount: get('amount'),
      dueDate: get('dueDate'),
      institutionIdNumber: get('institutionIdNumber'),
      institutionId: get('institutionId'),
      transitNumber: get('transitNumber'),
      accountNumber: get('accountNumber'),
      customerName: get('customerName'),
      crossReference: get('crossReference'),
      sundryInfo: get('sundryInfo')
    };
    resolveTransactionRouting(item);
    items.push(item);
  }
  return items;
}

export function exportParsedToSafeCsv(parsed) {
  const header = [
    'record_num', 'segment_num', 'direction', 'cpa_code', 'amount', 'currency',
    'due_date_iso', 'due_date_julian', 'routing_0iiittttt', 'institution_id',
    'transit_number', 'institution_name', 'account_number', 'customer_name',
    'originator_short_name', 'originator_long_name', 'cross_reference', 'sundry_info'
  ];
  const currency = parsed.header ? parsed.header.currencyCode : 'CAD';
  const lines = [header.join(',')];
  for (const tx of parsed.transactions) {
    const amt = tx.amountCents !== null ? formatCentsPlain(tx.amountCents) : '';
    const row = [
      tx.recordNum, tx.segmentNum, tx.direction, tx.transactionType, amt, currency,
      tx.dueDateIso, tx.dueDateJulian, tx.institutionIdNumber, tx.institutionId,
      tx.transitNumber, tx.institutionName, tx.accountNumber, tx.customerName,
      tx.originatorShortName, tx.originatorLongName, tx.crossReferenceNumber, tx.sundryInfo
    ];
    lines.push(row.map(escapeCsvCell).join(','));
  }
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

export const SAMPLE_TEMPLATE_CSV = [
  'direction,cpa_code,amount,due_date,institution_id,transit_number,account_number,customer_name,cross_reference,sundry_info',
  'C,200,2450.75,2026-12-30,003,12345,1004567,CLAIRE TREMBLAY,EMP-1001,DEC PAYROLL',
  'C,450,1890.00,2026-12-30,004,54321,2008811,MAPLE RIDGE SUPPLY INC,INV-2026-88,NET 30',
  'D,430,1650.00,2027-01-02,001,23456,3007722,HARBOUR VIEW TENANT 4B,LEASE-4B,JAN RENT PAD',
  'C,200,3120.40,2026-12-30,002,34567,4009911,LIAM PATEL,EMP-1002,DEC PAYROLL',
  'D,430,2100.00,2027-01-02,010,45678,5006633,CEDAR LANE UNIT 12,LEASE-12,JAN RENT PAD',
  'C,460,4280.55,2026-12-30,815,67890,6005544,ATELIER SAINT LAURENT INC,PO-88412,SUPPLIER AP'
].join('\r\n') + '\r\n';
