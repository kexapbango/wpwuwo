// Weapon art data: the sheets of the weapon pack, and the fit numbers (grip, angle, size) that put a weapon in a hero's hand.
// Classic script, loaded after js/heroes/gear.js and before js/adventure/adventure.js. Only data and small helpers run at load; the debug fit screen is js/scene/fit.js.
// Rules are in GAME_DESIGN 5 (weapon art, defaults and exceptions); sheets are made by tools/pack_weapons.py into assets/weapons/<family>.png.

// The cells are the rigs' STANDARD weapon boxes (held melee weapons 400 x 128 with the hilt at the left end, bows 200 x 320), so a weapon replaces a rig's own weapon part by a plain image swap (tools/pack_weapons.py).
// One sheet per family: a grid, column = image - 1, row = design - 1, every cell w x h. `box` = the standard box a wider cell extends on its tip side (the spear's 512 cell holds 470 px spears; the left 400 x 128 lines up with the box), so it still swaps in.
// cols = how many images are packed: 5 = Common, Rare, Epic, Legendary, Magical (image = starting rarity + 1; a Magical item uses the 5th: gearLook).
const WPACK = {
  sword:  { w: 400, h: 128, cols: 5, rows: 8, name: 'Sword' },  saber: { w: 400, h: 128, cols: 5, rows: 8, name: 'Saber' },
  axe:    { w: 400, h: 128, cols: 5, rows: 8, name: 'Axe' },    cudgel: { w: 400, h: 128, cols: 5, rows: 8, name: 'Cudgel' },
  spear:  { w: 512, h: 128, box: [400, 128], cols: 5, rows: 8, name: 'Spear' },  dagger: { w: 400, h: 128, cols: 5, rows: 8, name: 'Dagger' },
  bow:    { w: 200, h: 320, cols: 5, rows: 8, name: 'Bow' },    staff: { w: 400, h: 128, cols: 5, rows: 8, name: 'Staff' },
  shield: { w: 160, h: 160, cols: 5, rows: 8, name: 'Shield' },
};
const WFAMS = Object.keys(WPACK);
// the motion a weapon family plays on any humanoid rig (GAME_DESIGN 5, Motions); the shield has none. The fit screen's "Weapon motion" chip uses it, and so will the attack once it follows the weapon.
const WMOTION = { sword: 'slash', axe: 'slash', dagger: 'slash', saber: 'slash', cudgel: 'slash', spear: 'thrust', bow: 'draw', staff: 'cast' };

// Which rig part a hero's weapon replaces (`part`, whose picture has the size `box`: a weapon whose sheet cell has the same size SWAPS in as it is, no numbers needed; any other weapon is hung on the hand with the fit numbers below), which part it hangs on (`at`: the hand that holds the weapon in the rig),  what that part really is (`tag`: the part names say "Sword" for everything, so the type is a tag set in the fit screen),
// and the parts that go away when another family is held (the Archer's arrow).
const WRIG = {
  ranger1: { part: 'Bow',   box: [200, 320], at: 'Left Hand', tag: 'bow',   hide: ['Arrow'] },
  ranger2: { part: 'Bow',   box: [200, 320], at: 'Left Hand', tag: 'bow',   hide: ['Arrow'] },
  ranger3: { part: 'Sword', box: [400, 128], at: 'Left Hand', tag: 'spear', hide: ['Arrow'], slashAt: [9, 151] },
};
// Every other chibi humanoid rig with a Sword part can hold weapons too: its entry is made here. `tag` = what its own weapon part really is [DRAFT, from the pictures]. `hide` = the Arrow that the draw copy borrows (js/scene/retarget.js).
const WTAG = { goblin: 'axe', orc: 'cudgel', ogre: 'axe', valkyrie1: 'sword', dark_oracle3: 'staff' };
for (const id in RIGS) if (!WRIG[id] && RIGS[id].type === 'chibi' && Rig.baseAt(id) != null && RIGS[id].anims.idle.tn.includes('Sword')) WRIG[id] = { part: 'Sword', box: [400, 128], at: 'Left Hand', tag: WTAG[id] || 'sword', hide: ['Arrow'] };
// `slashAt` (rigs that have a SlashFX part): the rig point the slash is scaled about when a shorter or longer weapon is held = the weapon hand at rest (design units).
const W_SLASH_REF = 360;      // the drawn weapon length (px) that the rig's own slash was made for = a sword

