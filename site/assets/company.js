/* Float: a company's own cycle. Reads data/ranking.json, fills the page with the company's real numbers,
   hands them to the street (window.FLOAT_NUM), then starts story.js. company.html?c=<SEC CIK> */
(async () => {
'use strict';
const $ = id => document.getElementById(id);
const money = v => v == null ? '–' : v >= 1e9 ? '$' + (v / 1e9).toFixed(v >= 1e10 ? 0 : 1) + 'bn' : '$' + Math.round(v / 1e6) + 'm';
const days = v => Math.round(v) + (Math.abs(Math.round(v)) === 1 ? ' day' : ' days');
const median = a => { const s = a.filter(x => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const cmp = (v, m, slowWord, fastWord) => m == null ? '' : v > m * 1.15 ? ` (${slowWord} than most in its industry: typical ${days(m)})` : v < m * .85 ? ` (${fastWord} than most in its industry: typical ${days(m)})` : ` (about typical for its industry: ${days(m)})`;
const cik = new URLSearchParams(location.search).get('c');
let d;
try { d = await (await fetch('data/ranking.json', { cache: 'no-cache' })).json(); } catch (e) { d = { companies: [] }; }
const r = d.companies.find(x => String(x.cik) === String(cik)) || d.companies[0];
if (!r) { document.querySelector('main').innerHTML = '<p style="padding:40px">Company data not available.</p>'; return; }
const peers = d.companies.filter(x => x.sector === r.sector);
const med = k => median(peers.map(x => x[k]));
document.title = `${r.name} · Float`;

/* headline */
$('h1').setAttribute('aria-label', `${r.name} pays its suppliers in ${days(r.dpo)} and holds ${money(r.float)} of their money.`);
$('hl1').textContent = `${r.name} pays its suppliers`;
$('hl2').textContent = `in ${days(r.dpo)}.`;
$('hl3').textContent = r.scf > 0 ? `A bank pays them sooner,` : `No bank program reported,`;
$('hl4').textContent = `holding ${money(r.float)}.`;
$('coLabel').textContent = r.ticker;

/* stages */
$('t1').innerHTML = r.dso != null
  ? `Customers pay ${r.name} in about <b>${days(r.dso)}</b> on average${cmp(r.dso, med('dso'), 'slower', 'faster')}.`
  : `${r.name} doesn't report receivables in a form we can read, so this stage has no number.`;
$('t2').innerHTML = `It takes <b>${days(r.dpo)}</b> to pay its suppliers${cmp(r.dpo, med('dpo'), 'slower', 'faster')}. Beyond a normal 30 days, that keeps <b>${money(r.float)}</b> of suppliers' money.` +
  (r.stretch != null && Math.abs(r.stretch) >= 1 ? ` That's ${r.stretch > 0 ? 'up' : 'down'} <b>${days(Math.abs(r.stretch))}</b> on the year before.` : '');
if (r.scf > 0) {
  $('t3').innerHTML = `It runs a <b>supplier finance program</b>: a bank pays suppliers early and ${r.name} pays the bank later. <b>${money(r.scf)}</b> was outstanding at year end${r.scf_share != null ? `, ${Math.round(r.scf_share * 100)}% of everything it owed suppliers` : ''}.`;
  $('tagProgram').textContent = `program: ${money(r.scf)}`;
  $('t5').innerHTML = r.bank_days != null
    ? `During the year it repaid the bank <b>${money(r.scf_repaid)}</b>. On average the bank waited about <b>${days(r.bank_days)}</b> for its money${r.bank_days > r.dpo ? `, longer than ${r.name}'s suppliers wait` : ''}.`
    : `${r.name} doesn't report how much it repaid the bank during the year, so this stage has no number yet.`;
  $('bankWait').textContent = r.bank_days != null ? `~${Math.round(r.bank_days)} DAYS` : 'NOT REPORTED';
} else {
  $('s3').remove(); $('s5').remove();
  $('bankLabel').textContent = 'no bank program';
}
const ccc = r.ccc;
$('t6').innerHTML = ccc != null
  ? `From buying stock to collecting cash takes ${r.name} <b>${days(ccc)}</b> net of what it owes suppliers (its cash conversion cycle; typical for its industry: ${days(med('ccc') ?? 0)}). ${ccc < 0 ? 'Below zero means suppliers are funding part of its business.' : ''}`
  : `Days to pay suppliers: <b>${days(r.dpo)}</b>. The other stages aren't all reported, so there's no whole-cycle number.`;
$('src').innerHTML = r.source && r.source.url ? `Source: <a href="${r.source.url}" target="_blank" rel="noopener" style="color:inherit">${r.source.form} filed ${r.source.filed}</a>, year to ${r.year_end}.` : '';

/* the numbers, plainly, and the history */
const fact = (k, v, note) => `<div class="fact"><span>${k}</span><b>${v}</b>${note ? `<small>${note}</small>` : ''}</div>`;
$('facts').innerHTML = [
  fact('Days to pay suppliers', days(r.dpo), med('dpo') != null ? `industry typical ${days(med('dpo'))}` : ''),
  fact('Money held beyond 30 days', money(r.float), ''),
  fact('Change vs last year', r.stretch == null ? '–' : (r.stretch > 0 ? '+' : '') + days(r.stretch), r.stretch > 0 ? 'pays later' : r.stretch < 0 ? 'pays sooner' : ''),
  fact('Days to collect from customers', r.dso == null ? '–' : days(r.dso), ''),
  fact('Days of stock', r.dio == null ? '–' : days(r.dio), ''),
  fact('Cash cycle', r.ccc == null ? '–' : days(r.ccc), r.ccc != null && r.ccc < 0 ? 'suppliers fund part of it' : ''),
  fact('Supplier finance program', r.scf > 0 ? money(r.scf) : 'none reported', r.scf_share != null ? Math.round(r.scf_share * 100) + '% of what it owes suppliers' : ''),
  fact('Repaid to the bank in the year', r.scf_repaid ? money(r.scf_repaid) : '–', ''),
  fact('Days the bank waits', r.bank_days != null ? days(r.bank_days) : '–', ''),
  fact('Owed to suppliers', money(r.payables), `cost of sales ${money(r.cost_of_sales)}`),
].join('') + (r.notes && r.notes.length ? `<p class="fine">* ${r.notes.join('; ')}</p>` : '');
const h = (r.history || []).filter(x => x.dpo != null).slice(0, 10).reverse();
if (h.length) {
  const mx = Math.max(...h.map(x => x.dpo)), W = 64;
  $('history').innerHTML = `<svg viewBox="0 0 ${h.length * W} 190" class="hist" role="img" aria-label="Days to pay by year">` + h.map((x, i) => {
    const bh = x.dpo / mx * 140, prev = h[i - 1], up = prev && x.dpo > prev.dpo + 2, dn = prev && x.dpo < prev.dpo - 2;
    return `<rect x="${i * W + 10}" y="${160 - bh}" width="${W - 20}" height="${bh}" fill="${up ? '#d93a2e' : dn ? '#3f9a5c' : '#141414'}"/>
      <text x="${i * W + W / 2}" y="${154 - bh}" text-anchor="middle">${Math.round(x.dpo)}</text>
      <text x="${i * W + W / 2}" y="182" text-anchor="middle" class="yr">${x.end.slice(0, 4)}</text>`;
  }).join('') + '</svg><p class="fine">Red: longer than the year before. Green: shorter. Black: about the same.</p>';
}

/* hand the real numbers to the street, then start it */
window.FLOAT_NUM = { perDay: r.cost_of_sales / 365, terms: Math.round(r.dpo) };
const sc = document.createElement('script'); sc.src = 'assets/story.js'; document.body.append(sc);
})();
