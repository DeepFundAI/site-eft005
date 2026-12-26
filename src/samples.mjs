// 100% synthetic Canadian CPA 005 test fixtures (RBC/TD/BMO/Scotiabank/CIBC/Desjardins).
// Zero real PII or real Canadian bank accounts.

import { buildCpa005 } from './cpa005-builder.mjs';

export const DEFAULT_ORIGINATOR_CONFIG = Object.freeze({
  originatorId: '1234567890',
  fileCreationNumber: '0042',
  creationDate: '2026-12-26',
  destinationDataCentre: '00300',
  currencyCode: 'CAD',
  originatorShortName: 'NORTHERN PAY',
  originatorLongName: 'NORTHERN MAPLE PAYROLL INC',
  returnsInstitutionId: '000312345',
  returnsAccountNumber: '1004567',
  settlementCode: '01',
  framing: 'block_no_newline'
});

const CLEAN_MULTI_BANK_ITEMS = [
  { direction: 'C', cpaCode: '200', amount: '2840.50', dueDate: '2026-12-30', institutionId: '003', transitNumber: '12345', accountNumber: '1004567', customerName: 'CLAIRE TREMBLAY', crossReference: 'EMP-2026-101', sundryInfo: 'DEC PAYROLL' },
  { direction: 'C', cpaCode: '200', amount: '3120.75', dueDate: '2026-12-30', institutionId: '004', transitNumber: '54321', accountNumber: '2008811', customerName: 'LIAM PATEL', crossReference: 'EMP-2026-102', sundryInfo: '+BONUS Q4' },
  { direction: 'C', cpaCode: '200', amount: '2695.00', dueDate: '2026-12-30', institutionId: '001', transitNumber: '23456', accountNumber: '3007722', customerName: 'SOPHIE BOUCHARD', crossReference: 'EMP-2026-103', sundryInfo: 'DEC PAYROLL' },
  { direction: 'C', cpaCode: '450', amount: '4450.25', dueDate: '2026-12-30', institutionId: '002', transitNumber: '34567', accountNumber: '4009911', customerName: 'GREAT LAKES LOGISTICS LTD', crossReference: 'INV-90421', sundryInfo: 'NET 30 AP' },
  { direction: 'C', cpaCode: '460', amount: '1980.00', dueDate: '2026-12-30', institutionId: '010', transitNumber: '45678', accountNumber: '5006633', customerName: 'PACIFIC TIMBER SUPPLY', crossReference: 'PO-7782', sundryInfo: 'VENDOR EFT' },
  { direction: 'C', cpaCode: '200', amount: '2510.40', dueDate: '2026-12-30', institutionId: '815', transitNumber: '67890', accountNumber: '6005544', customerName: 'MARC-ANTOINE GAGNON', crossReference: 'EMP-2026-104', sundryInfo: 'PAIE DEC' },
  { direction: 'C', cpaCode: '201', amount: '850.00', dueDate: '2026-12-30', institutionId: '614', transitNumber: '00152', accountNumber: '7003344', customerName: 'HANNAH CHEN', crossReference: 'BONUS-105', sundryInfo: 'YEAR END' },
  { direction: 'D', cpaCode: '430', amount: '1850.00', dueDate: '2027-01-02', institutionId: '003', transitNumber: '22110', accountNumber: '8002211', customerName: 'HARBOUR VIEW UNIT 4B', crossReference: 'LEASE-4B', sundryInfo: 'JAN RENT PAD' },
  { direction: 'D', cpaCode: '700', amount: '3425.00', dueDate: '2027-01-02', institutionId: '004', transitNumber: '99812', accountNumber: '9001122', customerName: 'CEDAR RETAIL STUDIO INC', crossReference: 'COMM-12A', sundryInfo: 'JAN COMM PAD' }
];

