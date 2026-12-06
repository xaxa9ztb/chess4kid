/* Âm thanh vui nhộn, tự tạo bằng Web Audio (không dùng file âm thanh nào). */
(function (global) {
  'use strict';
  let ctx = null, master = null, noiseBuf = null;
  const Sfx = { enabled: true };

  function ensure() {
    if (!Sfx.enabled) return null;
    try {
      if (!ctx) {
        ctx = new (global.AudioContext || global.webkitAudioContext)();
        master = ctx.createGain();
        master.gain.value = 0.55;
        master.connect(ctx.destination);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (e) { return null; }
  }

  /* Một nốt nhạc: tần số f (có thể trượt tới f2), bắt đầu sau t giây */
  function note(f, t, dur, o) {
    const c = ensure(); if (!c) return;
    o = o || {};
    const t0 = c.currentTime + (t || 0);
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + (o.glide || dur));
    if (o.vibrato) {
      const lfo = c.createOscillator(), lg = c.createGain();
      lfo.frequency.value = o.vibrato; lg.gain.value = f * 0.03;
      lfo.connect(lg).connect(osc.frequency);
      lfo.start(t0); lfo.stop(t0 + dur + 0.05);
    }
    const vol = o.vol == null ? 0.25 : o.vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + (o.attack || 0.012));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  /* Tiếng gõ/xào xạc ngắn bằng tiếng ồn đã lọc */
  function noise(t, dur, freq, o) {
    const c = ensure(); if (!c) return;
    o = o || {};
    const t0 = c.currentTime + (t || 0);
    const src = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
    src.buffer = noiseBuf;
    flt.type = o.filter || 'bandpass';
    flt.frequency.setValueAtTime(freq, t0);
    if (o.to) flt.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    flt.Q.value = o.q || 4;
    g.gain.setValueAtTime(o.vol || 0.4, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt).connect(g).connect(master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  const C5 = 523.25, D5 = 587.33, E5 = 659.25, F5 = 698.46, G5 = 783.99, A5 = 880, B5 = 987.77, C6 = 1046.5, E6 = 1318.5, G6 = 1568;

  Object.assign(Sfx, {
    unlock() { ensure(); },
    // bấm nút: tiếng "bóp" nhỏ
    tap() { note(500, 0, 0.09, { to: 900, glide: 0.05, vol: 0.18 }); },
    // chọn quân: "pop" lên
    select() { note(620, 0, 0.1, { to: 1240, glide: 0.06, type: 'triangle', vol: 0.2 }); },
    // đặt quân: tiếng gỗ "cốc"
    move() { noise(0, 0.06, 1800, { q: 6, vol: 0.5 }); note(240, 0, 0.09, { to: 180, vol: 0.28 }); },
    // ăn quân: "bùm boing"
    capture() {
      noise(0, 0.08, 1200, { q: 3, vol: 0.5 });
      note(700, 0.02, 0.28, { to: 160, glide: 0.25, type: 'triangle', vol: 0.28 });
      note(220, 0, 0.12, { to: 120, vol: 0.3 });
    },
    // nhặt sao: chuỗi leng keng
    star() { [C6, E6, G6].forEach((f, i) => note(f, i * 0.06, 0.25, { type: 'triangle', vol: 0.16 })); },
    // sai: "bu-up" nhẹ nhàng, không làm bé sợ
    wrong() { note(330, 0, 0.16, { to: 260, vol: 0.2 }); note(260, 0.13, 0.2, { to: 200, vol: 0.18 }); },
    // chiếu: hai tiếng chuông báo
    check() { note(E5, 0, 0.14, { type: 'square', vol: 0.09 }); note(A5, 0.15, 0.22, { type: 'square', vol: 0.09 }); },
    // thắng màn: giai điệu vui
    win() {
      [[C5, 0], [E5, .1], [G5, .2], [C6, .3], [G5, .45], [C6, .55]].forEach(([f, t]) => note(f, t, 0.3, { type: 'triangle', vol: 0.2 }));
      note(E6, 0.55, 0.5, { vol: 0.1 });
    },
    // thua: "oa oa" hài hước
    lose() { [G5, F5, E5].forEach((f, i) => note(f, i * 0.22, 0.3, { type: 'triangle', vol: 0.16, vibrato: 6 })); note(D5, 0.66, 0.6, { type: 'triangle', vol: 0.16, vibrato: 5, to: C5 }); },
    // nhận huy hiệu: kèn chào mừng
    badge() {
      const seq = [[G5, 0, .12], [G5, .13, .12], [G5, .26, .12], [C6, .4, .5], [B5, .65, .12], [C6, .78, .7]];
      seq.forEach(([f, t, d]) => { note(f, t, d + 0.1, { type: 'sawtooth', vol: 0.07 }); note(f / 2, t, d + 0.1, { type: 'triangle', vol: 0.12 }); });
      [C6, E6, G6, C6 * 2].forEach((f, i) => note(f, 0.9 + i * 0.07, 0.3, { type: 'triangle', vol: 0.1 }));
    },
    // tiếng cú kêu "hu hu"
    hoot() {
      note(460, 0, 0.28, { to: 380, vol: 0.22, attack: 0.04, vibrato: 7 });
      note(470, 0.36, 0.42, { to: 360, vol: 0.22, attack: 0.04, vibrato: 7 });
    },
    // lật trang
    whoosh() { noise(0, 0.22, 600, { to: 3000, q: 1.2, vol: 0.25 }); },
    // bắt đầu ván
    start() { [C5, E5, G5].forEach((f, i) => note(f, i * 0.08, 0.18, { type: 'triangle', vol: 0.18 })); }
  });

  global.Sfx = Sfx;
})(this);
