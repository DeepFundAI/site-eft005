// Payments Canada Standard 005 (CPA 005) 1,464-byte declarative layout specification.

export const RECORD_LENGTH = 1464;
export const LOGICAL_HEADER_LENGTH = 24;
export const SEGMENT_LENGTH = 240;
export const SEGMENTS_PER_RECORD = 6;
export const SEGMENT_STARTS_1BASED = [25, 265, 505, 745, 985, 1225];

export const RECORD_A_FIELDS = [
  { start: 1, end: 1, len: 1, type: 'AN', field: 'recordType', label: 'Record Type (A)' },
  { start: 2, end: 10, len: 9, type: 'N', field: 'logicalRecordCount', label: 'Logical Record Count (000000001)' },
  { start: 11, end: 20, len: 10, type: 'AN', field: 'originatorId', label: 'Originator ID' },
  { start: 21, end: 24, len: 4, type: 'N', field: 'fileCreationNumber', label: 'File Creation Number (FCN)' },
  { start: 25, end: 30, len: 6, type: 'N', field: 'creationDateJulian', label: 'Creation Date (0YYDDD)' },
  { start: 31, end: 35, len: 5, type: 'N', field: 'destinationDataCentre', label: 'Destination Data Centre' },
  { start: 36, end: 55, len: 20, type: 'AN', field: 'reservedCommArea', label: 'Reserved Comm Area' },
  { start: 56, end: 58, len: 3, type: 'AN', field: 'currencyCode', label: 'Currency Code (CAD/USD)' },
  { start: 59, end: 1464, len: 1406, type: 'AN', field: 'filler', label: 'Header Filler (1,406 spaces)' }
];

export const RECORD_CD_HEADER_FIELDS = [
  { start: 1, end: 1, len: 1, type: 'AN', field: 'recordType', label: 'Record Type (C/D)' },
  { start: 2, end: 10, len: 9, type: 'N', field: 'logicalRecordCount', label: 'Logical Record Count' },
  { start: 11, end: 20, len: 10, type: 'AN', field: 'originatorId', label: 'Originator ID' },
  { start: 21, end: 24, len: 4, type: 'N', field: 'fileCreationNumber', label: 'File Creation Number (FCN)' }
];

export const SEGMENT_240_FIELDS = [
  { start: 1, end: 3, len: 3, type: 'N', field: 'transactionType', label: 'CPA Transaction Code' },
  { start: 4, end: 13, len: 10, type: 'N', field: 'amountCents', label: 'Amount (10-digit cents)' },
  { start: 14, end: 19, len: 6, type: 'N', field: 'dueDateJulian', label: 'Due Date (0YYDDD)' },
  { start: 20, end: 28, len: 9, type: 'N', field: 'institutionIdNumber', label: 'Institution + Transit (0IIITTTTT)' },
  { start: 29, end: 40, len: 12, type: 'AN', field: 'accountNumber', label: 'Account Number' },
  { start: 41, end: 62, len: 22, type: 'N', field: 'itemTraceNumber', label: 'Item Trace Number' },
  { start: 63, end: 65, len: 3, type: 'N', field: 'storedTransactionType', label: 'Stored Transaction Type' },
  { start: 66, end: 80, len: 15, type: 'AN', field: 'originatorShortName', label: 'Originator Short Name' },
  { start: 81, end: 110, len: 30, type: 'AN', field: 'customerName', label: 'Payee / Payor Name' },
  { start: 111, end: 140, len: 30, type: 'AN', field: 'originatorLongName', label: 'Originator Long Name' },
  { start: 141, end: 150, len: 10, type: 'AN', field: 'originatingUserId', label: 'Originating Direct Clearer ID' },
  { start: 151, end: 169, len: 19, type: 'AN', field: 'crossReferenceNumber', label: 'Cross Reference Number' },
  { start: 170, end: 178, len: 9, type: 'N', field: 'returnsInstitutionId', label: 'Returns Routing (0IIITTTTT)' },
  { start: 179, end: 190, len: 12, type: 'AN', field: 'returnsAccountNumber', label: 'Returns Account Number' },
  { start: 191, end: 205, len: 15, type: 'AN', field: 'sundryInfo', label: 'Originator Sundry Info' },
  { start: 206, end: 227, len: 22, type: 'AN', field: 'fillerReserved22', label: 'Reserved Filler (22 spaces)' },
  { start: 228, end: 229, len: 2, type: 'AN', field: 'settlementCode', label: 'Originator Settlement Code' },
  { start: 230, end: 240, len: 11, type: 'N', field: 'invalidDataElementId', label: 'Invalid Data Element ID' }
];

