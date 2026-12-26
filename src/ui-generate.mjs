// Tab 2: CSV to 1,464-Byte CPA 005 EFT Generator View.

import { formatCents, parseDollarsToCents } from './cents.mjs';
import { buildCpa005 } from './cpa005-builder.mjs';
import { CANADIAN_INSTITUTIONS, resolveTransactionRouting } from './cpa005-spec.mjs';
import { SAMPLE_TEMPLATE_CSV, parseEftCsv } from './csv-codec.mjs';
import { el, maskAccount, triggerAsciiDownload, triggerTextDownload } from './dom-utils.mjs';
import { DEFAULT_ORIGINATOR_CONFIG } from './samples.mjs';

export function createGenerateView(state, onInspectGenerated) {
  const csvInput = document.getElementById('csvFileInput');
  const loadSampleCsvBtn = document.getElementById('loadSampleCsvBtn');
  const downloadTemplateBtn = document.getElementById('downloadTemplateBtn');
  const statusEl = document.getElementById('genFileStatus');
  const summaryEl = document.getElementById('genSummary');
  const downloadEftBtn = document.getElementById('downloadEftBtn');
  const sendToInspectBtn = document.getElementById('sendToInspectBtn');
  const previewBody = document.getElementById('genPreviewBody');
  const bankPresetEl = document.getElementById('genBankPreset');

  const fields = {
    originatorId: document.getElementById('genOriginatorId'),
    fileCreationNumber: document.getElementById('genFcn'),
    creationDate: document.getElementById('genCreationDate'),
    destinationDataCentre: document.getElementById('genDataCentre'),
    currencyCode: document.getElementById('genCurrency'),
    framing: document.getElementById('genFraming'),
    originatorShortName: document.getElementById('genShortName'),
    originatorLongName: document.getElementById('genLongName'),
    returnsInstitutionId: document.getElementById('genRetRouting'),
    returnsAccountNumber: document.getElementById('genRetAccount')
  };

  let csvRows = [];
  let lastBuilt = null;
  let lastCsvName = '';

  function populatePresets() {
    bankPresetEl.textContent = '';
    bankPresetEl.appendChild(el('option', { value: '', text: 'Custom Data Centre' }));
    for (const fi of CANADIAN_INSTITUTIONS) {
      if (!fi.sampleDataCentre) continue;
      bankPresetEl.appendChild(
        el('option', { value: fi.sampleDataCentre, text: `${fi.short} (${fi.id}) — DC ${fi.sampleDataCentre}` })
      );
    }
    bankPresetEl.value = DEFAULT_ORIGINATOR_CONFIG.destinationDataCentre;
  }

  function applyDefaults() {
    fields.originatorId.value = DEFAULT_ORIGINATOR_CONFIG.originatorId;
    fields.fileCreationNumber.value = DEFAULT_ORIGINATOR_CONFIG.fileCreationNumber;
    fields.creationDate.value = DEFAULT_ORIGINATOR_CONFIG.creationDate;
    fields.destinationDataCentre.value = DEFAULT_ORIGINATOR_CONFIG.destinationDataCentre;
    fields.currencyCode.value = DEFAULT_ORIGINATOR_CONFIG.currencyCode;
    fields.framing.value = DEFAULT_ORIGINATOR_CONFIG.framing;
    fields.originatorShortName.value = DEFAULT_ORIGINATOR_CONFIG.originatorShortName;
    fields.originatorLongName.value = DEFAULT_ORIGINATOR_CONFIG.originatorLongName;
    fields.returnsInstitutionId.value = DEFAULT_ORIGINATOR_CONFIG.returnsInstitutionId;
    fields.returnsAccountNumber.value = DEFAULT_ORIGINATOR_CONFIG.returnsAccountNumber;
  }

  function readConfig() {
    return {
      originatorId: fields.originatorId.value,
      fileCreationNumber: fields.fileCreationNumber.value,
      creationDate: fields.creationDate.value,
      destinationDataCentre: fields.destinationDataCentre.value,
      currencyCode: fields.currencyCode.value,
      framing: fields.framing.value,
      originatorShortName: fields.originatorShortName.value,
      originatorLongName: fields.originatorLongName.value,
      returnsInstitutionId: fields.returnsInstitutionId.value,
      returnsAccountNumber: fields.returnsAccountNumber.value,
      settlementCode: '01'
    };
  }

  function rebuild() {
    previewBody.textContent = '';
    lastBuilt = null;
    downloadEftBtn.disabled = true;
    sendToInspectBtn.disabled = true;

    if (!csvRows.length) {
      summaryEl.textContent = 'Upload a payment CSV or load the 6-row Canadian sample to generate a 1,464-byte CPA 005 file.';
      return;
    }

    for (const row of csvRows) {
      let amtDisplay = row.amount;
      try {
        amtDisplay = formatCents(parseDollarsToCents(row.amount));
      } catch {
        amtDisplay = `ERR: ${row.amount}`;
      }
      let rt;
      try {
        rt = resolveTransactionRouting(row);
      } catch {
        rt = `ERR: ${row.institutionIdNumber || `${row.institutionId}-${row.transitNumber}`}`;
      }
      previewBody.appendChild(
        el('tr', {}, [
          el('td', { className: row.direction === 'C' ? 'tag-c' : 'tag-d', 'data-label': 'Dir', text: row.direction }),
          el('td', { className: 'mono', 'data-label': 'CPA Code', text: row.cpaCode }),
          el('td', { className: 'num', 'data-label': 'Amount', text: amtDisplay }),
          el('td', { className: 'mono', 'data-label': 'Due Date', text: row.dueDate }),
          el('td', { className: 'mono', 'data-label': 'Routing', text: rt }),
          el('td', { className: 'mono', 'data-label': 'Account', text: maskAccount(row.accountNumber, state.revealAccounts) }),
          el('td', { 'data-label': 'Payee / Payor', text: row.customerName }),
          el('td', { className: 'mono', 'data-label': 'Ref', text: row.crossReference || '—' })
        ])
      );
    }

    try {
      const cfg = readConfig();
      lastBuilt = buildCpa005(cfg, csvRows, { framing: cfg.framing });
      statusEl.className = 'notice';
      statusEl.textContent = `Ready (${lastCsvName}): ${lastBuilt.recordCount} logical records (${lastBuilt.byteLength.toLocaleString()} bytes · ${lastBuilt.framing}), zero floating-point drift.`;
      summaryEl.textContent = `Credits: ${lastBuilt.creditCount} (${formatCents(lastBuilt.creditCents, cfg.currencyCode)}) · Debits: ${lastBuilt.debitCount} (${formatCents(lastBuilt.debitCents, cfg.currencyCode)})`;
      downloadEftBtn.disabled = false;
      sendToInspectBtn.disabled = false;
    } catch (err) {
      statusEl.className = 'notice notice-err';
      statusEl.textContent = `Build blocked: ${err.message}`;
      summaryEl.textContent = 'Fix highlighted header or CSV values to build a bank-ready 1,464-byte file.';
    }
  }

  function loadCsvString(text, name) {
    try {
      csvRows = parseEftCsv(text);
      lastCsvName = name;
      rebuild();
    } catch (err) {
      csvRows = [];
      statusEl.className = 'notice notice-err';
      statusEl.textContent = `CSV parse error: ${err.message}`;
      rebuild();
    }
  }

  bankPresetEl.addEventListener('change', () => {
    if (bankPresetEl.value) {
      fields.destinationDataCentre.value = bankPresetEl.value;
      rebuild();
    }
  });

  for (const inputEl of Object.values(fields)) {
    inputEl.addEventListener('input', rebuild);
    inputEl.addEventListener('change', rebuild);
  }

  csvInput.addEventListener('change', async () => {
    const file = csvInput.files && csvInput.files[0];
    if (!file) return;
    const text = await file.text();
    loadCsvString(text, file.name);
  });

  loadSampleCsvBtn.addEventListener('click', () => {
    loadCsvString(SAMPLE_TEMPLATE_CSV, 'sample-canadian-eft-6-rows.csv');
  });

  downloadTemplateBtn.addEventListener('click', () => {
    triggerTextDownload('\uFEFF' + SAMPLE_TEMPLATE_CSV, 'eft005-canadian-template.csv', 'text/csv;charset=utf-8');
  });

  downloadEftBtn.addEventListener('click', () => {
    if (!lastBuilt) return;
    const fcn = String(fields.fileCreationNumber.value || '0001').replace(/\D/g, '').padStart(4, '0');
    triggerAsciiDownload(lastBuilt.text, `cpa005-fcn${fcn}.eft`);
  });

  sendToInspectBtn.addEventListener('click', () => {
    if (!lastBuilt) return;
    const fcn = String(fields.fileCreationNumber.value || '0001').replace(/\D/g, '').padStart(4, '0');
    onInspectGenerated(lastBuilt.text, `generated-cpa005-fcn${fcn}.eft`);
  });

  function clear() {
    csvRows = [];
    lastBuilt = null;
    lastCsvName = '';
    csvInput.value = '';
    applyDefaults();
    statusEl.className = 'notice';
    statusEl.textContent = 'RAM cleared. Upload a payment CSV or load the Canadian sample.';
    rebuild();
  }

  populatePresets();
  applyDefaults();

  return { render: rebuild, clear, loadCsvString };
}
