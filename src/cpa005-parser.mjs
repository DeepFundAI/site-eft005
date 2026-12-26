// Payments Canada Standard 005 (1,464-byte fixed-width) parser.
// Supports block (no newline), CRLF, and LF framing; enforces zero BOM & 7-bit printable ASCII.

import { parseCentsFixed } from './cents.mjs';
import { julianToIso } from './julian.mjs';
import {
  RECORD_A_FIELDS,
  RECORD_CD_HEADER_FIELDS,
  RECORD_LENGTH,
  RECORD_Z_FIELDS,
  SEGMENT_240_FIELDS,
  SEGMENT_LENGTH,
  SEGMENT_STARTS_1BASED,
  lookupInstitution
} from './cpa005-spec.mjs';

function sliceFields(rawStr, fields, baseOffset = 0) {
  const out = {};
  for (const f of fields) {
    out[f.field] = rawStr.slice(baseOffset + f.start - 1, baseOffset + f.end);
  }
  return out;
}

export function findNonAsciiByte(str) {
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code < 0x20 || code > 0x7e) return { index: i + 1, code };
  }
  return null;
}

export function splitCpa005Input(input) {
  let text = '';
  let hasBom = false;
  if (input instanceof Uint8Array) {
    if (input.length >= 3 && input[0] === 0xef && input[1] === 0xbb && input[2] === 0xbf) {
      hasBom = true;
    }
    text = new TextDecoder('latin1').decode(hasBom ? input.slice(3) : input);
  } else {
    text = String(input ?? '');
    if (text.startsWith('\uFEFF')) {
      hasBom = true;
      text = text.slice(1);
    }
  }
  if (!text.length) return { framing: 'empty', hasBom, lines: [], rawLength: 0 };

  if (text.includes('\r\n')) {
    const parts = text.split('\r\n');
    if (parts.length && parts[parts.length - 1] === '') parts.pop();
    return { framing: 'crlf', hasBom, lines: parts, rawLength: text.length };
  }
  if (text.includes('\n')) {
    const parts = text.split('\n');
    if (parts.length && parts[parts.length - 1] === '') parts.pop();
    return { framing: 'lf', hasBom, lines: parts, rawLength: text.length };
  }
  if (text.includes('\r')) {
    const parts = text.split('\r');
    if (parts.length && parts[parts.length - 1] === '') parts.pop();
    return { framing: 'cr', hasBom, lines: parts, rawLength: text.length };
  }
  if (text.length % RECORD_LENGTH === 0) {
    const lines = [];
    for (let i = 0; i < text.length; i += RECORD_LENGTH) {
      lines.push(text.slice(i, i + RECORD_LENGTH));
    }
    return { framing: 'block_no_newline', hasBom, lines, rawLength: text.length };
  }
  return { framing: 'block_bad_length', hasBom, lines: [text], rawLength: text.length };
}

export function parseCpa005(input) {
  const split = splitCpa005Input(input);
  const records = [];
  const transactions = [];
  let header = null;
  let trailer = null;

  for (let i = 0; i < split.lines.length; i++) {
    const raw = split.lines[i];
    const recordNum = i + 1;
    const type = raw.slice(0, 1);
    const nonAscii = findNonAsciiByte(raw);
    const rec = {
      recordNum,
      type,
      length: raw.length,
      nonAscii,
      raw,
      fields: null,
      segments: []
    };

    if (type === 'A') {
      rec.fields = sliceFields(raw, RECORD_A_FIELDS);
      if (!header) {
        header = {
          recordNum,
          originatorId: rec.fields.originatorId,
          fileCreationNumber: rec.fields.fileCreationNumber,
          creationDateJulian: rec.fields.creationDateJulian,
          creationDateIso: julianToIso(rec.fields.creationDateJulian),
          destinationDataCentre: rec.fields.destinationDataCentre,
          currencyCode: rec.fields.currencyCode.trim() || 'CAD'
        };
      }
    } else if (type === 'C' || type === 'D') {
      rec.fields = sliceFields(raw, RECORD_CD_HEADER_FIELDS);
      for (let s = 0; s < SEGMENT_STARTS_1BASED.length; s++) {
        const start1 = SEGMENT_STARTS_1BASED[s];
        const segRaw = raw.slice(start1 - 1, start1 - 1 + SEGMENT_LENGTH);
        const isBlank = segRaw.length === SEGMENT_LENGTH && /^ +$/.test(segRaw);
        if (isBlank) {
          rec.segments.push({ segmentNum: s + 1, start1, isBlank: true, fields: null });
          continue;
        }
        const f = sliceFields(raw, SEGMENT_240_FIELDS, start1 - 1);
        const amtCents = parseCentsFixed(f.amountCents);
        const routing = f.institutionIdNumber;
        const fi = lookupInstitution(routing);
        const item = {
          recordNum,
          segmentNum: s + 1,
          start1,
          direction: type,
          transactionType: f.transactionType,
          amountCents: amtCents,
          dueDateJulian: f.dueDateJulian,
          dueDateIso: julianToIso(f.dueDateJulian),
          institutionIdNumber: routing,
          institutionId: routing.slice(1, 4),
          transitNumber: routing.slice(4, 9),
          institutionName: fi.short,
          accountNumber: f.accountNumber.trim(),
          originatorShortName: f.originatorShortName.trim(),
          customerName: f.customerName.trim(),
          originatorLongName: f.originatorLongName.trim(),
          originatingUserId: f.originatingUserId,
          crossReferenceNumber: f.crossReferenceNumber.trim(),
          returnsInstitutionId: f.returnsInstitutionId,
          returnsAccountNumber: f.returnsAccountNumber.trim(),
          sundryInfo: f.sundryInfo.trim(),
          settlementCode: f.settlementCode.trim(),
          fields: f
        };
        rec.segments.push({ segmentNum: s + 1, start1, isBlank: false, fields: f, item });
        transactions.push(item);
      }
    } else if (type === 'Z') {
      rec.fields = sliceFields(raw, RECORD_Z_FIELDS);
      trailer = {
        recordNum,
        logicalRecordCount: rec.fields.logicalRecordCount,
        originatorId: rec.fields.originatorId,
        fileCreationNumber: rec.fields.fileCreationNumber,
        totalDebitValueCents: parseCentsFixed(rec.fields.totalDebitValueCents),
        totalDebitCount: /^\d{8}$/.test(rec.fields.totalDebitCount) ? Number(rec.fields.totalDebitCount) : null,
        totalCreditValueCents: parseCentsFixed(rec.fields.totalCreditValueCents),
        totalCreditCount: /^\d{8}$/.test(rec.fields.totalCreditCount) ? Number(rec.fields.totalCreditCount) : null
      };
    }
    records.push(rec);
  }

  return { framing: split.framing, hasBom: split.hasBom, rawLength: split.rawLength, records, header, trailer, transactions };
}