const PROPERTY_PAD_ITEMS = [
  { direction: 'D', cpaCode: '430', amount: '1650.00', dueDate: '2027-01-02', institutionId: '003', transitNumber: '11223', accountNumber: '1100223', customerName: 'UNIT 101 - A. ROY', crossReference: 'RES-101', sundryInfo: 'JAN RENT' },
  { direction: 'D', cpaCode: '430', amount: '1725.00', dueDate: '2027-01-02', institutionId: '004', transitNumber: '22334', accountNumber: '2200334', customerName: 'UNIT 102 - M. SINGH', crossReference: 'RES-102', sundryInfo: 'JAN RENT' },
  { direction: 'D', cpaCode: '430', amount: '1890.00', dueDate: '2027-01-02', institutionId: '001', transitNumber: '33445', accountNumber: '3300445', customerName: 'UNIT 201 - E. LEBLANC', crossReference: 'RES-201', sundryInfo: 'JAN RENT' },
  { direction: 'D', cpaCode: '430', amount: '1950.00', dueDate: '2027-01-02', institutionId: '002', transitNumber: '44556', accountNumber: '4400556', customerName: 'UNIT 202 - D. WONG', crossReference: 'RES-202', sundryInfo: 'JAN RENT' },
  { direction: 'D', cpaCode: '430', amount: '2100.00', dueDate: '2027-01-02', institutionId: '010', transitNumber: '55667', accountNumber: '5500667', customerName: 'UNIT 301 - K. MORRISON', crossReference: 'RES-301', sundryInfo: 'JAN RENT' },
  { direction: 'D', cpaCode: '430', amount: '2250.00', dueDate: '2027-01-02', institutionId: '815', transitNumber: '66778', accountNumber: '6600778', customerName: 'UNIT 302 - J. LAVOIE', crossReference: 'RES-302', sundryInfo: 'LOYER JAN' },
  { direction: 'D', cpaCode: '700', amount: '4600.00', dueDate: '2027-01-02', institutionId: '006', transitNumber: '77889', accountNumber: '7700889', customerName: 'ST LAURENT COFFEE ROASTERS', crossReference: 'COMM-01', sundryInfo: 'RETAIL LEASE' },
  { direction: 'D', cpaCode: '700', amount: '5150.00', dueDate: '2027-01-02', institutionId: '003', transitNumber: '88990', accountNumber: '8800990', customerName: 'BOREAL DENTAL CLINIC INC', crossReference: 'COMM-02', sundryInfo: 'CLINIC LEASE' }
];

function patchSlice(str, start1, replacement) {
  const idx = start1 - 1;
  return str.slice(0, idx) + replacement + str.slice(idx + replacement.length);
}

export function getSampleBatch(sampleId) {
  if (sampleId === 'clean') {
    const built = buildCpa005(DEFAULT_ORIGINATOR_CONFIG, CLEAN_MULTI_BANK_ITEMS, { framing: 'block_no_newline' });
    return {
      id: 'clean',
      fileName: 'cpa005-canadian-multi-bank-clean.eft',
      label: 'Clean Multi-Bank Batch (9 txns · 6-seg rollover)',
      text: built.text
    };
  }
  if (sampleId === 'pad') {
    const padCfg = {
      ...DEFAULT_ORIGINATOR_CONFIG,
      fileCreationNumber: '0088',
      destinationDataCentre: '00400',
      originatorShortName: 'MAPLE PROP MGMT',
      originatorLongName: 'MAPLE CREST PROPERTY MANAGEMENT'
    };
    const built = buildCpa005(padCfg, PROPERTY_PAD_ITEMS, { framing: 'crlf' });
    return {
      id: 'pad',
      fileName: 'cpa005-property-pad-8-units.eft',
      label: 'Property PAD Debit Batch (8 units · CPA 430/700)',
      text: built.text
    };
  }
  // Defective sample: injects realistic Canadian bank rejection defects
  // (non-leap Julian 026366, bad FI routing 000012345, FCN mismatch, Z-trailer credit mismatch).
  const base = buildCpa005(DEFAULT_ORIGINATOR_CONFIG, CLEAN_MULTI_BANK_ITEMS.slice(0, 4), { framing: 'crlf' });
  const lines = base.text.split('\r\n').filter(Boolean);
  let recC = lines[1];
  // 1) FCN mismatch on C record (pos 21-24: 0042 -> 0099)
  recC = patchSlice(recC, 21, '0099');
  // 2) Segment 1 invalid non-leap Julian 026366 (abs pos 38-43)
  recC = patchSlice(recC, 38, '026366');
  // 3) Segment 2 invalid FI routing 000012345 (seg2 starts at 265, rel 20-28 -> abs 284-292)
  recC = patchSlice(recC, 284, '000012345');
  // 4) Trailer Z credit total tampered by +$100.00 (pos 47-60)
  let recZ = lines[2];
  recZ = patchSlice(recZ, 47, '00000001320650');
  return {
    id: 'defects',
    fileName: 'cpa005-defective-bank-reject.eft',
    label: 'Defective Batch (Julian / Routing / FCN / Z Mismatch)',
    text: [lines[0], recC, recZ].join('\r\n') + '\r\n'
  };
}
