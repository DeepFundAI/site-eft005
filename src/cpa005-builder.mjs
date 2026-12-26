// Payments Canada Standard 005 (1,464-byte fixed-width) strict ASCII generator.
// Buckets Credit (C) and Debit (D) items into 6x240-byte logical records with integer-cent Z trailer.

import { MAX_ITEM_CENTS, formatCentsFixed, parseDollarsToCents } from './cents.mjs';
import { isoToJulian } from './julian.mjs';
import {
  RECORD_LENGTH,
  SEGMENTS_PER_RECORD,
  SEGMENT_LENGTH,
  isValidRouting,
  normalizeDirection,
  resolveTransactionRouting
} from './cpa005-spec.mjs';

const BLANK_SEGMENT = ' '.repeat(SEGMENT_LENGTH);

export function toPrintableAscii(val, maxLen, upper = false) {
  const normalized = String(val ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, ' ');
  const cleaned = upper ? normalized.toUpperCase() : normalized;
  return cleaned.slice(0, maxLen).padEnd(maxLen, ' ');
}

export function padNumeric(val, width, fieldName) {
  const digits = String(val ?? '').replace(/\D/g, '');
  if (!digits || digits.length > width) {
    throw new Error(`${fieldName} "${val}" must be 1..${width} digits`);
  }
  return digits.padStart(width, '0');
}

function buildHeaderA(cfg) {
  const origId = toPrintableAscii(cfg.originatorId, 10, true);
  if (!origId.trim()) throw new Error('Originator ID (10 chars) is required');
  const fcn = padNumeric(cfg.fileCreationNumber, 4, 'File Creation Number');
  const creationJulian = isoToJulian(cfg.creationDate);
  const dataCentre = padNumeric(cfg.destinationDataCentre, 5, 'Destination Data Centre');
  const cur = (String(cfg.currencyCode || 'CAD').trim().toUpperCase() === 'USD') ? 'USD' : 'CAD';
  const rec = 'A' + '000000001' + origId + fcn + creationJulian + dataCentre + ' '.repeat(20) + cur + ' '.repeat(1406);
  if (rec.length !== RECORD_LENGTH) throw new Error(`Internal Header A length ${rec.length}`);
  return { rec, origId, fcn, creationJulian, dataCentre, cur };
}

function buildSegment(tx, headerInfo, cfg) {
  const txCode = padNumeric(tx.cpaCode ?? tx.transactionType, 3, 'CPA Transaction Code');
  const cents = typeof tx.amountCents === 'bigint' ? tx.amountCents : parseDollarsToCents(tx.amount);
  if (cents <= 0n || cents > MAX_ITEM_CENTS) {
    throw new Error(`Amount for "${tx.customerName}" must be between $0.01 and $99,999,999.99`);
  }
  const amountStr = formatCentsFixed(cents, 10);
  const dueJulian = isoToJulian(tx.dueDate);
  const routing = resolveTransactionRouting(tx);
  const accountRaw = String(tx.accountNumber ?? '').replace(/[\s-]/g, '').toUpperCase();
  if (!accountRaw || accountRaw.length > 12) {
    throw new Error(`Account number "${tx.accountNumber}" must be 1-12 chars for "${tx.customerName}"`);
  }
  const account = toPrintableAscii(accountRaw, 12, true);
  const shortName = toPrintableAscii(tx.originatorShortName || cfg.originatorShortName, 15, true);
  const custName = toPrintableAscii(tx.customerName, 30, true);
  const longName = toPrintableAscii(tx.originatorLongName || cfg.originatorLongName, 30, true);
  if (!shortName.trim() || !custName.trim() || !longName.trim()) {
    throw new Error('Originator Short Name, Long Name, and Customer Name are required');
  }
  const crossRef = toPrintableAscii(tx.crossReference || tx.crossReferenceNumber || '', 19, true);
  const retRouting = String(cfg.returnsInstitutionId ?? '').trim();
  if (!retRouting) {
    throw new Error('Returns Routing (0IIITTTTT) is required — enter your real 9-digit Canadian returns routing.');
  }
  if (!isValidRouting(retRouting)) {
    throw new Error(`Invalid Returns Routing "${retRouting}" — expected 9-digit 0IIITTTTT with non-zero institution & transit.`);
  }
  const retAcctRaw = String(cfg.returnsAccountNumber ?? '').replace(/[\s-]/g, '').toUpperCase();
  if (!retAcctRaw || retAcctRaw.length > 12) {
    throw new Error('Returns Account Number (1-12 chars) is required — enter your real Canadian returns account.');
  }
  const retAcct = toPrintableAscii(retAcctRaw, 12, true);
  const sundry = toPrintableAscii(tx.sundryInfo || '', 15, true);
  const settle = toPrintableAscii(tx.settlementCode || cfg.settlementCode || '', 2, true);

  const seg =
    txCode +
    amountStr +
    dueJulian +
    routing +
    account +
    '0'.repeat(22) +
    '000' +
    shortName +
    custName +
    longName +
    headerInfo.origId +
    crossRef +
    retRouting +
    retAcct +
    sundry +
    ' '.repeat(22) +
    settle +
    '0'.repeat(11);
  if (seg.length !== SEGMENT_LENGTH) throw new Error(`Internal segment length ${seg.length}`);
  return { seg, cents };
}

