// Pricing & Compliance Modal driven by window.EFT005_CHECKOUT_CONFIG.

import { el } from './dom-utils.mjs';

export function initPricingModal() {
  const openBtn = document.getElementById('openPricingBtn');
  const modal = document.getElementById('pricingModal');
  const body = document.getElementById('pricingBody');
  const closeBtn = document.getElementById('closePricingBtn');
  if (!openBtn || !modal || !body || !closeBtn) return;

  function renderPricing() {
    const cfg = window.EFT005_CHECKOUT_CONFIG || {};
    const planned = cfg.plannedPricing || {};
    const solo = planned.soloLifetime || { name: 'Solo Business Lifetime', priceUsd: 29, includes: [] };
    const firm = planned.firmLifetime || { name: 'Accounting & Property Firm', priceUsd: 49, includes: [] };
    body.textContent = '';

    body.appendChild(
      el('div', { className: 'notice' }, [
        el('strong', { text: 'Free Preview Active ($0 today): ' }),
        document.createTextNode(
          (cfg.freeTier && cfg.freeTier.description) ||
          'Up to 5 transactions preview & full local validation. Online checkout is paused during Free Preview.'
        )
      ])
    );

    const grid = el('div', { className: 'pricing-grid' }, [
      el('div', { className: 'price-tier' }, [
        el('h4', { text: solo.name }),
        el('div', { className: 'price-num', text: `$${solo.priceUsd} USD` }),
        el('div', { className: 'field-hint', text: 'Planned one-time lifetime license · Checkout paused' }),
        el('ul', {}, (solo.includes || []).map((line) => el('li', { text: line })))
      ]),
      el('div', { className: 'price-tier' }, [
        el('h4', { text: firm.name }),
        el('div', { className: 'price-num', text: `$${firm.priceUsd} USD` }),
        el('div', { className: 'field-hint', text: 'Planned one-time multi-client license · Checkout paused' }),
        el('ul', {}, (firm.includes || []).map((line) => el('li', { text: line })))
      ])
    ]);
    body.appendChild(grid);

    if (planned.competitorAnchorNote) {
      body.appendChild(el('p', { className: 'field-hint', text: planned.competitorAnchorNote }));
    }
    body.appendChild(
      el('div', { className: 'disclaimer-box' }, [
        el('p', { text: cfg.legalDisclaimer || '100% client-side in-RAM processing.' }),
        el('p', { text: `Support: ${cfg.supportEmail || 'support@deepfundai.com'}` })
      ])
    );
  }

  function open() {
    renderPricing();
    modal.hidden = false;
    closeBtn.focus();
  }

  function close() {
    modal.hidden = true;
  }

  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) close();
  });
}
