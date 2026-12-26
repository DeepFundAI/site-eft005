// Safe DOM builders, download trigger, and account masking helpers.

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = String(v);
    else if (k.startsWith('data-')) node.setAttribute(k, String(v));
    else if (k === 'onclick' && typeof v === 'function') node.addEventListener('click', v);
    else node.setAttribute(k, String(v));
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child === null || child === undefined) continue;
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

export function maskAccount(acct, reveal) {
  const s = String(acct ?? '').trim();
  if (!s) return '—';
  if (reveal || s.length <= 4) return s;
  return `${'*'.repeat(Math.max(2, s.length - 4))}${s.slice(-4)}`;
}

export function triggerTextDownload(content, filename, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.hidden = true;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    a.remove();
  }, 500);
}

export function triggerAsciiDownload(asciiText, filename) {
  const bytes = new Uint8Array(asciiText.length);
  for (let i = 0; i < asciiText.length; i++) {
    bytes[i] = asciiText.charCodeAt(i) & 0xff;
  }
  const blob = new Blob([bytes], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.hidden = true;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    a.remove();
  }, 500);
}