export const RECORD_Z_FIELDS = [
  { start: 1, end: 1, len: 1, type: 'AN', field: 'recordType', label: 'Record Type (Z)' },
  { start: 2, end: 10, len: 9, type: 'N', field: 'logicalRecordCount', label: 'Total Logical Record Count' },
  { start: 11, end: 20, len: 10, type: 'AN', field: 'originatorId', label: 'Originator ID' },
  { start: 21, end: 24, len: 4, type: 'N', field: 'fileCreationNumber', label: 'File Creation Number (FCN)' },
  { start: 25, end: 38, len: 14, type: 'N', field: 'totalDebitValueCents', label: 'Total Debit Value (cents)' },
  { start: 39, end: 46, len: 8, type: 'N', field: 'totalDebitCount', label: 'Total Debit Count' },
  { start: 47, end: 60, len: 14, type: 'N', field: 'totalCreditValueCents', label: 'Total Credit Value (cents)' },
  { start: 61, end: 68, len: 8, type: 'N', field: 'totalCreditCount', label: 'Total Credit Count' },
  { start: 69, end: 82, len: 14, type: 'N', field: 'totalErrorCorrectionEValueCents', label: 'Total Error Corr E Value' },
  { start: 83, end: 90, len: 8, type: 'N', field: 'totalErrorCorrectionECount', label: 'Total Error Corr E Count' },
  { start: 91, end: 104, len: 14, type: 'N', field: 'totalErrorCorrectionFValueCents', label: 'Total Error Corr F Value' },
  { start: 105, end: 112, len: 8, type: 'N', field: 'totalErrorCorrectionFCount', label: 'Total Error Corr F Count' },
  { start: 113, end: 1464, len: 1352, type: 'AN', field: 'filler', label: 'Trailer Filler (1,352 spaces)' }
];

export const CANADIAN_INSTITUTIONS = [
  { id: '001', short: 'BMO', name: 'Bank of Montreal (BMO)', sampleDataCentre: '00100' },
  { id: '002', short: 'Scotiabank', name: 'Bank of Nova Scotia (Scotiabank)', sampleDataCentre: '00200' },
  { id: '003', short: 'RBC', name: 'Royal Bank of Canada (RBC)', sampleDataCentre: '00300' },
  { id: '004', short: 'TD', name: 'Toronto-Dominion Bank (TD)', sampleDataCentre: '00400' },
  { id: '006', short: 'NBC', name: 'National Bank of Canada', sampleDataCentre: '00600' },
  { id: '010', short: 'CIBC', name: 'Canadian Imperial Bank of Commerce (CIBC)', sampleDataCentre: '01020' },
  { id: '016', short: 'HSBC CA', name: 'HSBC Bank Canada (Legacy)', sampleDataCentre: '00300' },
  { id: '030', short: 'CWB', name: 'Canadian Western Bank', sampleDataCentre: '00300' },
  { id: '219', short: 'ATB', name: 'ATB Financial (Alberta)', sampleDataCentre: '02190' },
  { id: '614', short: 'Tangerine', name: 'Tangerine Bank', sampleDataCentre: '00200' },
  { id: '809', short: 'Central 1 BC', name: 'Central 1 Credit Union (BC)', sampleDataCentre: '08090' },
  { id: '815', short: 'Desjardins QC', name: 'Desjardins (Quebec)', sampleDataCentre: '08150' },
  { id: '828', short: 'Central 1 ON', name: 'Central 1 Credit Union (ON)', sampleDataCentre: '08280' },
  { id: '829', short: 'Desjardins ON', name: 'Desjardins (Ontario)', sampleDataCentre: '08290' }
];

export const INSTITUTION_MAP = Object.fromEntries(CANADIAN_INSTITUTIONS.map((b) => [b.id, b]));

export const CPA_TRANSACTION_CODES = [
  { code: '200', direction: 'C', label: 'Payroll Deposit' },
  { code: '201', direction: 'C', label: 'Special Payroll' },
  { code: '202', direction: 'C', label: 'Vacation Payroll' },
  { code: '250', direction: 'C', label: 'Annuity / Pension' },
  { code: '330', direction: 'D', label: 'Insurance PAD' },
  { code: '370', direction: 'D', label: 'Mortgage Payment PAD' },
  { code: '400', direction: 'D', label: 'Utility / Telecom Bill PAD' },
  { code: '430', direction: 'D', label: 'Bill Payment / Property Rent PAD' },
  { code: '450', direction: 'C/D', label: 'Miscellaneous / Vendor Payment' },
  { code: '460', direction: 'C/D', label: 'Accounts Payable / Commercial Disbursement' },
  { code: '700', direction: 'D', label: 'Commercial Pre-Authorized Debit (Business PAD)' }
];

