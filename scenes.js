// Dein Videospiel – animated pixel-art scenes. All art is drawn in code (no image files, no libraries).
// Usage: <canvas data-scene="hero|wedding|anniversary|birthday|proposal|farewell|footer|icon-talk|icon-build|icon-gift">
(() => {
  'use strict';

  // ---------- palette ----------
  const K = '#1d1b2e';            // ink
  const HEART = '#ff5d73', HEART_D = '#c93a52', HEART_L = '#ffb3bf';
  const GOLD = '#ffcc33', GOLD_D = '#d18f12', GOLD_L = '#fff0a8';
  const WHITE = '#ffffff';
  const SKIN = ['#f2c49b', '#d9a074', '#a86b45', '#7a4a2e'];

  // ---------- helpers ----------
  const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.floor(x), Math.floor(y), w, h); };
  const P = (c, x, y, col) => R(c, x, y, 1, 1, col);
  function spr(c, rows, pal, x, y, flip = false) {
    x = Math.floor(x); y = Math.floor(y);
    const w = Math.max(...rows.map((r) => r.length));
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      for (let i = 0; i < row.length; i++) {
        const col = pal[row[i]];
        if (!col) continue;
        c.fillStyle = col;
        c.fillRect(x + (flip ? w - 1 - i : i), y + j, 1, 1);
      }
    }
  }
  function rand(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const mod = (a, n) => ((a % n) + n) % n;
  // horizontal colour bands with a dithered seam (classic pixel sky)
  function bands(c, w, top, bottom, cols) {
    const bh = (bottom - top) / cols.length;
    cols.forEach((col, i) => R(c, 0, top + i * bh, w, Math.ceil(bh) + 1, col));
    for (let i = 1; i < cols.length; i++) {
      const y = Math.floor(top + i * bh);
      for (let x = 0; x < w; x += 2) { P(c, x, y - 1, cols[i]); P(c, x + 1, y, cols[i - 1]); }
    }
  }
  function hills(c, w, h, base, amp, period, off, col) {
    for (let x = 0; x < w; x++) {
      const y = Math.floor(base - (Math.sin((x + off) / period) * 0.6 + Math.sin((x + off) / (period * 0.43)) * 0.4 + 1) * amp);
      R(c, x, y, 1, h - y, col);
    }
  }
  function disc(c, cx, cy, r, col) {
    for (let y = -r; y <= r; y++) { const hw = Math.floor(Math.sqrt(r * r - y * y)); R(c, cx - hw, cy + y, hw * 2 + 1, 1, col); }
  }

  // ---------- small sprites ----------
  const S_HEART = ['.rr.rr.', 'rlrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];
  const S_HEART_S = ['rr.rr', 'rrrrr', '.rrr.', '..r..'];
  const PAL_HEART = { r: HEART, l: HEART_L };
  const S_CLOUD = ['....WWW.......', '..WWWWWWW.WW..', '.WWWWWWWWWWWW.', 'WWWWWWWWWWWWWW', '.SSSSSSSSSSSS.'];
  const S_CLOUD_S = ['..WWW...', '.WWWWWW.', 'WWWWWWWW', '.SSSSSS.'];
  const PAL_CLOUD = { W: WHITE, S: '#d6ecff' };
  const S_BLOCK = [
    'KKKKKKKKKKKK', 'KyyyyyyyyyyK', 'KyYYYYYYYYoK', 'KyYrrYYrrYoK', 'KyYrrrrrrYoK', 'KyYrrrrrrYoK',
    'KyYYrrrrYYoK', 'KyYYYrrYYYoK', 'KyYYYYYYYYoK', 'KyYYYYYYYYoK', 'KooooooooooK', 'KKKKKKKKKKKK'];
  const PAL_BLOCK = { K, y: GOLD_L, Y: GOLD, o: GOLD_D, r: HEART };
  const S_BIRD = [['k.....k', '.kk.kk.', '...k...'], ['.......', 'kkk.kkk', '...k...']];

  function heart(c, x, y, small) { spr(c, small ? S_HEART_S : S_HEART, PAL_HEART, x, y); }
  function coin(c, x, y, t) {
    const w = [6, 4, 2, 4][Math.floor(t * 8) % 4], ox = x + (6 - w) / 2;
    R(c, ox, y, w, 8, GOLD_D); R(c, ox + (w > 2 ? 1 : 0), y + 1, Math.max(w - 2, 1), 6, GOLD);
    if (w > 2) R(c, ox + 1, y + 1, 1, 3, GOLD_L);
  }
  function sparkle(c, x, y, f, col = WHITE) { // f 0..3
    if (f === 0) P(c, x, y, col);
    else if (f === 1 || f === 3) { P(c, x, y, col); P(c, x - 1, y, col); P(c, x + 1, y, col); P(c, x, y - 1, col); P(c, x, y + 1, col); }
    else { P(c, x, y, col); for (let i = 1; i <= 2; i++) { P(c, x - i, y, col); P(c, x + i, y, col); P(c, x, y - i, col); P(c, x, y + i, col); } }
  }
  function bird(c, x, y, t) { spr(c, S_BIRD[Math.floor(t * 4) % 2], { k: K }, x, y); }

  // ---------- people (8 px wide, 12 px tall) ----------
  const HEAD = {
    short: ['..HHHH..', '.HHHHHH.', '.HssssH.', '.sesses.', '.ssssss.', '..ssss..'],
    long: ['..HHHH..', '.HHHHHH.', 'HHssssHH', 'HsessesH', 'HssssssH', 'HHssssHH'],
    bun: ['..HHH...', '.HHHHHH.', '.HHHHHH.', '.HssssH.', '.sesses.', '..ssss..'],
  };
  const TORSO = ['.TTTTTT.', 'TTTTTTTT', 'sTTTTTTs'];
  const TORSO_LONG = ['HTTTTTTH', 'TTTTTTTT', 'sTTTTTTs'];
  const DRESS = ['.DDDDDD.', 'DDDDDDDD', 'sDDDDDDs'];
  const LEGS = {
    stand: ['.BBBBBB.', '.BB..BB.', '.kk..kk.'],
    walk0: ['.BBBBBB.', 'BB....BB', 'kk....kk'],
    walk1: ['.BBBBBB.', '..BBBB..', '..kkkk..'],
    jump: ['.BBBBBB.', 'BBB..BBB', 'k......k'],
    kneel: ['.BBBBBBB', '.BB..BBB', '.kk...kk'],
    sit: ['.BBBBBBBBB', '.......BB.', '.......kk.'],
  };
  const SKIRT = {
    stand: ['.DDDDDD.', 'DDDDDDDD', '.kk..kk.'],
    walk0: ['.DDDDDD.', 'DDDDDDDD', 'kk....kk'],
    walk1: ['.DDDDDD.', 'DDDDDDDD', '..kkkk..'],
    jump: ['DDDDDDDD', 'DDDDDDDD', 'k......k'],
    sit: ['.DDDDDDDDD', '.......DD.', '.......kk.'],
  };
  // o: {hair, hairStyle, skin, top, bottom, shoes, dress, veil, hat}
  function person(c, x, y, o, pose = 'stand', flip = false, extra = {}) {
    const dress = !!o.dress;
    const head = HEAD[o.hairStyle || 'short'];
    const torso = dress ? DRESS : (o.hairStyle === 'long' ? TORSO_LONG : TORSO);
    const legs = (dress ? SKIRT : LEGS)[pose] || (dress ? SKIRT : LEGS).stand;
    const rows = [...head, ...torso, ...legs];
    const pal = { H: o.hair, s: o.skin || SKIN[0], e: K, T: o.top, B: o.bottom || '#2b2d42', k: o.shoes || K, D: o.dress };
    const yy = pose === 'kneel' ? y + 1 : y;
    if (o.veil) { // veil behind/beside the head
      const vx = flip ? x + 7 : x - 1;
      for (let j = 1; j < 10; j++) P(c, vx, yy + j, o.veil);
      for (let j = 3; j < 8; j++) P(c, flip ? vx + 1 : vx - 1, yy + j, o.veil);
    }
    spr(c, rows, pal, x, yy, flip);
    if (o.hat) { // party hat
      const hx = Math.floor(x) + 2;
      R(c, hx + 1, yy - 3, 2, 1, o.hat); R(c, hx, yy - 2, 4, 1, GOLD); R(c, hx - 1, yy - 1, 6, 1, o.hat); P(c, hx + 1, yy - 4, GOLD);
    }
    if (extra.wave !== undefined) { // raised arm
      const ax = flip ? Math.floor(x) - 1 : Math.floor(x) + 8, f = extra.wave;
      P(c, ax, yy + 6 + (f ? 0 : 1), o.top); P(c, ax + (flip ? -1 : 1) * f, yy + 4 + (f ? 0 : 1), o.skin || SKIN[0]);
      P(c, ax, yy + 5, o.top);
    }
  }
  const PEOPLE = {
    bride: { hair: '#6b3e26', hairStyle: 'bun', skin: SKIN[0], dress: '#ffffff', top: '#ffffff', veil: '#dfe9ff', shoes: '#d9d9e6' },
    groom: { hair: '#2a1d16', skin: SKIN[1], top: '#2b2d42', bottom: '#2b2d42' },
    red: { hair: '#8a3b1d', hairStyle: 'long', skin: SKIN[0], top: '#ff5d73', bottom: '#3b4a8c' },
    blue: { hair: '#2a1d16', skin: SKIN[2], top: '#3e8ef7', bottom: '#2b2d42' },
    green: { hair: '#e0b44a', hairStyle: 'long', skin: SKIN[1], top: '#3fbf7f', bottom: '#5b3a8c' },
    purple: { hair: '#1d1b2e', skin: SKIN[3], top: '#8b5cf6', bottom: '#2b2d42' },
    orange: { hair: '#5a3825', hairStyle: 'bun', skin: SKIN[2], top: '#ff9a3c', bottom: '#2b2d42' },
  };

  // ---------- scenes ----------
  function hero(c, w, h, t) {
    const g = h - 22; // ground line
    bands(c, w, 0, g, ['#62bdfc', '#7fcbff', '#a2dbff', '#c6eaff', '#e4f6ff']);
    // sun
    const sx = w - 34; disc(c, sx, 20, 9, '#fff1a1'); disc(c, sx, 20, 7, '#ffe066');
    if (Math.floor(t * 2) % 2) { for (const [dx, dy] of [[0, -13], [0, 13], [-13, 0], [13, 0], [-9, -9], [9, -9], [-9, 9], [9, 9]]) P(c, sx + dx, 20 + dy, '#ffe066'); }
    // clouds
    const n = Math.ceil(w / 60) + 2;
    for (let i = 0; i < n; i++) {
      const x = mod(i * 71 + 13 - t * (3 + (i % 3)), w + 40) - 20, y = 8 + ((i * 37) % 34);
      spr(c, i % 2 ? S_CLOUD : S_CLOUD_S, PAL_CLOUD, x, y);
    }
    // birds
    bird(c, mod(t * 14, w + 60) - 30, 26, t); bird(c, mod(t * 14 + 14, w + 60) - 30, 31, t + 0.3);
    hills(c, w, h, g - 6, 10, 26, t * 6, '#a8e0bf');
    hills(c, w, h, g - 2, 6, 14, t * 14, '#6cc48a');
    // bushes on the near hills line
    const off = t * 36; // ground speed
    // ground tiles
    for (let sx0 = -mod(off, 16); sx0 < w; sx0 += 16) {
      const idx = Math.floor((off + sx0) / 16 + 0.001);
      R(c, sx0, g, 16, h - g, '#b86f3c');
      R(c, sx0, g, 16, 4, '#5fbf4a'); R(c, sx0, g + 4, 16, 1, '#3f8f35');
      for (let k = 0; k < 4; k++) P(c, sx0 + ((idx * 5 + k * 4) % 16), g - 1, '#5fbf4a');
      P(c, sx0 + 3 + (idx % 5), g + 9, '#8a4f2a'); P(c, sx0 + 10 - (idx % 4), g + 14, '#8a4f2a'); P(c, sx0 + 7, g + 18, '#8a4f2a');
      if (idx % 3 === 0) { P(c, sx0 + 6, g - 2, HEART); P(c, sx0 + 6, g - 1, '#3f8f35'); }
      if (idx % 4 === 1) { P(c, sx0 + 12, g - 2, GOLD); P(c, sx0 + 12, g - 1, '#3f8f35'); }
    }
    // obstacles + coins
    const S = 120, first = 220, px = Math.floor(Math.min(w * 0.4, 150)), qx = px - 20;
    const kMin = Math.floor((off - first - 40) / S), kMax = Math.ceil((off + w - first) / S);
    for (let k = kMin; k <= kMax; k++) {
      const bx = first + k * S - off;
      spr(c, S_BLOCK, PAL_BLOCK, bx, g - 12);
      for (let j = 0; j < 3; j++) {
        const cx = bx - 8 + j * 10;
        if (cx > px + 2) coin(c, cx, g - 40, t + j * 0.1);
        else if (cx > px - 14) sparkle(c, cx + 3, g - 40 - (px + 2 - cx) / 2, Math.floor((px + 2 - cx) / 4) % 4, GOLD_L);
      }
    }
    // runners: jump over each block
    function jumpY(rx) {
      for (let k = kMin; k <= kMax; k++) {
        const d = first + k * S - off - rx;
        if (d > -16 && d < 26) { const u = (26 - d) / 42; return -Math.round(Math.sin(Math.PI * u) * 34); }
      }
      return 0;
    }
    const run = Math.floor(t * 8) % 2 ? 'walk0' : 'walk1';
    const jq = jumpY(qx), jp = jumpY(px);
    person(c, qx, g - 12 + jq, PEOPLE.blue, jq ? 'jump' : run);
    person(c, px, g - 12 + jp, PEOPLE.red, jp ? 'jump' : run);
    // a heart floats up between them every 3 s
    const ht = mod(t, 3);
    if (ht < 1.6) heart(c, (px + qx) / 2 + 1 + Math.round(Math.sin(ht * 6) * 2), g - 24 - ht * 22 + Math.min(jp, jq) * 0, ht > 1.1);
  }

  function wedding(c, w, h, t) {
    bands(c, w, 0, 70, ['#bfe6ff', '#d2eeff', '#e6f6ff', '#fff0f5']);
    spr(c, S_CLOUD_S, PAL_CLOUD, mod(20 - t * 3, w + 20) - 10, 10); spr(c, S_CLOUD, PAL_CLOUD, mod(110 - t * 2, w + 30) - 15, 4);
    // tree line
    for (let x = 0; x < w; x += 9) disc(c, x + 4, 66 + ((x * 7) % 3), 6 + ((x * 3) % 3), (x / 9) % 2 ? '#7cc98f' : '#6ab97f');
    R(c, 0, 70, w, h - 70, '#7ccf6a'); R(c, 0, 70, w, 1, '#5fb352');
    for (let i = 0; i < 26; i++) { const x = (i * 37) % w, y = 74 + ((i * 13) % 14); P(c, x, y, ['#ffffff', HEART_L, GOLD][i % 3]); P(c, x, y + 1, '#4f9e45'); }
    // flower arch
    const cx = 80, top = 26, r = 22;
    R(c, cx - r - 2, 40, 4, 31, '#e8e0d0'); R(c, cx + r - 1, 40, 4, 31, '#e8e0d0');
    for (let a = 0; a <= 60; a++) {
      const ang = Math.PI - (a / 60) * Math.PI, x = cx + Math.cos(ang) * r, y = top + 16 - Math.sin(ang) * r;
      R(c, x - 1, y - 1, 3, 3, '#5fb352');
      if (a % 4 === 0) R(c, x - 1, y - 1, 2, 2, a % 8 ? HEART_L : WHITE);
      if (a % 8 === 2) P(c, x, y, HEART);
    }
    for (let j = 44; j < 70; j += 5) { P(c, cx - r - 3, j, HEART_L); P(c, cx + r + 2, j + 2, WHITE); }
    // couple, happy hop every 4 s
    const hp = mod(t, 4), hop = hp < 0.5 ? -Math.round(Math.sin(hp / 0.5 * Math.PI) * 5) : 0;
    person(c, 70, 58 + hop, PEOPLE.groom, hop ? 'jump' : 'stand');
    person(c, 82, 58 + hop, PEOPLE.bride, hop ? 'jump' : 'stand', true);
    P(c, 74, 64 + hop, WHITE); // shirt
    // bouquet
    R(c, 81, 65 + hop, 2, 2, HEART); P(c, 80, 65 + hop, GOLD);
    if (hp > 0.3 && hp < 2) heart(c, 77, 50 - (hp - 0.3) * 10, hp > 1.4);
    // falling petals
    const rnd = rand(7);
    for (let i = 0; i < 26; i++) {
      const sp = 8 + rnd() * 8, x0 = rnd() * w, y0 = rnd() * h;
      const y = mod(y0 + t * sp, h + 4) - 2, x = mod(x0 + Math.sin(t * 1.5 + i) * 4 + t * 4, w);
      R(c, x, y, i % 3 ? 1 : 2, 1, i % 2 ? HEART_L : WHITE);
    }
    bird(c, mod(t * 10, w + 40) - 20, 14, t); bird(c, mod(t * 10 + 10, w + 40) - 20, 18, t + 0.25);
  }

  function anniversary(c, w, h, t) {
    bands(c, w, 0, 74, ['#171a3a', '#20245a', '#2c2f72', '#3e3a84', '#5a4790']);
    const rnd = rand(3);
    for (let i = 0; i < 46; i++) {
      const x = Math.floor(rnd() * w), y = Math.floor(rnd() * 58), ph = rnd() * 6, s = Math.sin(t * (1 + rnd() * 2) + ph);
      if (s > 0.85) sparkle(c, x, y, 1, '#fff6c8'); else P(c, x, y, s > 0 ? '#e9e4ff' : '#8e88c7');
    }
    // shooting star
    const st = mod(t, 7);
    if (st < 0.9) { const x = 140 - st * 90, y = 6 + st * 30; for (let k = 0; k < 8; k++) P(c, x + k, y - k / 3, k < 2 ? WHITE : '#b8b2ff'); }
    // moon
    disc(c, 130, 18, 9, '#fff4c2');
    P(c, 126, 16, '#e8d89a'); R(c, 129, 21, 2, 2, '#e8d89a'); P(c, 133, 13, '#e8d89a');
    // hills + trees
    hills(c, w, h, 70, 5, 18, 0, '#243e48');
    for (const tx of [8, 18, 142, 152]) { R(c, tx, 52, 3, 22, '#1b2a2a'); disc(c, tx + 1, 50, 6, '#1f4d3f'); }
    R(c, 0, 74, w, h - 74, '#2f5e3a'); R(c, 0, 74, w, 1, '#3f7a4a');
    // lamp post with light cone
    const lx = 36, flick = Math.sin(t * 9) > 0.92 ? 0 : 1;
    if (flick) for (let y = 40; y < 74; y++) { const hw = Math.floor((y - 38) * 0.45); for (let x = -hw; x <= hw; x++) if ((x + y) % 2 === 0 && Math.abs(x) > 0) P(c, lx + x, y, '#4f4a86'); }
    R(c, lx, 38, 2, 36, '#11121f'); R(c, lx - 2, 34, 6, 4, '#11121f'); R(c, lx - 1, 35, 4, 3, flick ? '#ffd36b' : '#a08a4a');
    // bench + couple
    R(c, 66, 66, 32, 2, '#7a4a2e'); R(c, 66, 61, 32, 2, '#7a4a2e'); R(c, 68, 68, 2, 6, '#4f2f1e'); R(c, 94, 68, 2, 6, '#4f2f1e');
    person(c, 70, 56, PEOPLE.green, 'sit');
    person(c, 84, 56, PEOPLE.purple, 'sit', true);
    const ht = mod(t, 2.6);
    if (ht < 2) heart(c, 81 + Math.round(Math.sin(ht * 4) * 2), 48 - ht * 12, ht > 1.2);
    // fireflies
    for (let i = 0; i < 9; i++) {
      const x = 20 + mod(i * 31 + Math.sin(t * 0.7 + i) * 14, 120), y = 62 + Math.sin(t * 1.1 + i * 2) * 8;
      if (Math.sin(t * 3 + i * 1.7) > -0.2) P(c, x, y, '#e6ff7a');
    }
  }

  function birthday(c, w, h, t) {
    R(c, 0, 0, w, 74, '#ffe7c7');
    for (let x = 0; x < w; x += 10) R(c, x, 0, 4, 74, '#ffdcae');
    R(c, 0, 74, w, h - 74, '#b97a4a');
    for (let y = 77; y < h; y += 5) R(c, 0, y, w, 1, '#9c6338');
    for (let x = 6; x < w; x += 23) R(c, x, 74, 1, h - 74, '#9c6338');
    // bunting
    const cols = [HEART, GOLD, '#3e8ef7', '#3fbf7f', '#8b5cf6'];
    for (let i = 0; i < 15; i++) {
      const x = i * 11 + 2, y = 6 + Math.round(Math.sin((x / w) * Math.PI) * 6), sw = Math.round(Math.sin(t * 2.5 + i));
      R(c, x, y - 1, 11, 1, '#6d4a3a');
      const col = cols[i % 5];
      R(c, x + 2 + sw * 0, y, 7, 2, col); R(c, x + 3 + sw * 0.5, y + 2, 5, 2, col); R(c, x + 4 + sw, y + 4, 3, 2, col); P(c, x + 5 + sw, y + 6, col);
    }
    // balloons
    [[16, HEART], [28, '#3e8ef7'], [138, GOLD]].forEach(([bx, col], i) => {
      const by = 24 + Math.round(Math.sin(t * 1.4 + i * 1.3) * 2);
      R(c, bx + 1, by, 5, 1, col); R(c, bx, by + 1, 7, 6, col); R(c, bx + 1, by + 7, 5, 1, col); P(c, bx + 3, by + 8, col);
      P(c, bx + 2, by + 2, WHITE); P(c, bx + 2, by + 3, WHITE);
      for (let y = by + 9; y < 60; y++) P(c, bx + 3 + (Math.floor(y / 3) % 2), y, '#6d4a3a');
    });
    // table + cake
    R(c, 58, 60, 48, 3, '#8a4f2a'); R(c, 61, 63, 3, 11, '#6b3a1f'); R(c, 100, 63, 3, 11, '#6b3a1f');
    R(c, 68, 48, 28, 12, '#ff9ec4'); R(c, 68, 48, 28, 2, WHITE);
    for (let x = 69; x < 96; x += 4) R(c, x, 50, 2, 2, WHITE);
    R(c, 68, 55, 28, 1, '#e86fa0');
    R(c, 74, 40, 16, 8, '#ffd1e3'); R(c, 74, 40, 16, 2, WHITE);
    [76, 81, 86].forEach((cx, i) => {
      R(c, cx, 34, 2, 6, ['#3e8ef7', '#3fbf7f', GOLD][i]);
      const f = Math.floor(t * 8 + i) % 2;
      R(c, cx, 31 + f, 2, 2, '#ff9a3c'); P(c, cx + (f ? 0 : 1), 30 + f, GOLD_L);
    });
    // gift
    R(c, 110, 66, 12, 8, '#3e8ef7'); R(c, 115, 66, 2, 8, GOLD); R(c, 110, 69, 12, 2, GOLD); P(c, 114, 65, GOLD); P(c, 117, 65, GOLD);
    // people
    const hop = -Math.round(Math.abs(Math.sin(t * 3.2)) * 6);
    person(c, 130, 62 + hop, { ...PEOPLE.orange, hat: '#8b5cf6' }, hop < -1 ? 'jump' : 'stand', true);
    person(c, 40, 62, { ...PEOPLE.blue, hat: HEART }, 'stand', false, { wave: Math.floor(t * 4) % 2 });
    // confetti
    const rnd = rand(11);
    for (let i = 0; i < 34; i++) {
      const sp = 10 + rnd() * 10, x0 = rnd() * w, y0 = rnd() * h, col = cols[i % 5];
      const y = mod(y0 + t * sp, h), x = mod(x0 + Math.sin(t * 2 + i) * 3, w);
      if (y < 74) R(c, x, y, (Math.floor(t * 6 + i) % 2) + 1, 1, col);
    }
  }

  function proposal(c, w, h, t) {
    bands(c, w, 0, 60, ['#5b3f94', '#8a4f9e', '#c2619a', '#ef7f86', '#ffa36e', '#ffc77a']);
    // sun, half set
    disc(c, 80, 60, 15, '#ffe08a'); disc(c, 80, 60, 12, '#fff0b0');
    spr(c, S_CLOUD_S, { W: '#ffb7a0', S: '#ef8f8a' }, mod(30 - t * 2, w + 20) - 10, 18);
    spr(c, S_CLOUD, { W: '#ffc2a8', S: '#e98a8f' }, mod(120 - t * 1.5, w + 30) - 15, 30);
    // water with shimmer and sun reflection
    R(c, 0, 60, w, h - 60, '#4b5aa8');
    for (let y = 62; y < h; y += 3) {
      for (let k = 0; k < 6; k++) { const x = mod(k * 29 + y * 7 + t * (y % 2 ? 6 : -5), w); R(c, x, y, 5, 1, '#6e7fcf'); }
      const rw = Math.max(2, 22 - (y - 60) + Math.round(Math.sin(t * 4 + y) * 2));
      R(c, 80 - rw / 2, y, rw, 1, (y + Math.floor(t * 4)) % 2 ? '#ffd27a' : '#ffb36b');
    }
    // jetty
    R(c, 30, 70, 100, 3, '#8a5a3a'); R(c, 30, 70, 100, 1, '#a87048');
    for (let x = 34; x < 130; x += 16) R(c, x, 73, 2, 12, '#5e3b26');
    // birds far away
    bird(c, mod(t * 6, w + 40) - 20, 12, t); bird(c, mod(t * 6 + 9, w + 40) - 20, 16, t + 0.3);
    // proposal: one kneels, ring sparkles; the other jumps for joy after a while
    const cyc = mod(t, 6);
    person(c, 68, 58, PEOPLE.purple, 'kneel');
    R(c, 76, 64, 3, 2, HEART_D); P(c, 77, 63, GOLD);
    sparkle(c, 77, 61, Math.floor(t * 5) % 4, GOLD_L);
    const joy = cyc > 3 ? -Math.round(Math.abs(Math.sin((cyc - 3) * 5)) * 5) : 0;
    person(c, 86, 58 + joy, PEOPLE.red, joy < -1 ? 'jump' : 'stand', true, cyc > 3 ? undefined : { wave: Math.floor(t * 3) % 2 });
    if (cyc > 3) {
      const p = (cyc - 3) / 3;
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * 0.45;
        heart(c, 80 + Math.cos(a) * p * 34, 50 + Math.sin(a) * p * 30, p > 0.6);
      }
    }
  }

  function farewell(c, w, h, t) {
    bands(c, w, 0, 72, ['#27315f', '#38407a', '#574b8e', '#87609c', '#c47f98']);
    // skyline with blinking windows
    const rnd = rand(5);
    let x = 0, b = 0;
    while (x < w) {
      const bw = 12 + Math.floor(rnd() * 14), bh = 18 + Math.floor(rnd() * 34), by = 72 - bh;
      R(c, x, by, bw - 1, bh, b % 2 ? '#20264a' : '#1a1f3e');
      for (let wy = by + 3; wy < 68; wy += 5) for (let wx = x + 2; wx < x + bw - 3; wx += 4) {
        const on = rand((wx * 131 + wy * 17 + Math.floor(t / 2.5 + (wx % 7)) * 977) | 0)() > 0.45;
        R(c, wx, wy, 2, 2, on ? '#ffd36b' : '#2e355e');
      }
      x += bw; b++;
    }
    R(c, 0, 72, w, h - 72, '#6d6a7c'); R(c, 0, 72, w, 2, '#8d8a9c');
    for (let sx = 0; sx < w; sx += 20) R(c, sx, 80, 1, h - 80, '#5d5a6c');
    // colleagues wave goodbye, traveller with suitcase waves back
    person(c, 30, 62, PEOPLE.green, 'stand', false, { wave: Math.floor(t * 4) % 2 });
    person(c, 44, 62, PEOPLE.blue, 'stand', false, { wave: Math.floor(t * 4 + 1) % 2 });
    person(c, 58, 62, PEOPLE.orange, 'stand', false);
    const tx = 112;
    person(c, tx, 62, PEOPLE.purple, Math.floor(t * 3) % 2 ? 'walk0' : 'stand', true, { wave: Math.floor(t * 4) % 2 });
    R(c, tx + 9, 67, 7, 7, '#c0392b'); R(c, tx + 9, 67, 7, 1, '#e05a4a'); R(c, tx + 11, 65, 3, 1, K); P(c, tx + 11, 66, K); P(c, tx + 13, 66, K);
    R(c, tx + 10, 74, 1, 1, K); R(c, tx + 14, 74, 1, 1, K);
    // paper plane looping across
    const px = 80 + Math.sin(t * 0.7) * 62, py = 30 + Math.sin(t * 1.4) * 9, dir = Math.cos(t * 0.7) >= 0;
    spr(c, ['W......', 'WWW....', 'WWWWWWW', '.SSS...'], { W: WHITE, S: '#c9c3e8' }, px, py, !dir);
    for (let k = 1; k < 5; k++) P(c, px + (dir ? -k * 3 : 7 + k * 3), py + 2 + Math.round(Math.sin(t * 6 + k)), '#9d97c8');
    // heart from the group
    const ht = mod(t, 3.2);
    if (ht < 2) heart(c, 46 + Math.sin(ht * 4) * 2, 54 - ht * 12, ht > 1.2);
  }

  function footer(c, w, h, t) {
    R(c, 0, 0, w, h, K);
    const g = h - 8;
    R(c, 0, g, w, 8, '#3f8f35'); R(c, 0, g, w, 2, '#5fbf4a');
    for (let x = 3; x < w; x += 13) { P(c, x, g - 1, '#5fbf4a'); if (x % 3 === 0) { P(c, x + 5, g - 2, HEART); P(c, x + 5, g - 1, '#3f8f35'); } }
    const rnd = rand(9);
    for (let i = 0; i < Math.floor(w / 9); i++) { const x = rnd() * w, y = rnd() * (g - 6); if (Math.sin(t * 2 + i) > 0.3) P(c, x, y, '#4a4670'); }
    const x = mod(t * 18, w + 40) - 20, f = Math.floor(t * 8) % 2 ? 'walk0' : 'walk1';
    person(c, x, g - 12, PEOPLE.red, f);
    R(c, x + 9, g - 7, 6, 5, '#3e8ef7'); R(c, x + 11, g - 7, 2, 5, GOLD); P(c, x + 11, g - 8, GOLD); P(c, x + 13, g - 8, GOLD);
    person(c, x - 14, g - 12, PEOPLE.blue, f === 'walk0' ? 'walk1' : 'walk0');
  }

  // ---------- 32×32 icons for the steps ----------
  function iconTalk(c, w, h, t) {
    R(c, 0, 0, w, h, '#00000000');
    c.clearRect(0, 0, w, h);
    // left bubble
    R(c, 2, 4, 18, 11, K); R(c, 3, 5, 16, 9, WHITE); R(c, 5, 15, 3, 2, K); P(c, 6, 15, WHITE);
    const d = Math.floor(t * 3) % 4;
    for (let i = 0; i < 3; i++) if (i < d) R(c, 6 + i * 4, 9, 2, 2, K);
    // right bubble with heart
    R(c, 12, 17, 18, 11, K); R(c, 13, 18, 16, 9, HEART_L); R(c, 25, 28, 3, 2, K); P(c, 26, 28, HEART_L);
    spr(c, Math.floor(t * 2) % 2 ? S_HEART : S_HEART_S, PAL_HEART, Math.floor(t * 2) % 2 ? 17 : 18, Math.floor(t * 2) % 2 ? 19 : 20);
  }
  function iconBuild(c, w, h, t) {
    c.clearRect(0, 0, w, h);
    const p = mod(t, 4.5), n = Math.min(8, Math.floor(p / 0.3));
    const cells = [[2, 24], [10, 24], [18, 24], [26, 24], [10, 16], [18, 16], [18, 8], [26, 16]];
    for (let i = 0; i < n; i++) {
      const [x, y] = cells[i];
      if (i === 6) { coin(c, x + 1, y - 1, t); continue; }
      R(c, x, y, 6, 6, K); R(c, x + 1, y + 1, 4, 4, i < 4 ? '#5fbf4a' : GOLD); if (i >= 4) P(c, x + 2, y + 2, HEART);
      if (i < 4) R(c, x + 1, y + 3, 4, 2, '#b86f3c');
    }
    if (n >= 8) { const j = p > 3.0 ? -Math.round(Math.abs(Math.sin((p - 3) * 6)) * 3) : 0; person(c, 2, 12 + j, PEOPLE.red, j ? 'jump' : 'stand'); }
  }
  function iconGift(c, w, h, t) {
    c.clearRect(0, 0, w, h);
    const p = mod(t, 2.4), lift = p > 1.2 && p < 1.7 ? -Math.round(Math.sin((p - 1.2) / 0.5 * Math.PI) * 5) : 0;
    const bob = p < 1.2 ? Math.round(Math.sin(p * 10) * 0.6) : 0;
    R(c, 7, 17 + bob, 18, 13, K); R(c, 8, 18 + bob, 16, 11, '#3e8ef7'); R(c, 15, 18 + bob, 2, 11, GOLD);
    R(c, 5, 12 + lift + bob, 22, 6, K); R(c, 6, 13 + lift + bob, 20, 4, '#5aa3ff'); R(c, 15, 13 + lift + bob, 2, 4, GOLD);
    R(c, 12, 9 + lift + bob, 3, 3, GOLD); R(c, 17, 9 + lift + bob, 3, 3, GOLD); P(c, 13, 10 + lift + bob, GOLD_D); P(c, 18, 10 + lift + bob, GOLD_D);
    if (p > 1.3) heart(c, 13, 8 - (p - 1.3) * 9, p > 1.9);
  }

  const DEFS = {
    hero: { h: 120, dyn: true, draw: hero },
    footer: { h: 30, dyn: true, draw: footer },
    wedding: { w: 160, h: 90, draw: wedding },
    anniversary: { w: 160, h: 90, draw: anniversary },
    birthday: { w: 160, h: 90, draw: birthday },
    proposal: { w: 160, h: 90, draw: proposal },
    farewell: { w: 160, h: 90, draw: farewell },
    'icon-talk': { w: 32, h: 32, draw: iconTalk },
    'icon-build': { w: 32, h: 32, draw: iconBuild },
    'icon-gift': { w: 32, h: 32, draw: iconGift },
  };

  // ---------- runtime ----------
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items = [];
  function size(it) {
    const d = it.def, cv = it.cv;
    if (d.dyn) {
      const cw = cv.clientWidth || 640, ch = cv.clientHeight || 300;
      cv.height = d.h; cv.width = Math.max(120, Math.round(d.h * cw / ch));
    } else { cv.width = d.w; cv.height = d.h; }
    it.ctx.imageSmoothingEnabled = false;
  }
  function draw(it, t) { it.def.draw(it.ctx, it.cv.width, it.cv.height, t); }
  document.querySelectorAll('canvas[data-scene]').forEach((cv) => {
    const def = DEFS[cv.dataset.scene]; if (!def) return;
    const it = { cv, def, ctx: cv.getContext('2d'), visible: true, t0: Math.random() * 3 };
    size(it); items.push(it);
  });
  const T0 = performance.now();
  const still = () => items.forEach((it) => draw(it, 2.2 + it.t0));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { const it = items.find((i) => i.cv === e.target); if (it) it.visible = e.isIntersecting; }));
    items.forEach((it) => io.observe(it.cv));
  }
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { items.forEach(size); if (reduce) still(); }, 120); });
  if (reduce) { still(); return; }
  let last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (now - last < 1000 / 30) return; // 30 fps is plenty for pixel art
    last = now;
    const t = (now - T0) / 1000;
    for (const it of items) if (it.visible) draw(it, t + it.t0);
  }
  still();
  requestAnimationFrame(loop);
})();
