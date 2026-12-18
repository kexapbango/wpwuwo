// Empty pages of the main menu: Draw, Collection, Mission, Event, Mail and Notifications. Each one is a page `p-<id>` opened by its tab button in index.html (the Mail and Notifications tabs are hidden: the round icons at the top right click them). The title and the back arrow come from mainmenu.js (`NAMES`).
// Classic script, loaded after js/mainmenu.js. Each page gets its content when the feature is built.
(function () {
  const STUBS = { draw: 'Nothing to draw yet.', coll: '', mission: 'No missions yet.', event: 'No events right now.', mail: 'Your mailbox is empty.', notif: 'Nothing new.' };
  for (const id in STUBS) {
    const pg = document.createElement('div'); pg.className = 'page stub'; pg.id = 'p-' + id;
    pg.innerHTML = id === 'coll' ? '<div class="stile"><button id="cBook" data-go="mBook"><svg viewBox="0 0 24 24"><path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14"/></svg>Card Book</button></div>' : `<p class="empty">${STUBS[id]}</p>`;
    $('p-shop').before(pg);
  }
  $('cBook').onclick = () => $('mBook').click();      // the Card Book window opens over the page
})();