export const CPA_CODE_MAP = Object.fromEntries(CPA_TRANSACTION_CODES.map((c) => [c.code, c]));

export const DIRECTION_CREDIT_TOKENS = new Set(['C', 'CREDIT', 'DD', 'DIRECT DEPOSIT']);
export const DIRECTION_DEBIT_TOKENS = new Set(['D', 'DEBIT', 'PAD', 'PRE-AUTHORIZED DEBIT']);

export function normalizeDirection(raw, rowNum = null) {
  const prefix = rowNum ? `Row ${rowNum}: ` : '';
  const token = String(raw ?? '').trim().toUpperCase().replace(/\s+/g, ' ');
  if (DIRECTION_CREDIT_TOKENS.has(token)) return 'C';
  if (DIRECTION_DEBIT_TOKENS.has(token)) return 'D';
  throw new Error(
    `${prefix}Invalid direction "${raw ?? ''}" — expected C/CREDIT/DD/DIRECT DEPOSIT or D/DEBIT/PAD/PRE-AUTHORIZED DEBIT.`
  );
}

export function isValidRouting(val) {
  const s = String(val ?? '');
  return /^0\d{8}$/.test(s) && s.slice(1, 4) !== '000' && s.slice(4, 9) !== '00000';
}

export function composeRouting(institutionId, transitNumber, rowNum = null) {
  const prefix = rowNum ? `Row ${rowNum}: ` : '';
  const instRaw = String(institutionId ?? '').trim();
  const transitRaw = String(transitNumber ?? '').trim();
  if (!/^\d{1,3}$/.test(instRaw)) {
    throw new Error(`${prefix}Invalid institution_id "${institutionId ?? ''}" — must be 1..3 numeric digits (no truncation allowed).`);
  }
  if (!/^\d{1,5}$/.test(transitRaw)) {
    throw new Error(`${prefix}Invalid transit_number "${transitNumber ?? ''}" — must be 1..5 numeric digits (no truncation allowed).`);
  }
  const routing = `0${instRaw.padStart(3, '0')}${transitRaw.padStart(5, '0')}`;
  if (!isValidRouting(routing)) {
    throw new Error(`${prefix}Invalid Canadian routing "${routing}" (institution_id="${instRaw}", transit_number="${transitRaw}" cannot be all zeros).`);
  }
  return routing;
}

export function resolveTransactionRouting(tx) {
  const prefix = tx && tx.rowNum ? `Row ${tx.rowNum}: ` : '';
  const explicit = String(tx?.institutionIdNumber ?? '').trim();
  if (explicit !== '') {
    if (!isValidRouting(explicit)) {
      throw new Error(`${prefix}Invalid routing_number "${tx.institutionIdNumber}" — expected 9-digit 0IIITTTTT with non-zero institution & transit.`);
    }
    return explicit;
  }
  return composeRouting(tx?.institutionId, tx?.transitNumber, tx?.rowNum ?? null);
}

export function lookupInstitution(routingOrId) {
  const s = String(routingOrId ?? '');
  const id = s.length === 9 && s.startsWith('0') ? s.slice(1, 4) : s.padStart(3, '0');
  return INSTITUTION_MAP[id] || { id, short: `FI ${id}`, name: `Canadian FI (${id})`, sampleDataCentre: '' };
}

export function verifyLayoutTable(fields, expectedTotal) {
  let cursor = 1;
  for (const f of fields) {
    if (f.start !== cursor || f.end - f.start + 1 !== f.len) {
      return { ok: false, error: `Layout discontinuity at ${f.field}: expected ${cursor}, got ${f.start}-${f.end} (len ${f.len})` };
    }
    cursor = f.end + 1;
  }
  if (cursor - 1 !== expectedTotal) {
    return { ok: false, error: `Total length ${cursor - 1} !== expected ${expectedTotal}` };
  }
  return { ok: true, total: expectedTotal };
}

export function verifySpecContinuity() {
  const a = verifyLayoutTable(RECORD_A_FIELDS, RECORD_LENGTH);
  const cdh = verifyLayoutTable(RECORD_CD_HEADER_FIELDS, LOGICAL_HEADER_LENGTH);
  const seg = verifyLayoutTable(SEGMENT_240_FIELDS, SEGMENT_LENGTH);
  const z = verifyLayoutTable(RECORD_Z_FIELDS, RECORD_LENGTH);
  const cdTotal = LOGICAL_HEADER_LENGTH + SEGMENTS_PER_RECORD * SEGMENT_LENGTH === RECORD_LENGTH;
  return { ok: a.ok && cdh.ok && seg.ok && z.ok && cdTotal, checks: { a, cdh, seg, z, cdTotal } };
}
