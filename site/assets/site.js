/* Float: shared bits for every page — the menu's current page, one data load, the company lookup, formatters. */
(() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = v => v == null ? '–' : Math.abs(v) >= 1e12 ? '$' + (v / 1e12).toFixed(2) + ' trillion' : Math.abs(v) >= 1e9 ? '$' + (v / 1e9).toFixed(Math.abs(v) >= 1e10 ? 0 : 1) + 'bn' : '$' + Math.round(v / 1e6) + 'm';
const days = v => v == null ? '–' : Math.round(v) + (Math.abs(Math.round(v)) === 1 ? ' day' : ' days');
const data = fetch('data/ranking.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : Promise.reject(r.status));
window.Float = { esc, money, days, data };

const page = (document.body.className.match(/page-(\w+)/) || [])[1];
for (const a of document.querySelectorAll('.topbar nav a')) if (a.dataset.nav === page) a.setAttribute('aria-current', 'page');

data.then(d => {
  const input = document.getElementById('lookup'), list = document.getElementById('lookup-list');
  if (!input) return;
  list.innerHTML = d.companies.map(r => `<option value="${esc(r.name)}">${esc(r.ticker)}</option>`).join('');
  const go = () => { const v = input.value.trim().toLowerCase(); const r = d.companies.find(x => x.name.toLowerCase() === v || x.ticker.toLowerCase() === v); if (r) location.href = 'company.html?c=' + r.cik; };
  input.addEventListener('change', go); input.form.addEventListener('submit', go);
}).catch(() => {});
})();