// The design (1..8) of each family that the game uses (Arc 1). The fit screen can change it; the export prints the new table.

// Fit numbers. gx, gy = the grip point on the weapon picture (0..1 from the top-left corner), which sits on the rig's weapon pivot (the hand);
// the weapon hangs on the hand part, whose origin is the hand's top-left corner, so x, y = 64, 64 is the middle of the hand; ang = degrees added to the hand's own angle (counter-clockwise; the hands are turned about 90, so -90 points a horizontal weapon forward); len = the long side of the weapon in design units (the hero is about 250 tall);
// flip = 1 mirrors the picture; x, y = a nudge of the hand in design units (y down); top = 1 draws the weapon in front of the whole hero, 0 in the weapon part's own place in the rig's order.
// Layers, the most specific wins: base -> family default (WFAM) -> WFIT.fam -> WFIT.des['family:design'] -> WFIT.rig['hero:family'] -> WFIT.rigdes['hero:family:design'].
// hand = 1 forces the hand fit even where the weapon would swap in (an exception).
const W_BASE = { gx: .02, gy: .52, ang: -90, len: 400, flip: 0, x: 64, y: 64, top: 1, hand: 0, dx: 0 };      // the standard melee box: the hilt is at (.02, .52) and the box is drawn 1:1
const WFAM = {
  // HOLD: the hand must grip the middle of the grip, not the guard. Every held melee family uses the sword's grip (middle at x 43 of the 400 box) except the saber (36) and the spear (gripped 80 in: the packer puts its butt at 28, as on the Warden's own spear, so the butt sits 52 px behind the hand and shows a little below it, wanted).
  // hand-fit weapons put that point on the hand (gx = grip / 400); a swapped weapon (the Warden) is moved along by dx = 80 - grip, because his hand sits 80 px along the part (the rig's own spear: dx 0).
  sword: { gx: .11, dx: 37 }, axe: { gx: .11, dx: 37 }, cudgel: { gx: .11, dx: 37 }, dagger: { gx: .11, dx: 37 }, staff: { gx: .11, dx: 37 },
  saber: { gx: .09, dx: 44 }, spear: { gx: .156, len: 512 },      // spear: grip 80 px in of its 512 cell, drawn 1:1
  bow: { gx: .68, gy: .5, len: 320 },        // the bow box: the grip is at (137, 160) of 200 x 320
  // the shield is an OFF-HAND item: it hangs on the rig's rear Right Hand, in front of everything, and replaces no weapon part. The numbers are copied from the Valkyrie rig (her Shield part, 160 x 160, pivot at the top-left,
  // measured against her Right Hand in her idle pose: x -42.6, y 14.5 in the hand's own axes, turned 19.1 degrees); the hero rigs have the same hand layout.
  shield: { gx: .5, gy: .5, len: 160, ang: 19.1, x: 59.2, y: 63.9, hand: 1, top: 1, at: 'Right Hand' },       // the grip is the centre of the 160 x 160 cell (the same place as before, worked out from the old corner grip)
};
const WFIT = { fam: { sword: { top: 0 }, dagger: { top: 0 }, bow: { hand: 0, gx: 0.49, gy: 0.51, top: 0 } }, des: {}, rig: { 'ranger2:dagger': { ang: 180, over: 'Left Arm' } }, rigdes: {} };       // numbers made in the fit screen and exported (family level)

// ---- numbers made in the fit screen are kept in this browser until they are exported into the lists above ----
const WKEY = 'wanderblade_wfit';
function wSave() { try { localStorage.setItem(WKEY, JSON.stringify({ fit: WFIT, tag: Object.fromEntries(Object.keys(WRIG).map(k => [k, WRIG[k].tag])) })); } catch (e) {} }
function wLocalClear() { try { localStorage.removeItem(WKEY); } catch (e) {} }
(function wLoad() {
  let o; try { o = JSON.parse(localStorage.getItem(WKEY) || 'null'); } catch (e) {}
  if (!o) return;
  for (const l of ['fam', 'des', 'rig', 'rigdes']) Object.assign(WFIT[l], (o.fit || {})[l] || {});
  for (const r in o.tag || {}) if (WRIG[r] && WPACK[o.tag[r]]) WRIG[r].tag = o.tag[r];
})();

