// Tab 1: CPA 005 Validator, 1-1464 Byte Slice Inspector & Reverse Excel CSV Exporter.

import { formatCents } from './cents.mjs';
import {
  CPA_CODE_MAP,
  RECORD_A_FIELDS,
  RECORD_CD_HEADER_FIELDS,
  RECORD_Z_FIELDS,
  SEGMENT_240_FIELDS
} from './cpa005-spec.mjs';
import { exportParsedToSafeCsv } from './csv-codec.mjs';
import { el, maskAccount, triggerTextDownload } from './dom-utils.mjs';

export function createInspectView(state) {
  const statusEl = document.getElementById('inspectStatus');
  const kpiGrid = document.getElementById('kpiGrid');
  const issuesBody = document.getElementById('issuesBody');
  const sliceSelect = document.getElementById('sliceSelect');
  const rawStrip = document.getElementById('rawStrip');
  const sliceBody = document.getElementById('sliceBody');
  const txBody = document.getElementById('txBody');
  const exportCsvBtn = document.getElementById('exportCsvBtn');

  let activeHighlight = null;

  function parseByteRange(rangeStr) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(String(rangeStr || ''));
    if (!m) return null;
    const start = Number(m[1]);
    const end = m[2] ? Number(m[2]) : start;
    return { start, end };
  }

  function renderSlice(recordIndex, hlRange = null) {
    rawStrip.textContent = '';
    sliceBody.textContent = '';
    const parsed = state.parsed;
    if (!parsed || !parsed.records.length) {
      rawStrip.textContent = 'No CPA 005 record loaded in RAM.';
      return;
    }
    const rec = parsed.records[recordIndex] || parsed.records[0];
    const raw = rec.raw;
    if (hlRange && hlRange.start >= 1 && hlRange.end <= raw.length) {
      const a = hlRange.start - 1;
      const b = hlRange.end;
      rawStrip.appendChild(document.createTextNode(raw.slice(0, a)));
      rawStrip.appendChild(el('span', { className: 'slice-highlight', text: raw.slice(a, b) }));
      rawStrip.appendChild(document.createTextNode(raw.slice(b)));
    } else {
      rawStrip.textContent = raw;
    }

    const rows = [];
    if (rec.type === 'A') {
      for (const f of RECORD_A_FIELDS) {
        if (f.field === 'filler') {
          rows.push([`${f.start}-${f.end}`, f.label, `(${f.len} spaces)`, 'Blank filler']);
        } else {
          const val = raw.slice(f.start - 1, f.end);
          rows.push([`${f.start}-${f.end}`, f.label, val, val.trim() || '(blank)']);
        }
      }
    } else if (rec.type === 'Z') {
      for (const f of RECORD_Z_FIELDS) {
        if (f.field === 'filler') {
          rows.push([`${f.start}-${f.end}`, f.label, `(${f.len} spaces)`, 'Blank filler']);
        } else {
          const val = raw.slice(f.start - 1, f.end);
          const decoded = f.field.includes('ValueCents') && /^\d+$/.test(val) ? formatCents(BigInt(val)) : val.trim();
          rows.push([`${f.start}-${f.end}`, f.label, val, decoded]);
        }
      }
    } else if (rec.type === 'C' || rec.type === 'D') {
      for (const f of RECORD_CD_HEADER_FIELDS) {
        const val = raw.slice(f.start - 1, f.end);
        rows.push([`${f.start}-${f.end}`, `Header: ${f.label}`, val, val.trim()]);
      }
      for (const seg of rec.segments) {
        if (seg.isBlank) {
          rows.push([`${seg.start1}-${seg.start1 + 239}`, `Segment ${seg.segmentNum}`, '(240 spaces)', 'Unused blank segment']);
          continue;
        }
        for (const f of SEGMENT_240_FIELDS) {
          if (f.field === 'fillerReserved22' || f.field === 'itemTraceNumber' || f.field === 'invalidDataElementId') continue;
          const abs1 = seg.start1 + f.start - 1;
          const abs2 = seg.start1 + f.end - 1;
          const val = raw.slice(abs1 - 1, abs2);
          let decoded = val.trim() || '(blank)';
          if (f.field === 'amountCents' && /^\d+$/.test(val)) decoded = formatCents(BigInt(val));
          if (f.field === 'accountNumber' || f.field === 'returnsAccountNumber') {
            decoded = maskAccount(val, state.revealAccounts);
          }
          rows.push([`${abs1}-${abs2}`, `Seg ${seg.segmentNum}: ${f.label}`, f.field.includes('Account') && !state.revealAccounts ? maskAccount(val, false) : val, decoded]);
        }
      }
    }

    for (const [pos, label, rawSlice, decoded] of rows) {
      sliceBody.appendChild(
        el('tr', {}, [
          el('td', { className: 'mono', 'data-label': 'Byte Pos', text: pos }),
          el('td', { 'data-label': 'CPA 005 Field', text: label }),
          el('td', { className: 'mono', 'data-label': 'Raw Slice', text: rawSlice }),
          el('td', { 'data-label': 'Decoded', text: decoded })
        ])
      );
    }
  }

  function render() {
    kpiGrid.textContent = '';
    issuesBody.textContent = '';
    txBody.textContent = '';
    sliceSelect.textContent = '';

    if (!state.parsed || !state.validation) {
      statusEl.className = 'notice';
      statusEl.textContent = 'RAM cleared. Upload a 1,464-byte CPA 005 (.eft / .txt) file or load a synthetic Canadian sample.';
      exportCsvBtn.disabled = true;
      renderSlice(0);
      return;
    }

    const { parsed, validation } = state;
    const t = validation.totals;
    exportCsvBtn.disabled = parsed.transactions.length === 0;
    statusEl.className = validation.ok ? 'notice' : 'notice notice-err';
    statusEl.textContent = validation.ok
      ? `PASS: ${state.fileName} — ${t.recordCount} records (${parsed.framing}), ${t.totalTransactions} payments (${t.currency}), 0 bank-rejection errors.`
      : `DEFECTS DETECTED: ${state.fileName} — ${validation.errorCount} error(s), ${validation.warnCount} warning(s). Click any finding to highlight exact byte offset.`;

    const kpis = [
      ['Audit Status', validation.ok ? 'PASS (0 Errors)' : `${validation.errorCount} Errors`],
      ['Credits (C)', `${t.creditCount} · ${formatCents(t.creditCents, t.currency)}`],
      ['Debits / PAD (D)', `${t.debitCount} · ${formatCents(t.debitCents, t.currency)}`],
      ['Logical Records', `${t.recordCount} × 1,464B`],
      ['FCN / Originator', parsed.header ? `${parsed.header.fileCreationNumber} / ${parsed.header.originatorId.trim()}` : 'N/A']
    ];
    for (const [label, val] of kpis) {
      kpiGrid.appendChild(
        el('div', { className: 'kpi' }, [
          el('div', { className: 'kpi-label', text: label }),
          el('div', { className: 'kpi-val', text: val })
        ])
      );
    }

    if (validation.issues.length === 0) {
      issuesBody.appendChild(
        el('tr', {}, [
          el('td', { className: 'status-ok', 'data-label': 'Severity', text: 'PASS' }),
          el('td', { className: 'mono', 'data-label': 'Rule', text: 'CPA005_ALL_GREEN' }),
          el('td', { className: 'mono', 'data-label': 'Rec/Seg', text: 'All' }),
          el('td', { className: 'mono', 'data-label': 'Bytes', text: '1-1464' }),
          el('td', { 'data-label': 'Diagnostic', text: 'Header A, 6x240 C/D segments, 0IIITTTTT routing, 0YYDDD Julian dates, and Z totals are 100% balanced.' })
        ])
      );
    } else {
      for (const iss of validation.issues) {
        const recIdx = Math.max(0, (iss.recordNum || 1) - 1);
        const tr = el('tr', {
          className: 'issue-row',
          onclick: () => {
            sliceSelect.value = String(recIdx);
            activeHighlight = parseByteRange(iss.byteRange);
            renderSlice(recIdx, activeHighlight);
            rawStrip.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }, [
          el('td', { className: iss.severity === 'ERROR' ? 'sev-err' : 'sev-warn', 'data-label': 'Severity', text: iss.severity }),
          el('td', { className: 'mono', 'data-label': 'Rule', text: iss.code }),
          el('td', { className: 'mono', 'data-label': 'Rec/Seg', text: iss.segmentNum ? `R${iss.recordNum} S${iss.segmentNum}` : `R${iss.recordNum}` }),
          el('td', { className: 'mono', 'data-label': 'Bytes', text: iss.byteRange }),
          el('td', { 'data-label': 'Diagnostic', text: iss.message })
        ]);
        issuesBody.appendChild(tr);
      }
    }

    parsed.records.forEach((rec, idx) => {
      const activeSegs = rec.segments ? rec.segments.filter((s) => !s.isBlank).length : 0;
      const desc = rec.type === 'C' || rec.type === 'D'
        ? `Record ${rec.recordNum} — Type ${rec.type} (${activeSegs}/6 segments · ${rec.length}B)`
        : `Record ${rec.recordNum} — Type ${rec.type} (${rec.length}B)`;
      sliceSelect.appendChild(el('option', { value: String(idx), text: desc }));
    });
    activeHighlight = validation.issues.length ? parseByteRange(validation.issues[0].byteRange) : null;
    const firstRecIdx = validation.issues.length ? Math.max(0, (validation.issues[0].recordNum || 1) - 1) : 0;
    sliceSelect.value = String(firstRecIdx);
    renderSlice(firstRecIdx, activeHighlight);

    for (const tx of parsed.transactions) {
      const codeMeta = CPA_CODE_MAP[tx.transactionType];
      const codeText = codeMeta ? `${tx.transactionType} (${codeMeta.label.split(' ')[0]})` : tx.transactionType;
      txBody.appendChild(
        el('tr', {}, [
          el('td', { className: 'mono', 'data-label': 'Rec/Seg', text: `R${tx.recordNum}·S${tx.segmentNum}` }),
          el('td', { className: tx.direction === 'C' ? 'tag-c' : 'tag-d', 'data-label': 'Dir', text: tx.direction === 'C' ? 'C (Credit)' : 'D (PAD)' }),
          el('td', { className: 'mono', 'data-label': 'CPA Code', text: codeText }),
          el('td', { className: 'num', 'data-label': 'Amount', text: tx.amountCents !== null ? formatCents(tx.amountCents) : 'INVALID' }),
          el('td', { className: 'mono', 'data-label': 'Due Date', text: tx.dueDateIso ? `${tx.dueDateIso} (${tx.dueDateJulian})` : tx.dueDateJulian }),
          el('td', { className: 'mono', 'data-label': 'Routing', text: `${tx.institutionIdNumber} (${tx.institutionName})` }),
          el('td', { className: 'mono', 'data-label': 'Account', text: maskAccount(tx.accountNumber, state.revealAccounts) }),
          el('td', { 'data-label': 'Payee / Payor', text: tx.customerName }),
          el('td', { className: 'mono', 'data-label': 'Ref / Sundry', text: [tx.crossReferenceNumber, tx.sundryInfo].filter(Boolean).join(' · ') || '—' })
        ])
      );
    }
  }

  sliceSelect.addEventListener('change', () => {
    renderSlice(Number(sliceSelect.value) || 0, null);
  });

  exportCsvBtn.addEventListener('click', () => {
    if (!state.parsed || !state.parsed.transactions.length) return;
    const csv = exportParsedToSafeCsv(state.parsed);
    const stem = (state.fileName || 'cpa005-batch').replace(/\.[^.]+$/, '');
    triggerTextDownload(csv, `${stem}-audited.csv`, 'text/csv;charset=utf-8');
  });

  return { render };
}
