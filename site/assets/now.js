/* Float · Now: the latest changes, newest filing first, as cards like Ripple's (what changed / why it matters / who's affected). */
(async () => {
'use strict';
const { esc, money, days, data } = window.Float;
let d; try { d = await data; } catch (e) { document.getElementById('changes').innerHTML = '<p>Data arrives with the first daily run.</p>'; return; }
const C = d.companies;
const total = C.reduce((a, r) => a + (r.float || 0), 0), scf = C.reduce((a, r) => a + (r.scf || 0), 0);
document.getElementById('totals').innerHTML = `Right now: <b>${money(total)}</b> of suppliers' money held beyond 30 days by ${C.length} companies · <b>${money(scf)}</b> in bank programs.`;

const today = new Date(d.generated + 'T00:00:00Z'), ago = s => Math.round((today - new Date(s + 'T00:00:00Z')) / 864e5);
const recent = C.filter(r => r.source && r.source.filed).sort((a, b) => b.source.filed.localeCompare(a.source.filed));
const season = recent.filter(r => ago(r.source.filed) <= 120);
const later = season.filter(r => r.stretch >= 3).length, sooner = season.filter(r => r.stretch <= -3).length;
document.getElementById('season').textContent = `Last 120 days: ${season.length} annual reports · ${later} pay later · ${sooner} pay sooner`;

function card(r) {
  const st = r.stretch, kind = st == null ? 'steady' : st >= 3 ? 'later' : st <= -3 ? 'sooner' : 'steady';
  const head = kind === 'later' ? `${r.name} now pays suppliers in ${days(r.dpo)}, ${days(st)} later than a year before.`
    : kind === 'sooner' ? `${r.name} now pays suppliers in ${days(r.dpo)}, ${days(-st)} sooner than a year before.`
    : `${r.name} pays suppliers in ${days(r.dpo)}, about the same as a year before.`;
  const why = (r.float ? `It holds ${money(r.float)} of suppliers' money beyond a normal 30 days.` : `It pays within about a month, so it holds little of its suppliers' money.`) +
    (r.scf ? ` A bank program covers ${money(r.scf)}${r.bank_days ? `; the bank waits about ${days(r.bank_days)} to be repaid` : ''}.` : '');
  const who = `Its suppliers${r.scf ? ', and the bank that pays them early' : ''}.`;
  const tag = kind === 'later' ? '<span class="tag-k later">Pays later</span>' : kind === 'sooner' ? '<span class="tag-k sooner">Pays sooner</span>' : '<span class="tag-k">New report</span>';
  return `<article class="chg ${kind}">
    <p class="chg-meta">${tag} <span>${esc(r.source.form)} filed ${esc(r.source.filed)}</span></p>
    <h3><a href="company.html?c=${r.cik}">${esc(head)}</a></h3>
    <ol>
      <li><b>What changed</b>${esc(head)}</li>
      <li><b>Why it matters</b>${esc(why)}</li>
      <li><b>Who's affected</b>${esc(who)}</li>
    </ol>
    <p class="chg-foot"><a href="company.html?c=${r.cik}">See ${esc(r.name)}'s cycle →</a> · <a href="${esc(r.source.url)}" target="_blank" rel="noopener">filing</a></p>
  </article>`;
}
document.getElementById('changes').innerHTML = recent.slice(0, 18).map(card).join('');
})();