// the fit of family fam, design d on hero rig `rig` (rig may be null: no hero exceptions)
function weaponFit(rig, fam, d) {
  const out = Object.assign({}, W_BASE, WFAM[fam] || {}, WFIT.fam[fam], WFIT.des[fam + ':' + d]);
  if (rig) Object.assign(out, WFIT.rig[rig + ':' + fam], WFIT.rigdes[rig + ':' + fam + ':' + d]);
  return out;
}

// the picture of a design: the sheet and the cell (image index 0..cols-1; a bigger index uses the last packed image)
const WSHEETS = {};
function weaponSheet(fam) {
  return WSHEETS[fam] || (WSHEETS[fam] = Object.assign(new Image(), { onerror() { console.warn('Weapon sheet missing: ' + fam); }, src: 'assets/weapons/' + fam + '.png?v=' + VER }));
}
function weaponCell(fam, d, imgIdx) {
  const p = WPACK[fam], c = Math.min(Math.max(imgIdx | 0, 0), p.cols - 1), r = Math.min(Math.max(d, 1), p.rows) - 1;
  return { img: weaponSheet(fam), sx: c * p.w, sy: r * p.h, sw: p.w, sh: p.h };
}
// the weapon of a gear item: its family, its design and the image of its STARTING rarity (0 Common .. 4 Magical; a Magical item passes 4)
function weaponArt(itemId, origin, d = 1) {
  const g = GEAR[itemId], fam = g && g.fam; if (!fam || !WPACK[fam]) return null;
  return Object.assign({ fam, design: d }, weaponCell(fam, d, origin || 0));
}
// the object Rig.draw takes as its last argument: draws the weapon in place of the hero's weapon part. extra = { always, mark }.
function weaponSpec(rig, fam, d, imgIdx, extra) {
  const wr = WRIG[rig]; if (!wr || !WPACK[fam]) return null;
  const f = weaponFit(rig, fam, d), c = weaponCell(fam, d, imgIdx), p = WPACK[fam];
  const off = fam === 'shield';                                          // the off-hand item: hangs on the other hand, no rig part is replaced
  const bx = p.box || [p.w, p.h], swap = !off && !f.hand && bx[0] === wr.box[0] && bx[1] === wr.box[1];          // same box as the rig's own part: a plain image swap
  const L = ((WLEN[fam] || [])[d - 1] || [])[c.sx / p.w], slash = off || fam === 'bow' || !L ? 0 : Math.min(1.15, Math.max(.6, L * (swap ? 1 : f.len / Math.max(p.w, p.h)) / W_SLASH_REF));    // the slash follows the drawn length
  return Object.assign({ name: off ? null : wr.part, at: wr.at, hide: off || fam === 'bow' ? [] : wr.hide, swap, ext: p.w / bx[0], slash, slashAt: wr.slashAt }, c, f, extra || {});
}
// Ghost weapons (GAME_DESIGN 5): what a hero holds while his weapon slot is empty. fam = the family it counts as, own = his own weapon part drawn always in the hand, pic = a picture made from his own part, none = the family's design 1, Common look.
const WGHOST = {
  ranger1: { fam: 'bow', own: true },                                          // his own bow (the arrow is a rig part)
  ranger2: { fam: 'dagger' },                                                  // the plainest dagger
  ranger3: { fam: 'spear', pic: 'assets/weapons/ghost_spear.png' },            // his own spear, the shaft lengthened to the 470 px of the spear designs (tools/ghost_spear.py)
  mimic: { fam: 'sword', own: true },                                          // his own spiked bat
  ph_raven: { fam: 'sword', own: true },                                       // his own sword
};
const WGIMG = {};
const wgImg = src => WGIMG[src] || (WGIMG[src] = Object.assign(new Image(), { src: src + '?v=' + VER }));
function heroGhost(def) {
  const g = WGHOST[def.spr], wr = WRIG[def.spr]; if (!g || !wr) return null;
  if (g.own) {                                                                 // the rig's own weapon part, swapped for itself so that it stays visible
    const a = RIGS[def.spr].anims.idle, o = a.ml[0].o.find(q => a.tn[q[2]] === wr.part), pt = o && RIGS[def.spr].parts[a.tl[o[2]][o[3]][9]]; if (!pt) return null;
    const im = wgImg(RIGS[def.spr].dir + pt.f); if (!im.complete) return null;
    return { name: wr.part, at: wr.at, hide: [], swap: true, ext: 1, slash: 0, slashAt: wr.slashAt, img: im, sx: 0, sy: 0, sw: pt.w, sh: pt.h, dx: 0, always: true };
  }
  if (!weaponSheet(g.fam).complete) return null;
  const sp = weaponSpec(def.spr, g.fam, 1, 0, { always: true }); if (!sp || !g.pic) return sp;
  const im = wgImg(g.pic); return im.complete ? Object.assign(sp, { img: im, sx: 0, sy: 0, sw: im.naturalWidth, sh: im.naturalHeight }) : null;
}
// What a hero holds: a chosen weapon look, else his own weapon (the ghost; its family: WGHOST, else the rig's own part's `tag`). Equipped gear never changes it.
const heroLook = def => null;      // later: the look picked for this hero, shaped like a gear item { id, r, d }
function heroHeld(def) {
  const tried = typeof FreeRoam !== 'undefined' && FreeRoam.isOpen() && typeof FRDebug !== 'undefined' && FRDebug.weapon(def.id);      // Free Roam Debug: design 1, Common
  if (tried) return { it: null, fam: tried, tried: true };
  const it = 'net' in def ? def.net : heroLook(def);
  return { it, fam: it ? GEAR[it.id].fam : (WGHOST[def.spr] || WRIG[def.spr] || {}).fam || (WRIG[def.spr] || {}).tag };
}
// The path of a thrown weapon (GAME_DESIGN 5): up fast, hangs a moment, falls onto the target. u = 0..1 of the flight; returns [x, y] (y up, design units); apex = the highest y allowed.
function thrownPath(u, x0, y0, x1, y1, apex) {
  const top = Math.max(apex, y0 + 60, y1 + 60); let px, y;
  if (u < .28) { const a = u / .28; px = .2 * a; y = y0 + (top - y0) * (1 - (1 - a) ** 3); }
  else if (u < .5) { px = .2 + .12 * (u - .28) / .22; y = top; }
  else { const b = (u - .5) / .5; px = .32 + .68 * b; y = top + (y1 - top) * b * b; }
  return [x0 + (x1 - x0) * px, y];
}
// The picture a hero throws: the weapon he holds (equipped or his ghost), spinning, except the spear, which points along its path; null = the plain knife shape (sheet still loading).
function heroThrown(def) {
  const sp = heroWeaponSpec(def); if (!sp || !sp.img) return null;
  return { img: sp.img, sx: sp.sx, sy: sp.sy, sw: sp.sw, sh: sp.sh, len: sp.len || sp.sw, s: RIGS[def.spr].s, spin: heroHeld(def).fam !== 'spear' };
}
// The attack animation: the hero's own (`atkAnim`, the Scout throws whatever he holds) wins, else the motion of the weapon family he holds (WMOTION).
function attackAnim(def) { return def.atkAnim || WMOTION[heroHeld(def).fam] || 'attack'; }
// What Rig.draw gets for the hero in the game: the chosen look or his ghost, always in the hand (design and rarity look); null = the rig's own part (the sheet is still loading, or a rig with no ghost).
function heroWeaponSpec(def) {
  const w = heroHeld(def);
  if (w.tried) return weaponSheet(w.fam).complete ? weaponSpec(def.spr, w.fam, 1, 0, { always: true }) : null;
  if (!w.it) return heroGhost(def);
  if (!WPACK[w.fam] || !weaponSheet(w.fam).complete) return null;
  return weaponSpec(def.spr, w.fam, gearD(w.it), gearLook(w.it), { always: true });
}
