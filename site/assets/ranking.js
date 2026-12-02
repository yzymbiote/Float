/* Float: the ranking. "These companies are holding their suppliers' money."
   Reads data/ranking.json (written by `python -m pipeline export`). One row per company; the bar is a line of
   cut-out notes. Sort by money held, days to pay, supplier finance, or stretch; filter by industry. */
(() => {
'use strict';
const root = document.getElementById('ranking');
if (!root) return;
const list = root.querySelector('.rows'), more = root.querySelector('.more'), sortBar = root.querySelector('.sorts');
const sectorSel = root.querySelector('#sector'), unitNote = root.querySelector('.unit'), leftOut = root.querySelector('.left-out');
const SHOW = 25;

const SORTS = {
  float: { label: 'money held', key: r => r.float, bar: r => r.float, fmt: r => money(r.float), sub: r => `pays in ${Math.round(r.dpo)} days`, unit: v => `each note ≈ ${money(v)}` },
  dpo: { label: 'days to pay', key: r => r.dpo, bar: r => r.dpo, fmt: r => `${Math.round(r.dpo)} days`, sub: r => `${money(r.float)} held`, unit: v => `each note ≈ ${Math.round(v)} days` },
  scf: { label: 'supplier finance', key: r => r.scf, bar: r => r.scf, fmt: r => money(r.scf), sub: r => r.scf_share != null ? `${Math.round(r.scf_share * 100)}% of what it owes suppliers` : '', unit: v => `each note ≈ ${money(v)}`, only: r => r.scf > 0 },
  stretch: { label: 'biggest stretch', key: r => r.stretch, bar: r => r.stretch, fmt: r => `+${r.stretch.toFixed(1)} days`, sub: r => `now ${Math.round(r.dpo)} days to pay`, unit: v => `each note ≈ ${v.toFixed(1)} days longer`, only: r => r.stretch > 0 },
};
let data = null, sort = 'float', sector = '', showAll = false;

function money(v) {
  if (v == null) return '–';
  const a = Math.abs(v);
  return a >= 1e9 ? `$${(v / 1e9).toFixed(a >= 1e10 ? 0 : 1)}bn` : a >= 1e6 ? `$${Math.round(v / 1e6)}m` : `$${Math.round(v)}`;
}
function yearLabel(end) {
  const d = new Date(end + 'T00:00:00Z');
  return 'year to ' + d.toLocaleString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function render() {
  const S = SORTS[sort];
  let rows = data.companies.filter(r => (!sector || r.sector === sector) && S.key(r) != null && (!S.only || S.only(r)));
  rows.sort((a, b) => S.key(b) - S.key(a));
  const top = rows.length ? S.bar(rows[0]) : 1, NOTES = 24, unit = top / NOTES;
  unitNote.textContent = rows.length ? S.unit(unit) : '';
  const shown = showAll ? rows : rows.slice(0, SHOW);
  list.innerHTML = shown.map((r, i) => {
    const n = Math.max(1, Math.round(S.bar(r) / unit));
    const flag = r.notes && r.notes.length ? `<abbr class="flag" title="${esc(r.notes.join('; '))}">*</abbr>` : '';
    const scf = r.scf > 0 && sort !== 'scf' ? `<span class="chip scf">bank program ${money(r.scf)}</span>` : '';
    const st = r.stretch != null && Math.abs(r.stretch) >= 1 && sort !== 'stretch' ? `<span class="chip ${r.stretch > 0 ? 'up' : 'down'}">${r.stretch > 0 ? '+' : ''}${r.stretch.toFixed(0)} ${Math.abs(Math.round(r.stretch)) === 1 ? 'day' : 'days'} vs last year</span>` : '';
    const src = r.source && r.source.url ? `<a href="${esc(r.source.url)}" target="_blank" rel="noopener">${esc(r.source.form)} filed ${esc(r.source.filed)}</a>` : '';
    return `<li class="row" style="--r:${((i * 37) % 7 - 3) * .25}deg">
      <span class="rank">${i + 1}</span>
      <span class="who"><a class="co" href="company.html?c=${r.cik}"><b>${esc(r.name)}</b></a>${flag} <small>${esc(r.ticker)} · ${esc(r.sector)}</small></span>
      <span class="bar" style="--n:${n}" role="img" aria-label="${esc(S.fmt(r))}"></span>
      <span class="num"><b>${esc(S.fmt(r))}</b><small>${esc(S.sub(r))}</small></span>
      <span class="meta">${scf}${st}<span class="src">${yearLabel(r.year_end)} · ${src}</span></span>
    </li>`;
  }).join('');
  more.hidden = rows.length <= SHOW;
  more.textContent = showAll ? 'show top 25' : `show all ${rows.length}`;
  for (const b of sortBar.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.sort === sort));
}

function init(d) {
  data = d;
  root.classList.toggle('is-sample', !!d.sample);
  sortBar.innerHTML = Object.entries(SORTS).map(([k, s]) => `<button type="button" data-sort="${k}" aria-pressed="false">${s.label}</button>`).join('');
  sortBar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { sort = b.dataset.sort; render(); } });
  const sectors = [...new Set(d.companies.map(r => r.sector))].sort();
  sectorSel.innerHTML = '<option value="">every industry</option>' + sectors.map(s => `<option>${esc(s)}</option>`).join('');
  sectorSel.addEventListener('change', () => { sector = sectorSel.value; render(); });
  more.addEventListener('click', () => { showAll = !showAll; render(); });
  root.querySelector('.count').textContent = d.companies.length;
  root.querySelector('.updated').textContent = d.generated;
  leftOut.querySelector('summary span').textContent = d.left_out.length;
  leftOut.querySelector('ul').innerHTML = d.left_out.map(x => `<li><b>${esc(x.name)}</b> (${esc(x.ticker)}): ${esc(x.why)}</li>`).join('');
  render();
}

/* the front-page "look up a company" box */
function lookup(d) {
  const input = document.getElementById('lookup'), list = document.getElementById('lookup-list');
  if (!input) return;
  list.innerHTML = d.companies.map(r => `<option value="${esc(r.name)}">${esc(r.ticker)}</option>`).join('');
  const go = () => { const v = input.value.trim().toLowerCase(); const r = d.companies.find(x => x.name.toLowerCase() === v || x.ticker.toLowerCase() === v); if (r) location.href = 'company.html?c=' + r.cik; };
  input.addEventListener('change', go); input.form.addEventListener('submit', go);
}
fetch('data/ranking.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(d => { lookup(d); init(d); })
  .catch(() => { list.innerHTML = '<li class="empty">The company numbers arrive with the first daily data run.</li>'; more.hidden = true; });
})();
