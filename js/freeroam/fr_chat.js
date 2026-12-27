// Two players: temporary room chat. A thin strip at the lower centre opens a small box; a tap outside closes it.
// Sent through FRNet.chat: the host writes rooms/CODE/chat, the friend pad/chat, so it goes when the room does.
(function () {
  const KEEP = 20, MAX = 80;
  let root = null, box, strip, list, input, log = [];

  const line = m => { const d = document.createElement('div'); d.textContent = m.name + ': ' + m.text; return d; };
  function paint() {
    strip.textContent = log.length ? line(log[log.length - 1]).textContent : 'Chat';
    list.replaceChildren(...log.map(line));
    list.scrollTop = list.scrollHeight;
  }
  function add(name, text) { log.push({ name: String(name).slice(0, 14), text: String(text).slice(0, MAX) }); if (log.length > KEEP) log.shift(); paint(); }
  // keep the open box above the keyboard: the game underneath does not move
  function lift() {
    const vv = window.visualViewport;
    const hid = vv && box.classList.contains('open') ? root.getBoundingClientRect().bottom - (vv.offsetTop + vv.height) : 0;
    box.style.bottom = Math.max(0, hid) + 6 + 'px';
    list.style.maxHeight = vv ? Math.max(22, Math.min(110, vv.height - 70)) + 'px' : '110px';
    list.scrollTop = list.scrollHeight;
  }
  function close() { box.classList.remove('open'); input.blur(); lift(); }

  function mount(el, myName) {
    root = el;
    const st = document.createElement('style');
    st.textContent = `
      #frChat { position: absolute; z-index: 7; left: 50%; transform: translateX(-50%); bottom: 6px; width: min(250px, 34%); display: none; color: #f6e7c1; font: 12px/18px system-ui, sans-serif; }
      #frChat.on { display: block; }
      #frChat .strip, #frChat .panel { background: rgba(18,13,9,.84); border: 1px solid #d4a84f; border-radius: 10px; }
      #frChat .strip { width: 100%; height: 22px; padding: 0 8px; color: inherit; font: inherit; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
      #frChat .panel { display: none; padding: 6px; }
      #frChat.open .strip { display: none; }
      #frChat.open .panel { display: block; }
      #frChat .list { overflow-y: auto; touch-action: pan-y; overflow-wrap: anywhere; }
      #frChat form { display: flex; gap: 4px; margin-top: 4px; }
      #frChat input { flex: 1; min-width: 0; padding: 3px 6px; font: 16px system-ui; border-radius: 6px; border: 1px solid #d4a84f; background: #120d09; color: #fff6de; user-select: text; -webkit-user-select: text; touch-action: auto; }
      #frChat form button { border-radius: 6px; border: 1px solid #d4a84f; background: #2a1e12; color: #f5d98e; }
    `;
    document.head.appendChild(st);
    box = document.createElement('div'); box.id = 'frChat';
    box.innerHTML = `<button type="button" class="strip"></button><div class="panel"><div class="list"></div><form><input maxlength="${MAX}" placeholder="type here…" enterkeyhint="send" autocomplete="off"><button>Send</button></form></div>`;
    [strip, list, input] = ['.strip', '.list', 'input'].map(s => box.querySelector(s));
    strip.onclick = () => { box.classList.add('open'); paint(); lift(); };
    box.querySelector('form').onsubmit = e => {
      e.preventDefault();
      const text = input.value.trim(), name = myName();
      if (!text || !FRNet.chat(name, text)) return;
      input.value = ''; add(name, text); close();
    };
    // touches and keys on the chat never reach the game
    for (const t of ['pointerdown', 'touchstart', 'touchmove', 'keydown', 'keyup']) box.addEventListener(t, e => e.stopPropagation());
    document.addEventListener('pointerdown', e => { if (box.classList.contains('open') && !box.contains(e.target)) close(); }, true);
    if (window.visualViewport) for (const t of ['resize', 'scroll']) visualViewport.addEventListener(t, lift);
    root.appendChild(box); paint();
    setInterval(() => {
      const on = FRNet.talk();
      box.classList.toggle('on', on);
      if (!on && box.classList.contains('open')) close();
    }, 250);
  }
  const clear = () => { log = []; if (box) { input.value = ''; close(); paint(); } };

  window.FRChat = { mount, add, clear };
})();
