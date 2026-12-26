// Payments Canada Standard 005 pre-bank validation engine (20+ deterministic byte checks).

import { formatCents } from './cents.mjs';
import { isValidJulian } from './julian.mjs';
import { CPA_CODE_MAP, RECORD_LENGTH, isValidRouting } from './cpa005-spec.mjs';

function addIssue(issues, severity, code, recordNum, segmentNum, byteRange, message) {
  issues.push({ severity, code, recordNum, segmentNum, byteRange, message });
}

export function validateCpa005(parsed) {
  const issues = [];
  if (parsed.hasBom) {
    addIssue(issues, 'ERROR', 'UTF8_BOM_FORBIDDEN', 1, null, '1-3', 'UTF-8 BOM detected; Canadian banks require raw 7-bit ASCII without BOM.');
  }
  if (parsed.framing === 'empty' || parsed.records.length === 0) {
    addIssue(issues, 'ERROR', 'EMPTY_FILE', 1, null, '1-1464', 'File contains no CPA 005 logical records.');
    return buildSummary(parsed, issues, 0n, 0, 0n, 0);
  }
  if (parsed.framing === 'block_bad_length') {
    addIssue(issues, 'ERROR', 'BAD_BLOCK_LENGTH', 1, null, `1-${parsed.rawLength}`, `Unframed block length ${parsed.rawLength} is not a multiple of ${RECORD_LENGTH} bytes.`);
  }

  let aCount = 0;
  let zCount = 0;
  let creditCents = 0n;
  let creditCount = 0;
  let debitCents = 0n;
  let debitCount = 0;
  const origId = parsed.header ? parsed.header.originatorId : '';
  const fcn = parsed.header ? parsed.header.fileCreationNumber : '';

  for (const rec of parsed.records) {
    const r = rec.recordNum;
    if (rec.length !== RECORD_LENGTH) {
      addIssue(issues, 'ERROR', 'RECORD_LENGTH_NE_1464', r, null, `1-${rec.length}`, `Logical record ${r} is ${rec.length} bytes; must be exactly ${RECORD_LENGTH}.`);
    }
    if (rec.nonAscii) {
      addIssue(issues, 'ERROR', 'NON_PRINTABLE_ASCII', r, null, `${rec.nonAscii.index}`, `Non-7-bit printable ASCII byte (0x${rec.nonAscii.code.toString(16)}) at position ${rec.nonAscii.index}.`);
    }
    const seqStr = rec.raw.slice(1, 10);
    const expectedSeq = String(r).padStart(9, '0');
    if (seqStr !== expectedSeq) {
      addIssue(issues, 'ERROR', 'LOGICAL_SEQ_MISMATCH', r, null, '2-10', `Logical record count "${seqStr}" does not match expected sequence "${expectedSeq}".`);
    }
    if (r === 1 && rec.type !== 'A') {
      addIssue(issues, 'ERROR', 'FIRST_NOT_A', r, null, '1-1', `First record must be Header "A", found "${rec.type}".`);
    }
    if (r === parsed.records.length && rec.type !== 'Z') {
      addIssue(issues, 'ERROR', 'LAST_NOT_Z', r, null, '1-1', `Final record must be Trailer "Z", found "${rec.type}".`);
    }

    if (rec.type === 'A') {
      aCount++;
      const f = rec.fields;
      if (!f.originatorId.trim()) addIssue(issues, 'ERROR', 'A_EMPTY_ORIGINATOR_ID', r, null, '11-20', 'Header Originator ID (pos 11-20) is blank.');
      if (!/^\d{4}$/.test(f.fileCreationNumber)) {
        addIssue(issues, 'ERROR', 'A_INVALID_FCN', r, null, '21-24', `Invalid File Creation Number "${f.fileCreationNumber}" (expected 4 digits 0001-9999).`);
      } else if (f.fileCreationNumber === '0000') {
        addIssue(issues, 'WARN', 'A_TEST_FCN_0000', r, null, '21-24', 'FCN is 0000 (bank test mode only; use sequential 0001-9999 for production).');
      }
      if (!isValidJulian(f.creationDateJulian)) {
        addIssue(issues, 'ERROR', 'A_INVALID_JULIAN', r, null, '25-30', `Invalid Header Julian date "${f.creationDateJulian}" (expected valid 0YYDDD).`);
      }
      if (!/^\d{5}$/.test(f.destinationDataCentre)) {
        addIssue(issues, 'ERROR', 'A_INVALID_DATA_CENTRE', r, null, '31-35', `Invalid Destination Data Centre "${f.destinationDataCentre}" (expected 5 digits).`);
      }
      const cur = f.currencyCode.trim();
      if (cur && cur !== 'CAD' && cur !== 'USD') {
        addIssue(issues, 'ERROR', 'A_INVALID_CURRENCY', r, null, '56-58', `Unsupported currency "${cur}" (expected CAD or USD).`);
      }
    } else if (rec.type === 'C' || rec.type === 'D') {
      if (rec.fields.originatorId !== origId) {
        addIssue(issues, 'ERROR', 'ORIGINATOR_ID_MISMATCH', r, null, '11-20', `Record ${r} Originator ID "${rec.fields.originatorId}" != Header "${origId}".`);
      }
      if (rec.fields.fileCreationNumber !== fcn) {
        addIssue(issues, 'ERROR', 'FCN_MISMATCH', r, null, '21-24', `Record ${r} FCN "${rec.fields.fileCreationNumber}" != Header "${fcn}".`);
      }
      let sawBlank = false;
      let usedCount = 0;
      for (const seg of rec.segments) {
        if (seg.isBlank) {
          sawBlank = true;
          continue;
        }
        const s = seg.segmentNum;
        const base = seg.start1 - 1;
        if (sawBlank) {
          addIssue(issues, 'ERROR', 'NON_BLANK_AFTER_BLANK_SEGMENT', r, s, `${seg.start1}-${seg.start1 + 239}`, `Segment ${s} contains data after an earlier blank 240-byte segment.`);
        }
        usedCount++;
        const f = seg.fields;
        if (!/^\d{3}$/.test(f.transactionType)) {
          addIssue(issues, 'ERROR', 'INVALID_CPA_CODE', r, s, `${base + 1}-${base + 3}`, `Invalid 3-digit CPA transaction code "${f.transactionType}".`);
        } else {
          const meta = CPA_CODE_MAP[f.transactionType];
          if (meta && meta.direction !== 'C/D' && meta.direction !== rec.type) {
            addIssue(issues, 'WARN', 'CPA_CODE_DIRECTION_ADVISORY', r, s, `${base + 1}-${base + 3}`, `CPA code ${f.transactionType} (${meta.label}) is typically "${meta.direction}", found in "${rec.type}".`);
          }
        }
        if (seg.item.amountCents === null || seg.item.amountCents <= 0n) {
          addIssue(issues, 'ERROR', 'INVALID_AMOUNT', r, s, `${base + 4}-${base + 13}`, `Invalid or zero amount "${f.amountCents}" (must be 10-digit positive cents).`);
        } else if (rec.type === 'C') {
          creditCents += seg.item.amountCents;
          creditCount++;
        } else {
          debitCents += seg.item.amountCents;
          debitCount++;
        }
        if (!isValidJulian(f.dueDateJulian)) {
          addIssue(issues, 'ERROR', 'INVALID_DUE_JULIAN', r, s, `${base + 14}-${base + 19}`, `Invalid due date Julian "${f.dueDateJulian}" (expected valid 0YYDDD).`);
        }
        if (!isValidRouting(f.institutionIdNumber)) {
          addIssue(issues, 'ERROR', 'INVALID_ROUTING_0IIITTTTT', r, s, `${base + 20}-${base + 28}`, `Invalid 9-digit Canadian routing "${f.institutionIdNumber}" (expected 0IIITTTTT with non-zero FI & transit).`);
        }
        if (!f.accountNumber.trim()) {
          addIssue(issues, 'ERROR', 'EMPTY_ACCOUNT_NUMBER', r, s, `${base + 29}-${base + 40}`, 'Recipient/Payor account number is blank.');
        }
        if (!f.originatorShortName.trim() || !f.customerName.trim() || !f.originatorLongName.trim()) {
          addIssue(issues, 'ERROR', 'MISSING_REQUIRED_NAMES', r, s, `${base + 66}-${base + 140}`, 'Originator Short Name, Payee/Payor Name, and Originator Long Name are all required.');
        }
        if (f.originatingUserId !== origId) {
          addIssue(issues, 'ERROR', 'SEG_ORIGINATOR_MISMATCH', r, s, `${base + 141}-${base + 150}`, `Segment Originator ID "${f.originatingUserId}" != Header "${origId}".`);
        }
        if (f.returnsInstitutionId.trim() && !isValidRouting(f.returnsInstitutionId)) {
          addIssue(issues, 'ERROR', 'INVALID_RETURNS_ROUTING', r, s, `${base + 170}-${base + 178}`, `Invalid Returns Routing "${f.returnsInstitutionId}" (expected 0IIITTTTT).`);
        }
      }
      if (usedCount === 0) {
        addIssue(issues, 'ERROR', 'EMPTY_DETAIL_RECORD', r, null, '25-1464', `Detail record ${r} (${rec.type}) contains zero active payment segments.`);
      }
    } else if (rec.type === 'Z') {
      zCount++;
      const f = rec.fields;
      if (f.originatorId !== origId) addIssue(issues, 'ERROR', 'Z_ORIGINATOR_MISMATCH', r, null, '11-20', `Trailer Originator ID "${f.originatorId}" != Header "${origId}".`);
      if (f.fileCreationNumber !== fcn) addIssue(issues, 'ERROR', 'Z_FCN_MISMATCH', r, null, '21-24', `Trailer FCN "${f.fileCreationNumber}" != Header "${fcn}".`);
      const t = parsed.trailer;
      if (t.totalDebitValueCents !== debitCents) {
        addIssue(issues, 'ERROR', 'Z_DEBIT_VALUE_MISMATCH', r, null, '25-38', `Trailer Debit Value ${t.totalDebitValueCents ?? f.totalDebitValueCents} != computed ${formatCents(debitCents)} (${debitCents}c).`);
      }
      if (t.totalDebitCount !== debitCount) {
        addIssue(issues, 'ERROR', 'Z_DEBIT_COUNT_MISMATCH', r, null, '39-46', `Trailer Debit Count ${t.totalDebitCount ?? f.totalDebitCount} != computed ${debitCount}.`);
      }
      if (t.totalCreditValueCents !== creditCents) {
        addIssue(issues, 'ERROR', 'Z_CREDIT_VALUE_MISMATCH', r, null, '47-60', `Trailer Credit Value ${t.totalCreditValueCents ?? f.totalCreditValueCents} != computed ${formatCents(creditCents)} (${creditCents}c).`);
      }
      if (t.totalCreditCount !== creditCount) {
        addIssue(issues, 'ERROR', 'Z_CREDIT_COUNT_MISMATCH', r, null, '61-68', `Trailer Credit Count ${t.totalCreditCount ?? f.totalCreditCount} != computed ${creditCount}.`);
      }
    } else {
      addIssue(issues, 'ERROR', 'UNSUPPORTED_RECORD_TYPE', r, null, '1-1', `Unsupported CPA 005 record type "${rec.type}".`);
    }
  }

  if (aCount !== 1 || zCount !== 1) {
    addIssue(issues, 'ERROR', 'A_Z_CARDINALITY', 1, null, '1-1', `Expected exactly 1 Header (A) and 1 Trailer (Z), found A=${aCount}, Z=${zCount}.`);
  }
  if (creditCount + debitCount === 0) {
    addIssue(issues, 'ERROR', 'ZERO_TRANSACTIONS', 1, null, '25-1464', 'CPA 005 file contains zero C/D payment transactions.');
  }
  return buildSummary(parsed, issues, creditCents, creditCount, debitCents, debitCount);
}

function buildSummary(parsed, issues, creditCents, creditCount, debitCents, debitCount) {
  const errorCount = issues.filter((x) => x.severity === 'ERROR').length;
  const warnCount = issues.filter((x) => x.severity === 'WARN').length;
  return {
    ok: errorCount === 0,
    errorCount,
    warnCount,
    issues,
    totals: {
      recordCount: parsed.records.length,
      creditCents,
      creditCount,
      debitCents,
      debitCount,
      totalTransactions: creditCount + debitCount,
      currency: parsed.header ? parsed.header.currencyCode : 'CAD'
    }
  };
}
