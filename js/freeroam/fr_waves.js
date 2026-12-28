// Free Roam waves (FREEROAM 2): buys each wave from a points budget, sends it in from off screen and warns of its side.
// freeroam.js creates it, calls step() and draw() in the waves setting and reset() on setup. Loaded before js/freeroam/freeroam.js.
(function () {
  const COST = { '': 1, fast: 2, hard: 2, bow: 2, caster: 3, heavy: 4 };      // [DRAFT]
  const WAVES = [{ type: 'front', budget: 6 }, { type: 'surround', budget: 10 }, { type: 'pincer', budget: 14 }];
  const RULE = { ranged: 2, heavy: 1, rest: 2, warn: 1, back: 3 };      // rest = s after the last one falls; back = s the pincer's second group trails

  // the whole budget, spent at random within the limits; no Heavy in the first wave
  function buy(budget, first) {
    const got = [], shooters = () => got.filter(k => k === 'bow' || k === 'caster').length;
    for (let left = budget; left > 0;) {
      const can = Object.keys(COST).filter(k => COST[k] <= left && !((k === 'bow' || k === 'caster') && shooters() >= RULE.ranged)
        && !(k === 'heavy' && (first || got.filter(x => x === 'heavy').length >= RULE.heavy)));
      const k = can[Math.floor(Math.random() * can.length)];
      got.push(k); left -= COST[k];
    }
    return got;
  }

  // env = { targets, spawn(key, side, i) }; side 1 = from the right, -1 = from the left
  function create(env) {
    const W = { n: 0, queue: [], text: '', textT: 0 };
    const say = text => { W.text = text; W.textT = 2; };
    function plan() {
      const wave = WAVES[W.n], keys = buy(wave.budget, W.n === 0), half = [keys.filter((k, i) => !(i % 2)), keys.filter((k, i) => i % 2)];
      const group = (list, side, t) => ({ keys: list, side, t });
      W.queue = wave.type === 'front' ? [group(keys, 1, RULE.rest)]
        : [group(half[0], 1, RULE.rest), group(half[1], -1, RULE.rest + (wave.type === 'pincer' ? RULE.back : 0))];
      W.n++;
    }
    W.say = say;
    W.fade = dt => { if (W.textT > 0) W.textT -= dt; };
    W.reset = () => Object.assign(W, { n: 0, queue: [], text: '', textT: 0 });
    W.step = dt => {
      const list = env.targets;
      for (let i = list.length - 1; i >= 0; i--) if (list[i].dead && list[i].deadT > 1.5) list.splice(i, 1);
      W.fade(dt);
      if (!W.queue.length && list.every(t => t.dead)) {
        if (W.n < WAVES.length) plan();
        else if (W.n === WAVES.length) { W.n++; W.queue = [{ keys: ['boss'], side: 1, t: RULE.rest }]; }      // the boss comes last, alone
        else if (W.n === WAVES.length + 1) { W.n++; say('Cleared!'); }
      }
      for (const g of [...W.queue]) if ((g.t -= dt) <= 0) {
        W.queue.splice(W.queue.indexOf(g), 1);
        if (g.side === 1 || WAVES[W.n - 1].type !== 'pincer') say(W.n > WAVES.length ? 'Boar King' : 'Wave ' + W.n);
        g.keys.forEach((k, i) => env.spawn(k, g.side, i));
      }
    };
    // co-op: the words and the sides now warned of; the friend's screen only draws them
    W.pack = () => [W.textT > 0 ? W.text : '', W.queue.filter(g => g.t <= RULE.warn).map(g => g.side)];
    W.apply = ([text, sides]) => Object.assign(W, { text, textT: text ? 1 : 0, queue: sides.map(side => ({ side, t: 0 })) });
    // screen px: the wave's number, and an arrow at the edge a group is about to come from
    W.draw = (ctx, width, height) => {
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = '#1b120d';
      if (W.textT > 0) { ctx.font = '900 26px system-ui, sans-serif'; ctx.fillStyle = '#f6e7c1'; ctx.strokeText(W.text, width / 2, height * .24); ctx.fillText(W.text, width / 2, height * .24); }
      for (const g of W.queue) if (g.t <= RULE.warn) {
        const x = g.side > 0 ? width - 26 : 26, y = height * .45;
        ctx.beginPath(); ctx.moveTo(x + g.side * 14, y); ctx.lineTo(x - g.side * 10, y - 20); ctx.lineTo(x - g.side * 10, y + 20); ctx.closePath();
        ctx.fillStyle = '#ff3b0a'; ctx.stroke(); ctx.fill();
      }
      ctx.restore();
    };
    return W;
  }

  window.FRWaves = { create, buy, COST, WAVES, RULE };
})();