function packDetailRecords(type, items, startSeq, headerInfo, cfg) {
  const out = [];
  let seq = startSeq;
  let totalCents = 0n;
  for (let i = 0; i < items.length; i += SEGMENTS_PER_RECORD) {
    const chunk = items.slice(i, i + SEGMENTS_PER_RECORD);
    let body = '';
    for (let s = 0; s < SEGMENTS_PER_RECORD; s++) {
      if (s < chunk.length) {
        const built = buildSegment(chunk[s], headerInfo, cfg);
        body += built.seg;
        totalCents += built.cents;
      } else {
        body += BLANK_SEGMENT;
      }
    }
    const rec = type + String(seq).padStart(9, '0') + headerInfo.origId + headerInfo.fcn + body;
    if (rec.length !== RECORD_LENGTH) throw new Error(`Internal ${type} record length ${rec.length}`);
    out.push(rec);
    seq++;
  }
  return { records: out, nextSeq: seq, totalCents, count: items.length };
}

export function buildCpa005(cfg, transactions, options = {}) {
  if (!Array.isArray(transactions) || transactions.length === 0) {
    throw new Error('At least one Credit (C) or Debit (D) transaction is required');
  }
  const framing = options.framing || cfg.framing || 'block_no_newline';
  const headerInfo = buildHeaderA(cfg);
  const credits = [];
  const debits = [];
  for (const tx of transactions) {
    const dir = normalizeDirection(tx.direction, tx.rowNum ?? null);
    if (dir === 'C') credits.push(tx);
    else debits.push(tx);
  }

  const allRecords = [headerInfo.rec];
  let seq = 2;
  const cPack = packDetailRecords('C', credits, seq, headerInfo, cfg);
  allRecords.push(...cPack.records);
  seq = cPack.nextSeq;

  const dPack = packDetailRecords('D', debits, seq, headerInfo, cfg);
  allRecords.push(...dPack.records);
  seq = dPack.nextSeq;

  const zRec =
    'Z' +
    String(seq).padStart(9, '0') +
    headerInfo.origId +
    headerInfo.fcn +
    formatCentsFixed(dPack.totalCents, 14) +
    String(dPack.count).padStart(8, '0') +
    formatCentsFixed(cPack.totalCents, 14) +
    String(cPack.count).padStart(8, '0') +
    '0'.repeat(14) +
    '0'.repeat(8) +
    '0'.repeat(14) +
    '0'.repeat(8) +
    ' '.repeat(1352);
  if (zRec.length !== RECORD_LENGTH) throw new Error(`Internal Trailer Z length ${zRec.length}`);
  allRecords.push(zRec);

  const sep = framing === 'crlf' ? '\r\n' : framing === 'lf' ? '\n' : '';
  const text = sep ? allRecords.join(sep) + sep : allRecords.join('');
  return {
    text,
    framing,
    recordCount: allRecords.length,
    creditCount: cPack.count,
    creditCents: cPack.totalCents,
    debitCount: dPack.count,
    debitCents: dPack.totalCents,
    byteLength: text.length
  };
}
