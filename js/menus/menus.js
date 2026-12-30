// Menu button, Stats window, Settings, Glossary windows.
// Classic script, shares the globals of the core files (S, T, $, ...). Everything here runs after the core file has loaded.
// Glossary (Step 4d-4b)
let gloSel = 0;
function gloShow(k) {
  const [t, c, secs] = GLOSSARY[gloSel = k]; $('gloList').querySelectorAll('.gt').forEach((b, i) => b.classList.toggle('on', i === k));
  $('gloText').className = 'c-' + c; $('gloText').innerHTML = `<b>${t}</b>` + secs.map(([n, d, sc]) => `<h4 class="c-${sc}"><i></i>${n}</h4><p>${d}</p>`).join(''); $('gloText').scrollTop = 0;
}
function openGlossary() { $('gloList').innerHTML = GLOSSARY.map(([t, c], i) => `<button class="gt c-${c}" data-k="${i}"><i></i>${t}</button>`).join(''); gloShow(gloSel); $('gloOv').classList.add('on'); SFX('open_001'); }
$('gloList').onclick = e => { const b = e.target.closest('.gt'); if (b) { gloShow(+b.dataset.k); SFX('click_001'); } };
document.querySelectorAll('.gloBtn').forEach(b => b.onclick = openGlossary); $('gloClose').onclick = () => { $('gloOv').classList.remove('on'); SFX('close_001'); };

// Menu + full stat view (Step 4d-8a)
function statViews() {       // [{tab, title, sub(), html(), extra}] for your hero
  const v = [], p = stats(), h = hero();
  v.push({ tab: 'You', title: h.name, sub: () => `HP ${Math.round(p.maxhp)} · Threat ${r1(p.threat)}${domsOf(h).length ? ' · ' + domNames(h) : ''}`, html: () => statSheet(stats(), h, true), extra: [] });
  return v;
}
let stView = 0;
function renderStatView(keep) {
  const vs = statViews(); stView = Math.min(stView, vs.length - 1); const v = vs[stView];
  $('stTabs').innerHTML = vs.map((x, i) => `<button class="stab${i === stView ? ' on' : ''}" data-i="${i}">${x.tab}</button>`).join('');
  $('stTitle').textContent = v.title; $('stSub').textContent = v.sub();
  if (!keep) { $('stBody').innerHTML = v.html(); $('stAbil').innerHTML = v.extra.map(x => `<p>${kw(x)}</p>`).join(''); }
  $('stTabs').querySelectorAll('.stab').forEach(b => b.onclick = () => { stView = +b.dataset.i; renderStatView(); });
}
function openStats(i) { stView = i || 0; renderStatView(); $('statOv').classList.add('on'); SFX('open_001'); }
$('stClose').onclick = () => { $('statOv').classList.remove('on'); SFX('close_001'); };
setInterval(() => { if ($('statOv').classList.contains('on')) { const open = document.querySelector('#stBody .stip'); renderStatView(!!open); } }, 500);
const menuClose = () => $('menuDd').classList.remove('on');
document.addEventListener('click', e => { if (!e.target.closest('#menuDd')) menuClose(); });
$('mGlo').onclick = () => { menuClose(); openGlossary(); };
$('mSet').onclick = () => { menuClose(); $('setOv').classList.add('on'); SFX('open_001'); };
$('mStat').onclick = () => { menuClose(); openStats(0); };
$('setClose').onclick = () => { $('setOv').classList.remove('on'); SFX('close_001'); };

