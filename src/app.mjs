// EFT005 Local v1.0.0 main browser controller (zero cookies, zero localStorage, RAM-only).

import { parseCpa005 } from './cpa005-parser.mjs';
import { validateCpa005 } from './cpa005-validator.mjs';
import { getSampleBatch } from './samples.mjs';
import { createGenerateView } from './ui-generate.mjs';
import { createInspectView } from './ui-inspect.mjs';
import { initPricingModal } from './ui-pricing.mjs';
import { createReconcileView } from './ui-reconcile.mjs';

const state = {
  fileName: '',
  rawText: '',
  parsed: null,
  validation: null,
  revealAccounts: false
};

const tabs = [...document.querySelectorAll('[data-tab]')];
const panels = {
  inspect: document.getElementById('panelInspect'),
  generate: document.getElementById('panelGenerate'),
  reconcile: document.getElementById('panelReconcile')
};

function switchTab(name) {
  for (const btn of tabs) {
    const active = btn.dataset.tab === name;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  }
  for (const [k, panel] of Object.entries(panels)) {
    if (panel) panel.hidden = k !== name;
  }
}

const inspectView = createInspectView(state);
const reconcileView = createReconcileView(state);
const generateView = createGenerateView(state, (generatedText, name) => {
  loadCpa005Input(generatedText, name);
  switchTab('inspect');
});

function loadCpa005Input(input, fileName) {
  state.fileName = fileName;
  state.rawText = typeof input === 'string' ? input : '';
  state.parsed = parseCpa005(input);
  state.validation = validateCpa005(state.parsed);
  inspectView.render();
  reconcileView.render();
}

for (const btn of tabs) {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
}

const eftFileInput = document.getElementById('eftFileInput');
if (eftFileInput) {
  eftFileInput.addEventListener('change', async () => {
    const file = eftFileInput.files && eftFileInput.files[0];
    if (!file) return;
    const buf = new Uint8Array(await file.arrayBuffer());
    loadCpa005Input(buf, file.name);
  });
}

for (const sampleBtn of document.querySelectorAll('[data-sample]')) {
  sampleBtn.addEventListener('click', () => {
    const sample = getSampleBatch(sampleBtn.dataset.sample);
    loadCpa005Input(sample.text, sample.fileName);
  });
}

const revealBtn = document.getElementById('revealAccountsBtn');
if (revealBtn) {
  revealBtn.addEventListener('click', () => {
    state.revealAccounts = !state.revealAccounts;
    revealBtn.textContent = state.revealAccounts ? 'Mask Accounts' : 'Reveal Accounts';
    inspectView.render();
    generateView.render();
  });
}

const clearRamBtn = document.getElementById('clearRamBtn');
if (clearRamBtn) {
  clearRamBtn.addEventListener('click', () => {
    state.fileName = '';
    state.rawText = '';
    state.parsed = null;
    state.validation = null;
    state.revealAccounts = false;
    if (revealBtn) revealBtn.textContent = 'Reveal Accounts';
    if (eftFileInput) eftFileInput.value = '';
    inspectView.render();
    generateView.clear();
    reconcileView.clear();
  });
}

initPricingModal();

// Honour optional hash shortcut (#generate / #reconcile) from SEO subpages
const hash = window.location.hash.replace('#', '');
if (hash === 'generate' || hash === 'reconcile') {
  switchTab(hash);
}

// Preload synthetic clean Canadian multi-bank sample on cold open (zero real PII)
const initial = getSampleBatch('clean');
loadCpa005Input(initial.text, initial.fileName);
