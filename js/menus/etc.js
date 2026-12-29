// ETC page (BD2's ETC): a lobby hero's art on the left, long buttons on the right. The Menu icon of the main menu opens it through the hidden tab #tEtc (page p-etc; title and back arrow come from mainmenu.js).
// Rows open what the old Menu list held (Stats, Card Book, Settings, Boss Challenge), the Glossary as the Guide, the Account window, a Gift Code window and Credits.
// Gift codes: CODES (placeholders) -> a mail with the reward; S.codes = the codes already used.
// Classic script, loaded after js/menus/inbox.js; lobbyArt (js/menus/lobby.js) and sendMail (js/menus/inbox.js) are called only when a row or the page needs them.
(function () {
  const ic = d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
  const ROWS = [      // [id, label, icon]
    ['guide', 'Guide', 'M6 3h12a1 1 0 011 1v16H7a2 2 0 01-2-2V4a1 1 0 011-1zM5 18a2 2 0 012-2h12M12 7.5a2 2 0 11-.1 3.5c-.5.4-.9.8-.9 1.5M12 14.2v.1'],
    ['code', 'Gift Code', 'M4 10h16v10H4zM3 6h18v4H3zM12 6v14M12 6c-1-3-5-3-5-1s3 1 5 1zM12 6c1-3 5-3 5-1s-3 1-5 1z'],
    ['achv', 'Achievement', 'M7 4h10v5a5 5 0 01-10 0zM7 6H4v2a3 3 0 003 3M17 6h3v2a3 3 0 01-3 3M12 14v4M8 20h8'],
    ['music', 'BGM', 'M9 18V6l11-2v12M9 18a3 3 0 11-6 0 3 3 0 016 0zM20 16a3 3 0 11-6 0 3 3 0 016 0z'],
    ['stats', 'Stats', 'M5 20V11M12 20V4M19 20v-6'],
    ['book', 'Card Book', 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14'],
    ['chal', 'Boss Challenge', 'M5 19L17 7M14 4h6v6M4 20l3-1-2-2z'],
    ['skills', 'Arc skills', 'M12 3l2.5 6 6.5.5-5 4.3 1.6 6.4-5.6-3.5-5.6 3.5 1.6-6.4-5-4.3 6.5-.5z'],
    ['set', 'Setting', 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2l2 3 3.5-.5.5 3.5 3 2-2 3 .5 3.5-3.5.5-2 3-3-2-3 2-2-3-3.5-.5.5-3.5-2-3 3-2 .5-3.5L10 5z'],
    ['acct', 'Account', 'M12 4a4 4 0 100 8 4 4 0 000-8zM4 20a8 6 0 0116 0z'],
    ['credits', 'Credits', 'M12 3l2.5 5.5 6 .7-4.4 4.1 1.2 6-5.3-2.9-5.3 2.9 1.2-6L3.5 9.2l6-.7z'],
  ];
  const CODES = {      // [DRAFT] placeholder codes: the reward arrives by mail
    WANDERBLADE: { t: 'Gift code reward', b: 'Thank you for playing Wanderblade.', r: { coins: 500, junk: 200, cookie: 1 } },
  };
  const pg = document.createElement('div'); pg.className = 'page'; pg.id = 'p-etc';
  pg.innerHTML = `<img class="eArt" alt=""><div class="eList">${ROWS.map(r => `<button class="eRow" data-r="${r[0]}">${ic(r[2])}<i></i><span>${r[1]}</span></button>`).join('')}</div>`;
  $('p-shop').before(pg);
  const art = () => { const im = pg.querySelector('.eArt'), src = portrait('shopkeeper_sundress'); if (im.getAttribute('src') !== src) im.src = src; };
  const sync = () => { if (pg.classList.contains('on')) art(); pg.querySelector('[data-r="chal"]').classList.toggle('off', !advOn()); pg.querySelector('[data-r="skills"]').style.display = advOn() ? '' : 'none'; };
  $('tEtc').addEventListener('click', sync); setInterval(sync, 500);

  const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'codeOv';
  ov.innerHTML = `<div class="box win dlg"><div class="wh"><h3>Gift Code</h3><button class="wx" aria-label="Close">&#10005;</button></div><div class="wb"><p>Enter a gift code. The reward arrives in your Mailbox.</p><input class="cin" id="codeIn" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Gift code" aria-label="Gift code"></div><div class="wf"><button class="cbtn" id="codeGo">Register</button></div></div>`;
  $('msgOv').before(ov);      // under the message box, which reports a wrong code
  const shut = () => { ov.classList.remove('on'); SFX('close_001'); };
  ov.querySelector('.wx').onclick = shut;
  function register() {
    const code = $('codeIn').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!code) return;
    const c = CODES[code], used = S.codes || (S.codes = []);
    if (!c) return message('Gift Code', 'This code is not valid.');
    if (used.includes(code)) return message('Gift Code', 'This code has already been used.');
    if (!sendMail({ t: c.t, b: c.b, r: c.r })) return message('Gift Code', 'Your Mailbox is full. Make room and try again.');
    used.push(code); save(); $('codeIn').value = ''; shut();
    message('Gift Code', 'The reward was sent to your Mailbox.');
  }
  $('codeGo').onclick = register;
  $('codeIn').onkeydown = e => { if (e.key === 'Enter') register(); };

  const GO = {
    guide: () => openGlossary(),
    code: () => { $('codeIn').value = ''; ov.classList.add('on'); SFX('open_001'); },
    achv: () => $('tAchv').click(),
    music: () => { window.bgmFrom = 'etc'; $('tMusic').click(); },
    stats: () => $('mStat').click(),
    book: () => $('mBook').click(),
    chal: () => $('mChal').click(),
    skills: () => document.querySelector('.tab[data-p="skills"]').click(),
    set: () => $('mSet').click(),
    acct: () => Account.open(),      // js/core/account.js, loaded later
    credits: () => { window.bgmCredits = true; message('Credits', `<b>Wanderblade</b><br>Build ${VER}`).then(() => { window.bgmCredits = false; }); },
  };
  pg.querySelector('.eList').onclick = e => { const b = e.target.closest('.eRow'); if (b) { SFX('click_001'); GO[b.dataset.r](); } };
})();
