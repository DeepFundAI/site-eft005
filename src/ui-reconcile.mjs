// Tab 3: Batch Reconciliation by Canadian FI & CPA Code + Routing/Julian Reference Checker.

import { formatCents, parseDollarsToCents } from './cents.mjs';
import { CPA_CODE_MAP, isValidRouting, lookupInstitution } from './cpa005-spec.mjs';
import { el, triggerTextDownload } from './dom-utils.mjs';
import { isValidJulian, isoToJulian, julianToIso } from './julian.mjs';

export function createReconcileView(state) {
  const badgeEl = document.getElementById('reconcileBadge');
  const fiBody = document.getElementById('reconcileFiBody');
  const codeBody = document.getElementById('reconcileCodeBody');
  const expectedCreditInput = document.getElementById('expectedCreditInput');
  const expectedDebitInput = document.getElementById('expectedDebitInput');
  const varianceMsg = document.getElementById('varianceMsg');
  const exportReconBtn = document.getElementById('exportReconBtn');
  const routingCheckInput = document.getElementById('routingCheckInput');
  const routingCheckOut = document.getElementById('routingCheckOut');
  const julianCheckInput = document.getElementById('julianCheckInput');
  const julianCheckOut = document.getElementById('julianCheckOut');

  function updateVariance() {
    if (!state.validation) {
      badgeEl.className = 'pill';
      badgeEl.textContent = 'NO BATCH';
      varianceMsg.textContent = 'Load or generate a CPA 005 batch to reconcile against your accounting ledger.';
      return;
    }
    const { creditCents, debitCents, currency } = state.validation.totals;
    let expC = creditCents;
    let expD = debitCents;
    try {
      if (expectedCreditInput.value.trim() !== '') expC = parseDollarsToCents(expectedCreditInput.value);
      if (expectedDebitInput.value.trim() !== '') expD = parseDollarsToCents(expectedDebitInput.value);
    } catch (err) {
      badgeEl.className = 'pill pill-err';
      badgeEl.textContent = 'INVALID INPUT';
      varianceMsg.textContent = err.message;
      return;
    }
    const diffC = creditCents - expC;
    const diffD = debitCents - expD;
    if (diffC === 0n && diffD === 0n) {
      badgeEl.className = 'pill pill-ok';
      badgeEl.textContent = 'BALANCED ($0.00)';
      varianceMsg.textContent = `Exact penny match: Credits ${formatCents(creditCents, currency)} · Debits ${formatCents(debitCents, currency)}.`;
    } else {
      badgeEl.className = 'pill pill-err';
      badgeEl.textContent = 'VARIANCE';
      varianceMsg.textContent = `Credit variance: ${formatCents(diffC, currency)} · Debit variance: ${formatCents(diffD, currency)}.`;
    }
  }

  function render() {
    fiBody.textContent = '';
    codeBody.textContent = '';
    if (!state.parsed || !state.validation) {
      exportReconBtn.disabled = true;
      updateVariance();
      return;
    }
    exportReconBtn.disabled = false;
    const { parsed, validation } = state;
    const cur = validation.totals.currency;

    const byFi = new Map();
    const byCode = new Map();
    for (const tx of parsed.transactions) {
      const fiKey = tx.institutionId;
      if (!byFi.has(fiKey)) {
        byFi.set(fiKey, { id: fiKey, name: tx.institutionName, cCnt: 0, cCents: 0n, dCnt: 0, dCents: 0n });
      }
      const fRow = byFi.get(fiKey);
      const amt = tx.amountCents || 0n;
      if (tx.direction === 'C') { fRow.cCnt++; fRow.cCents += amt; }
      else { fRow.dCnt++; fRow.dCents += amt; }

      const cKey = tx.transactionType;
      if (!byCode.has(cKey)) {
        const meta = CPA_CODE_MAP[cKey];
        byCode.set(cKey, { code: cKey, label: meta ? meta.label : 'Custom CPA Code', cnt: 0, cents: 0n });
      }
      const cRow = byCode.get(cKey);
      cRow.cnt++;
      cRow.cents += amt;
    }

    for (const row of [...byFi.values()].sort((a, b) => a.id.localeCompare(b.id))) {
      fiBody.appendChild(
        el('tr', {}, [
          el('td', { className: 'mono', 'data-label': 'FI ID', text: row.id }),
          el('td', { 'data-label': 'Institution', text: row.name }),
          el('td', { className: 'num', 'data-label': 'Credits', text: `${row.cCnt} · ${formatCents(row.cCents, cur)}` }),
          el('td', { className: 'num', 'data-label': 'Debits', text: `${row.dCnt} · ${formatCents(row.dCents, cur)}` }),
          el('td', { className: 'num', 'data-label': 'Gross Volume', text: formatCents(row.cCents + row.dCents, cur) })
        ])
      );
    }

    for (const row of [...byCode.values()].sort((a, b) => a.code.localeCompare(b.code))) {
      codeBody.appendChild(
        el('tr', {}, [
          el('td', { className: 'mono', 'data-label': 'CPA Code', text: row.code }),
          el('td', { 'data-label': 'Description', text: row.label }),
          el('td', { className: 'num', 'data-label': 'Items', text: String(row.cnt) }),
          el('td', { className: 'num', 'data-label': 'Total', text: formatCents(row.cents, cur) })
        ])
      );
    }
    updateVariance();
  }

  function checkRoutingLive() {
    const val = routingCheckInput.value.trim();
    if (!val) { routingCheckOut.textContent = 'Enter 9-digit 0IIITTTTT (e.g. 000312345).'; return; }
    if (!isValidRouting(val)) {
      routingCheckOut.textContent = `Invalid: "${val}" must start with 0 + 3-digit FI (non-000) + 5-digit Transit (non-00000).`;
      return;
    }
    const fi = lookupInstitution(val);
    routingCheckOut.textContent = `Valid: ${fi.name} · FI ${val.slice(1, 4)} · Branch Transit ${val.slice(4, 9)}`;
  }

  function checkJulianLive() {
    const val = julianCheckInput.value.trim();
    if (!val) { julianCheckOut.textContent = 'Enter YYYY-MM-DD or 0YYDDD.'; return; }
    if (/^0\d{5}$/.test(val)) {
      julianCheckOut.textContent = isValidJulian(val)
        ? `Valid CPA 005 Julian ${val} = ${julianToIso(val)}`
        : `Invalid Julian "${val}" (check leap-year 365/366 day limit).`;
      return;
    }
    try {
      const j = isoToJulian(val);
      julianCheckOut.textContent = `${val} = CPA 005 Julian ${j}`;
    } catch (err) {
      julianCheckOut.textContent = err.message;
    }
  }

  expectedCreditInput.addEventListener('input', updateVariance);
  expectedDebitInput.addEventListener('input', updateVariance);
  routingCheckInput.addEventListener('input', checkRoutingLive);
  julianCheckInput.addEventListener('input', checkJulianLive);

  exportReconBtn.addEventListener('click', () => {
    if (!state.parsed || !state.validation) return;
    const t = state.validation.totals;
    const report = {
      schemaVersion: 'eft005-reconciliation/1.0',
      fileName: state.fileName,
      currency: t.currency,
      auditOk: state.validation.ok,
      errorCount: state.validation.errorCount,
      recordCount: t.recordCount,
      creditCount: t.creditCount,
      creditCents: t.creditCents.toString(),
      debitCount: t.debitCount,
      debitCents: t.debitCents.toString()
    };
    triggerTextDownload(JSON.stringify(report, null, 2) + '\n', 'eft005-reconciliation.json', 'application/json');
  });

  function clear() {
    expectedCreditInput.value = '';
    expectedDebitInput.value = '';
    render();
  }

  checkRoutingLive();
  checkJulianLive();

  return { render, clear };
}
