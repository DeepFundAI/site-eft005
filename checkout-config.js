// EFT005 Local v1.0.0 Free Preview configuration.
// Strictly locked to "free_preview" with checkoutEnabled: false and zero external network calls.
window.EFT005_CHECKOUT_CONFIG = Object.freeze({
  launchPhase: 'free_preview',
  productName: 'EFT005 Local',
  tagline: 'Client-Side Payments Canada Standard 005 (CPA 005) 1,464-Byte EFT Generator, Validator & Reverse Excel CSV Workbench',
  domain: 'https://eft005.deepfundai.com',
  supportEmail: 'support@deepfundai.com',
  checkoutEnabled: false,
  freeTier: {
    name: 'Free Preview Access',
    priceUsd: 0,
    plannedFreeLimitTransactions: 5,
    description: 'Up to 5 transactions preview & full local CPA 005 validation (full local preview unlocked while checkout is paused)',
    allowReverseInspection: true,
    allowCsvToCpa005Export: true,
    allowPreBankValidation: true,
    allowBatchReconciliation: true
  },
  plannedPricing: {
    soloLifetime: {
      name: 'Solo Business Lifetime License',
      priceUsd: 29,
      billing: 'one_time_lifetime',
      checkoutUrl: '',
      includes: [
        'Unlimited Canadian Direct Deposit (C) & PAD Debit (D) transactions per 1,464-byte CPA 005 batch',
        'Supports RBC, TD, BMO, Scotiabank, CIBC, National Bank, Tangerine & Desjardins (0IIITTTTT)',
        'Block (no newline), CRLF, and LF export framing with integer-cent Z-trailer balancing',
        'Reverse CPA 005 to formula-safe Excel CSV with UTF-8 BOM and routing reconciliation',
        'One-time purchase — no $15-$60/month EFT middleware lock-in'
      ]
    },
    firmLifetime: {
      name: 'Accounting & Property Firm License',
      priceUsd: 49,
      billing: 'one_time_lifetime',
      checkoutUrl: '',
      includes: [
        'Everything in Solo Business Lifetime License',
        'Unlimited client Originator IDs, Data Centres, and File Creation Numbers (0001-9999)',
        'Multi-seat offline desktop browser workflow for Canadian bookkeepers & property managers'
      ]
    },
    competitorAnchorNote:
      'One-time $29 Solo ($49 Firm) license vs. $180-$720/year recurring Canadian EFT file conversion software.'
  },
  legalDisclaimer:
    '100% browser-local processing enforced via CSP connect-src none. Canadian bank transit numbers, account numbers, and payment batches stay in RAM only and never leave your device. EFT005 Local is an independent formatting and pre-check tool, not affiliated with Payments Canada or any Canadian financial institution, and not banking or legal advice. Always upload a test file (FCN 0000 or bank sandbox) through your bank portal before releasing live funds.'
});
