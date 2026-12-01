/* التقرير السنوي المصمَّم — يُبنى بالكامل من بيانات النظام في المتصفح.
 * AnnualReport.html(R, opt) → مستند HTML كامل جاهز للمعاينة والطباعة إلى PDF.
 * R: ناتج annualReport من الخادم (أرقام بلا أي اسم سري + نصوص التقرير + مقارنة السنوات)
 * opt: { base: رابط مجلد lib/report/, fonts: {اسم_الملف: base64} أو null, cover: {design, theme} }
 */
(function () {
  'use strict';
  const AR = window.AnnualReport = {};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n0 = v => Math.round(Number(v) || 0).toLocaleString('en-US');
  const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
  const HM = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];

  /* ===== الأعداد بالكلمات (للعناوين) ===== */
  const UF = ['', 'الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة'];
  const UM = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];
  const TN = ['', '', 'العشرون', 'الثلاثون', 'الأربعون', 'الخمسون', 'الستون', 'السبعون', 'الثمانون', 'التسعون'];
  const TG = ['', '', 'العشرين', 'الثلاثين', 'الأربعين', 'الخمسين', 'الستين', 'السبعين', 'الثمانين', 'التسعين'];
  function ordinal(n, fem, gen) {
    n = Number(n) || 0; const u = n % 10, t = Math.floor(n / 10) % 10, U = fem ? UF : UM;
    if (n < 1 || n > 99) return String(n);
    if (n <= 10) return U[n];
    if (n < 20) return (u === 1 ? (fem ? 'الحادية' : 'الحادي') : U[u]) + (fem ? ' عشرة' : ' عشر');
    const tens = (gen ? TG : TN)[t];
    if (!u) return tens;
    return (u === 1 ? (fem ? 'الحادية' : 'الحادي') : U[u]) + ' و' + tens;
  }
  const CU = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
  const CT = ['', 'عشرة', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  function yearsWords(n) {
    n = Number(n) || 0; if (n < 1 || n > 99) return n + ' عاماً';
    if (n === 1) return 'عام واحد'; if (n === 2) return 'عامان';
    if (n <= 10) return (n === 10 ? 'عشرة' : CU[n]) + ' أعوام';
    if (n === 11) return 'أحد عشر عاماً'; if (n === 12) return 'اثنا عشر عاماً';
    const u = n % 10, t = Math.floor(n / 10);
    if (n < 20) return CU[u] + ' عشر عاماً';
    return (u ? CU[u] + ' و' : '') + CT[t] + ' عاماً';
  }
  function tafqeet(n) {
    const O = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
    const T = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'], H = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
    const b = x => { const p = [], h = Math.floor(x / 100), r = x % 100; if (h) p.push(H[h]); if (r) p.push(r < 20 ? O[r] : (r % 10 ? O[r % 10] + ' و' : '') + T[Math.floor(r / 10)]); return p.join(' و'); };
    const g = (x, one, two, few, many) => x === 1 ? one : x === 2 ? two : x <= 10 ? b(x) + ' ' + few : b(x) + ' ' + many;
    const i = Math.round(Number(n) || 0), p = []; if (!i) return 'صفر';
    const m = Math.floor(i / 1e6), t = Math.floor(i % 1e6 / 1000), r = i % 1000;
    if (m) p.push(g(m, 'مليون', 'مليونان', 'ملايين', 'مليون')); if (t) p.push(g(t, 'ألف', 'ألفان', 'آلاف', 'ألف')); if (r) p.push(b(r));
    return p.join(' و');
  }
  /** «أرملة وأيتام» → «الأرملة والأيتام المشار إليهم برقم 3 في بيان التوزيع» */
  function benLabel(kind, serial) {
    const parts = String(kind || 'المستفيد').trim().split(/\s+و(?=\S)/).map(w => w.split(/\s+/).map((x, j) => j === 0 && !/^ال/.test(x) ? 'ال' + x : x).join(' '));
    const txt = parts.join(' و'), plural = parts.length > 1 || /(ون|ين|ات)$/.test(parts[0]), fem = /(ة|ى|اء)$/.test(parts[0].split(' ')[0]);
    return txt + ' المشار ' + (plural ? 'إليهم' : fem ? 'إليها' : 'إليه') + ' برقم ' + serial + ' في بيان التوزيع';
  }
  const GM = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  /** اقتراح تاريخ الإصدار: منتصف شعبان من السنة التالية */
  function issuedSuggest(Y, to) {
    try { const d = new Date((to || '') + 'T12:00:00Z'); if (isNaN(d)) return ''; d.setUTCDate(d.getUTCDate() + 1 + 233); return 'شعبان ' + (Number(Y) + 1) + 'هـ — ' + GM[d.getUTCMonth()] + ' ' + d.getUTCFullYear() + 'م'; } catch (e) { return ''; }
  }
  AR.ordinal = ordinal; AR.yearsWords = yearsWords; AR.tafqeet = tafqeet; AR.benLabel = benLabel; AR.issuedSuggest = issuedSuggest;

  /* ===== الشهر الهجري (أم القرى) ===== */
  let HF = null;
  function hMonth(iso) {
    try {
      if (!HF) HF = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric', timeZone: 'UTC' });
      const m = Number(HF.format(new Date(iso + 'T12:00:00Z'))); return m >= 1 && m <= 12 ? m : 0;
    } catch (e) { return 0; }
  }

  /* ===== الرسوم البيانية (SVG متجهة، تُقرأ من اليمين) ===== */
  const C = { ink: '#0F3D3E', ink2: '#2F5F5C', mute: '#5E716F', grid: '#E6DDCB', z: '#00876B', s: '#C29342', hl: '#B4532F' };
  function hbars(items, o) {
    o = Object.assign({ w: 440, row: 40, lw: 150, color: C.z, hl: null, fmt: n0, sub: null }, o || {});
    if (!items.length) return '<p class="cap">لا توجد بيانات.</p>';
    const mx = Math.max(...items.map(x => x[1]), 1), h = o.row * items.length + 6, bw = o.w - o.lw - 95, x1 = o.w - o.lw - 10;
    let s = '<svg viewBox="0 0 ' + o.w + ' ' + h + '" width="100%" class="chart" role="img">';
    items.forEach((it, i) => {
      const y = i * o.row + 6, L = Math.max(3, it[1] / mx * bw), c = o.hl && it[0] === o.hl ? C.hl : o.color, m = y + o.row / 2;
      s += '<text x="' + o.w + '" y="' + (m - (o.sub ? 2 : -4)) + '" class="lb" text-anchor="start" direction="rtl">' + esc(it[0]) + '</text>';
      if (o.sub) s += '<text x="' + o.w + '" y="' + (m + 13) + '" class="sb" text-anchor="start" direction="rtl">' + esc(o.sub[i]) + '</text>';
      s += '<path d="M' + x1 + ',' + (m - 9) + ' h' + (-L + 4) + ' a4,4 0 0 0 -4,4 v10 a4,4 0 0 0 4,4 h' + (L - 4) + ' z" fill="' + c + '"/>';
      s += '<text x="' + (x1 - L - 8) + '" y="' + (m + 5) + '" class="vl" text-anchor="end" direction="ltr">' + esc(o.fmt(it[1])) + '</text>';
    });
    return s + '</svg>';
  }
  function waterfall(steps) {
    // يتعامل مع القيم السالبة (عجز مرحّل أو توزيع أكبر من المتاح): خط الصفر يتحرك، والتسميات أسفل أدنى نقطة
    const w = 1000, top = 44, bot = 318, lab = 352, h = 372, run0 = [];
    let run = 0;
    steps.forEach(st => { const [, v, kd] = st; let y0, y1; if (kd === 'abs') { y0 = 0; y1 = v; run = v; } else if (kd === 'up') { y0 = run; y1 = run + v; run += v; } else { y0 = run; y1 = run - v; run -= v; } run0.push([y0, y1, run]); });
    const all = [0].concat(...run0.map(r => [r[0], r[1]])), mx = Math.max(...all), mn = Math.min(...all), span = Math.max(mx - mn, 1);
    const sc = (bot - top - (mn < 0 ? 26 : 0)) / span, Y = v => top + (mx - v) * sc;
    const slot = w / steps.length, bw = Math.min(96, slot * .7), sign = v => (v < 0 ? '−' : '') + n0(Math.abs(v));
    let s = '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" class="chart" role="img"><line x1="0" x2="' + w + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="' + C.grid + '" stroke-width="1.5"/>';
    steps.forEach((st, i) => {
      const [lb, v, kd, col] = st, [y0, y1, r] = run0[i], cx = w - slot * (i + .5);
      const hi = Math.max(y0, y1), lo = Math.min(y0, y1), Yt = Y(hi), Yb = Y(lo);
      s += '<rect x="' + (cx - bw / 2) + '" y="' + Yt + '" width="' + bw + '" height="' + Math.max(1.5, Yb - Yt) + '" rx="4" fill="' + col + '"/>';
      const txt = kd === 'abs' ? sign(v) : (v ? (kd === 'up' ? '+' : '−') + n0(v) : '0'); // + للإضافة و− للخصم
      const below = kd === 'abs' ? v < 0 : (kd === 'down' && lo < 0 && hi <= 0);
      // الرقم وكلمة «ريال» في عنصرين منفصلين بمواضع محسوبة، حتى لا يقلب Safari ترتيب الإشارة أو الكلمة
      const ty = below ? Yb + 24 : Yt - 12, nw = txt.replace(/[^0-9]/g, '').length * 9.9 + (txt.match(/,/g) || []).length * 4.3 + (/[+−]/.test(txt) ? 10 : 0), tw = nw + 9 + 20;
      s += '<text x="' + (cx + tw / 2) + '" y="' + ty + '" class="wv" text-anchor="end" direction="ltr" unicode-bidi="bidi-override" style="unicode-bidi:bidi-override;direction:ltr">\u202D' + txt + '\u202C</text>';
      s += '<text x="' + (cx - tw / 2) + '" y="' + ty + '" class="wu" font-family="TS" text-anchor="start" direction="ltr">ريال</text>'; // «ريال» يسار الرقم كما في الكتابة العربية
      s += '<text x="' + cx + '" y="' + lab + '" class="wl" text-anchor="middle" direction="rtl">' + esc(lb) + '</text>';
      if (i < steps.length - 1) { const lv = Y(r); s += '<line x1="' + (cx - bw / 2) + '" x2="' + (cx - slot + bw / 2) + '" y1="' + lv + '" y2="' + lv + '" stroke="' + C.mute + '" stroke-width="1" stroke-dasharray="3 4"/>'; }
    });
    return s + '</svg>';
  }
  // جسر الحركة المالية (أفقي، من اليمين): صف لكل خطوة، الأعمدة المتحركة عائمة من الرصيد السابق، ومحور بمقياس واضح
  function bridge(steps) {
    const W = 1000, LX = 812, X0 = 196, X1 = 784, top = 14, pitch = 56, bh = 30, n = steps.length, axisY = top + n * pitch + 6, H = axisY + 40;
    let run = 0; const rows = steps.map(st => { const [lb, v, kd] = st; let a, b; if (kd === 'up') { a = run; b = run + v; run = b; } else if (kd === 'down') { a = run; b = run - v; run = b; } else { a = 0; b = v; run = v; } return { st: st, a: a, b: b, r: run }; });
    const all = [0].concat(...rows.map(r => [r.a, r.b])); let mx = Math.max(...all), mn = Math.min(...all);
    const raw = (mx - mn) / 5 || 1, mag = Math.pow(10, Math.floor(Math.log10(raw))), step = [1, 2, 2.5, 5, 10].map(f => f * mag).find(f => f >= raw);
    const numW = (t, fs) => (t.replace(/[^0-9]/g, '').length * 9.9 + (t.match(/,/g) || []).length * 4.3 + (/[+−.]/.test(t) ? 10 : 0)) * fs / 17;
    const txtOf = r => { const [, v, kd] = r.st; return (kd === 'up' ? '+' : kd === 'down' ? '−' : v < 0 ? '−' : '') + n0(Math.abs(v)); };
    const need = r => { const tot = r.st[2] === 'sub' || r.st[2] === 'end'; return 10 + numW(txtOf(r), tot ? 17 : 15) + 5 + 24 + (r.st[4] ? 12 + r.st[4].length * 6.3 : 0) + 6; };
    mx = Math.ceil(mx / step) * step; mn = Math.floor(mn / step) * step; if (mx === mn) mx = mn + step;
    let X = v => X0 + (mx - v) * (X1 - X0) / (mx - mn);
    for (let k = 0; k < 4 && rows.some(r => X(Math.max(r.a, r.b)) - need(r) < 4); k++) { mx += step; X = v => X0 + (mx - v) * (X1 - X0) / (mx - mn); } // مساحة للأرقام والنسب على اليسار
    const U = Math.max(Math.abs(mx), Math.abs(mn)) >= 1e6 ? [1e6, 'مليون ريال'] : Math.max(Math.abs(mx), Math.abs(mn)) >= 1e4 ? [1e3, 'ألف ريال'] : [1, 'ريال'];
    const fmtT = v => (v < 0 ? '−' : '') + (+(Math.abs(v) / U[0]).toFixed(2)).toLocaleString('en-US');
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" class="chart bridge" role="img">';
    for (let t = mn; t <= mx + step / 2; t += step) { const x = X(t); s += '<line x1="' + x + '" x2="' + x + '" y1="' + (top - 4) + '" y2="' + axisY + '" stroke="' + (t === 0 ? '#CDBF9F' : '#EEE6D6') + '" stroke-width="' + (t === 0 ? 1.4 : 1) + '"/><text x="' + x + '" y="' + (axisY + 22) + '" class="bt" text-anchor="middle" direction="ltr" unicode-bidi="bidi-override" style="unicode-bidi:bidi-override;direction:ltr">' + fmtT(t) + '</text>'; }
    s += '<text x="' + X0 + '" y="' + (axisY + 22) + '" class="bt" text-anchor="end" direction="ltr" dx="-24">(' + U[1] + ')</text>';
    rows.forEach((r, i) => {
      const [lb, v, kd, col, note] = r.st, cy = top + i * pitch + pitch / 2, y = cy - bh / 2, xa = X(Math.max(r.a, r.b)), xb = X(Math.min(r.a, r.b)), tot = kd === 'sub' || kd === 'end';
      if (kd === 'sub' || kd === 'end') s += '<line x1="' + X0 + '" x2="' + W + '" y1="' + (cy - pitch / 2) + '" y2="' + (cy - pitch / 2) + '" stroke="#D9CCB0" stroke-width="1"/>';
      s += '<text x="' + W + '" y="' + (cy + 5) + '" class="bl' + (tot ? ' tot' : '') + '" text-anchor="start" direction="rtl">' + esc(lb) + '</text>';
      s += '<rect x="' + xa + '" y="' + y + '" width="' + Math.max(2, xb - xa) + '" height="' + bh + '" rx="3" fill="' + col + '"/>';
      if (i < n - 1) { const xr = X(r.r); s += '<line x1="' + xr + '" x2="' + xr + '" y1="' + (y + bh) + '" y2="' + (y + pitch) + '" stroke="' + C.mute + '" stroke-width="1" stroke-dasharray="2 3"/>'; }
      const txt = txtOf(r), fs = tot ? 17 : 15, nw = numW(txt, fs), ex = xa - 10;
      s += '<text x="' + ex + '" y="' + (cy + 6) + '" class="bv' + (tot ? ' tot' : '') + '" text-anchor="end" direction="ltr" unicode-bidi="bidi-override" style="unicode-bidi:bidi-override;direction:ltr">' + txt + '</text>';
      s += '<text x="' + (ex - nw - 5) + '" y="' + (cy + 6) + '" class="bu" text-anchor="end" direction="ltr">ريال</text>';
      if (note) s += '<text x="' + (ex - nw - 36) + '" y="' + (cy + 6) + '" class="bn" text-anchor="start" direction="rtl">' + esc(note) + '</text>';
    });
    return s + '</svg>';
  }
  // مخطط تدفق الأموال (Sankey) من اليمين: مصادر المال ← المتاح للتوزيع ← أين ذهب. العجز يُنقل للطرف المقابل فيبقى الطرفان متوازنين
  function flow(src, out, midLabel) {
    src = src.filter(x => x[1] > 0); out = out.filter(x => x[1] > 0);
    const W = 1000, H = 440, top = 66, bot = 424, gap = 16, nw = 14, mw = 30, XR = 842, XM = W / 2 - mw / 2, XL = 158 - nw;
    const tot = src.reduce((a, x) => a + x[1], 0) || 1, k = Math.max(src.length, out.length);
    const sc = (bot - top - gap * (k - 1)) / tot, mh = tot * sc, my = top + (bot - top - mh) / 2;
    const col = (arr) => { const h = arr.reduce((a, x) => a + x[1] * sc, 0) + gap * (arr.length - 1); let y = top + (bot - top - h) / 2; return arr.map(x => { const o = { lb: x[0], v: x[1], c: x[2], note: x[3], y: y, h: Math.max(2, x[1] * sc) }; y += x[1] * sc + gap; return o; }); };
    const S = col(src), O = col(out);
    const place = (arr) => { const ys = arr.map(n => n.y + n.h / 2); for (let it = 0; it < 30; it++) for (let i = 1; i < ys.length; i++) if (ys[i] - ys[i - 1] < 60) { const d = (60 - (ys[i] - ys[i - 1])) / 2; ys[i - 1] -= d; ys[i] += d; } const lo = top + 10, hi = bot - 22; const sh = Math.max(0, lo - ys[0]) - Math.max(0, ys[ys.length - 1] - hi); return ys.map(y => y + sh); };
    const ribbon = (x1, a1, b1, x2, a2, b2, g) => { const m = (x1 + x2) / 2; return '<path d="M' + x1 + ',' + a1 + 'C' + m + ',' + a1 + ' ' + m + ',' + a2 + ' ' + x2 + ',' + a2 + 'L' + x2 + ',' + b2 + 'C' + m + ',' + b2 + ' ' + m + ',' + b1 + ' ' + x1 + ',' + b1 + 'Z" fill="url(#' + g + ')"/>'; };
    const numW = (t, fs) => (t.replace(/[^0-9]/g, '').length * 9.9 + (t.match(/,/g) || []).length * 4.3) * fs / 17;
    let defs = '', body = '', my0 = my;
    S.forEach((n, i) => { defs += '<linearGradient id="fs' + i + '" x1="1" x2="0"><stop offset="0" stop-color="' + n.c + '" stop-opacity=".62"/><stop offset="1" stop-color="' + C.ink + '" stop-opacity=".3"/></linearGradient>'; const h = n.v * sc; body += ribbon(XR, n.y, n.y + h, XM + mw, my0, my0 + h, 'fs' + i); my0 += h; });
    my0 = my; O.forEach((n, i) => { defs += '<linearGradient id="fo' + i + '" x1="1" x2="0"><stop offset="0" stop-color="' + C.ink + '" stop-opacity=".3"/><stop offset="1" stop-color="' + n.c + '" stop-opacity=".62"/></linearGradient>'; const h = n.v * sc; body += ribbon(XM, my0, my0 + h, XL + nw, n.y, n.y + h, 'fo' + i); my0 += h; });
    body += '<rect x="' + XM + '" y="' + my + '" width="' + mw + '" height="' + mh + '" rx="4" fill="' + C.ink + '"/>';
    const total = n0(tot), tw = numW(total, 20);
    body += '<text x="' + (W / 2) + '" y="' + (my - 34) + '" class="fm" text-anchor="middle" direction="rtl">' + esc(midLabel) + '</text>';
    body += '<text x="' + (W / 2 + (tw + 26) / 2) + '" y="' + (my - 12) + '" class="fv big" text-anchor="end" direction="ltr" unicode-bidi="bidi-override" style="unicode-bidi:bidi-override;direction:ltr">' + total + '</text><text x="' + (W / 2 - (tw + 26) / 2) + '" y="' + (my - 12) + '" class="fu" text-anchor="start" direction="ltr">ريال</text>';
    const label = (n, ly, side) => {
      const x = side === 'r' ? W : XL - 12, t = n0(n.v), w = numW(t, 15), nx = side === 'r' ? XR + nw : XL, cy = n.y + n.h / 2;
      let o = '<rect x="' + (side === 'r' ? XR : XL) + '" y="' + n.y + '" width="' + nw + '" height="' + n.h + '" rx="2" fill="' + n.c + '"/>';
      if (side === 'r') { // يمين العقدة مباشرة: النص يبدأ من حافتها
        const tx = XR + nw + 12;
        o += '<text x="' + tx + '" y="' + (ly - 10) + '" class="fl" text-anchor="end" direction="rtl">' + esc(n.lb) + '</text>';
        o += '<text x="' + tx + '" y="' + (ly + 11) + '" class="fu" text-anchor="start" direction="ltr">ريال</text><text x="' + (tx + 23) + '" y="' + (ly + 11) + '" class="fv" text-anchor="start" direction="ltr" unicode-bidi="bidi-override" style="unicode-bidi:bidi-override;direction:ltr">' + t + '</text>';
        if (n.note) o += '<text x="' + tx + '" y="' + (ly + 28) + '" class="fn" text-anchor="end" direction="rtl">' + esc(n.note) + '</text>';
      } else {
        const tx = XL - 12;
        o += '<text x="' + tx + '" y="' + (ly - 10) + '" class="fl" text-anchor="start" direction="rtl">' + esc(n.lb) + '</text>';
        o += '<text x="' + tx + '" y="' + (ly + 11) + '" class="fv" text-anchor="end" direction="ltr" unicode-bidi="bidi-override" style="unicode-bidi:bidi-override;direction:ltr">' + t + '</text><text x="' + (tx - w - 5) + '" y="' + (ly + 11) + '" class="fu" text-anchor="end" direction="ltr">ريال</text>';
        if (n.note) o += '<text x="' + tx + '" y="' + (ly + 28) + '" class="fn" text-anchor="start" direction="rtl">' + esc(n.note) + '</text>';
      }
      return o;
    };
    const ls = place(S), lo = place(O);
    S.forEach((n, i) => { body += label(n, ls[i], 'r'); }); O.forEach((n, i) => { body += label(n, lo[i], 'l'); });
    body += '<text x="' + XR + '" y="22" class="fh" text-anchor="end" direction="rtl">مصادر المال</text><text x="' + (XL + nw) + '" y="22" class="fh" text-anchor="start" direction="rtl">أين ذهب</text>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" class="chart flow" role="img"><defs>' + defs + '</defs>' + body + '</svg>';
  }
  // إنفوجرافيك الحركة المالية: بطاقات المصادر (يمين) ← بطاقة المتاح (وسط) ← بطاقات أين ذهب (يسار)، والمسارات بعرض يساوي نسبة كل مبلغ
  function moneyFlow(src, out, hubLabel) {
    src = src.filter(x => x[1] > 0); out = out.filter(x => x[1] > 0);
    const VW = 1000, VH = 340, CW = 206, gap = 20, HW = 226, HH = 184, T = 154, HX = (VW - HW) / 2, HY = (VH - HH) / 2;
    const tot = src.reduce((a, x) => a + x[1], 0) || 1;
    const tint = (hex, a) => { const n = parseInt(hex.slice(1), 16), m = c => Math.round(255 - (255 - c) * a); return 'rgb(' + m(n >> 16) + ',' + m((n >> 8) & 255) + ',' + m(n & 255) + ')'; };
    const lay = (arr, x) => { const n = arr.length, h = Math.min(92, (VH - gap * (n - 1)) / n), y0 = (VH - (h * n + gap * (n - 1))) / 2; return arr.map((it, i) => ({ lb: it[0], v: it[1], c: it[2], note: it[3], x: x, y: y0 + i * (h + gap), h: h, t: Math.max(3, it[1] / tot * T) })); };
    const S = lay(src, VW - CW), O = lay(out, 0);
    const rib = (x1, c1, t1, x2, a2, c, dir) => { const m = (x1 + x2) / 2, a1 = c1 - t1 / 2, b1 = c1 + t1 / 2, b2 = a2 + t1; return '<path d="M' + x1 + ',' + a1 + 'C' + m + ',' + a1 + ' ' + m + ',' + a2 + ' ' + x2 + ',' + a2 + 'L' + x2 + ',' + b2 + 'C' + m + ',' + b2 + ' ' + m + ',' + b1 + ' ' + x1 + ',' + b1 + 'Z" fill="url(#' + c + ')"/>'; };
    let defs = '', paths = '', y = HY + (HH - T) / 2;
    S.forEach((n, i) => { defs += '<linearGradient id="mfs' + i + '" x1="1" x2="0"><stop offset="0" stop-color="' + n.c + '" stop-opacity=".7"/><stop offset="1" stop-color="' + n.c + '" stop-opacity=".22"/></linearGradient>'; paths += rib(n.x, n.y + n.h / 2, n.t, HX + HW, y, 'mfs' + i); y += n.t; });
    y = HY + (HH - T) / 2;
    O.forEach((n, i) => { defs += '<linearGradient id="mfo' + i + '" x1="0" x2="1"><stop offset="0" stop-color="' + n.c + '" stop-opacity=".7"/><stop offset="1" stop-color="' + n.c + '" stop-opacity=".22"/></linearGradient>'; paths += rib(n.x + CW, n.y + n.h / 2, n.t, HX, y, 'mfo' + i); y += n.t; });
    const P = (v, d) => (v / d * 100).toFixed(3) + '%';
    const card = (n, side) => '<div class="mf-c ' + side + '" style="right:' + P(VW - n.x - CW, VW) + ';top:' + P(n.y, VH) + ';width:' + P(CW, VW) + ';height:' + P(n.h, VH) + ';--c:' + n.c + ';background:' + tint(n.c, .1) + '">' +
      '<b>' + esc(n.lb) + '</b><span class="a">' + n0(n.v) + '<small>ريال</small></span>' + (n.note ? '<i>' + esc(n.note) + '</i>' : '') + '</div>';
    return '<div class="mf"><svg viewBox="0 0 ' + VW + ' ' + VH + '" preserveAspectRatio="none"><defs>' + defs + '</defs>' + paths + '</svg>' +
      S.map(n => card(n, 'src')).join('') + O.map(n => card(n, 'out')).join('') +
      '<div class="mf-h" style="right:' + P(HX, VW) + ';top:' + P(HY, VH) + ';width:' + P(HW, VW) + ';height:' + P(HH, VH) + '"><b>' + esc(hubLabel) + '</b><em></em><span class="a">' + n0(tot) + '</span><small>ريال</small></div>' +
      '<div class="mf-t r">مصادر المال</div><div class="mf-t l">أين ذهب</div></div>';
  }
  // شريط نسب أفقي بعنوان ومجموع
  function shareBar(title, total, parts) {
    parts = parts.filter(x => x[1] > 0); const t = parts.reduce((a, x) => a + x[1], 0) || 1;
    return '<div class="sb"><div class="sb-h"><b>' + esc(title) + '</b>' + (total != null ? '<span>' + n0(total) + ' <small>ريال</small></span>' : '') + '</div><div class="sb-bar">' +
      parts.map(x => { const p = x[1] / t * 100; return '<i style="flex-basis:' + p.toFixed(2) + '%;background:' + x[2] + '">' + (p >= 9 ? Math.round(p) + '%' : '') + '</i>'; }).join('') + '</div><div class="sb-l">' +
      parts.map(x => '<span><i style="background:' + x[2] + '"></i>' + esc(x[0]) + ' <b>' + Math.round(x[1] / t * 100) + '%</b></span>').join('') + '</div></div>';
  }
  // «من أين جاء المال وأين ذهب»: شريطان بطول واحد (المجموع نفسه)، الأعلى للمصادر والأسفل للاستخدامات
  function sourcesUses(src, out, hub) {
    src = src.filter(x => x[1] > 0); out = out.filter(x => x[1] > 0);
    const tot = src.reduce((a, x) => a + x[1], 0) || 1;
    const segs = (arr, tot) => { const MIN = 15; let ws = arr.map(x => x[1] / tot * 100); const small = ws.filter(w => w < MIN).length; if (small && arr.length > 1) { const big = ws.reduce((a, w) => a + (w >= MIN ? w : 0), 0), room = 100 - small * MIN; ws = ws.map(w => w < MIN ? MIN : w * room / big); } let acc = 0; return arr.map((x, i) => { const w = ws[i], o = { lb: x[0], v: x[1], c: x[2], w: w, mid: acc + w / 2 }; acc += w; return o; }); };
    // مواضع التسميات: في منتصف كل قطعة، وتُزاح إن تقاربت (العرض التقديري بالنسبة المئوية من عرض الشريط)
    const place = arr => { const L = arr.map(o => ({ c: o.mid, w: Math.min(Math.max.apply(null, o.lb.split('|').map(t => t.length)), 40) * .52 + 2 })); for (let it = 0; it < 40; it++) for (let i = 1; i < L.length; i++) { const need = (L[i - 1].w + L[i].w) / 2 - (L[i].c - L[i - 1].c); if (need > 0) { L[i - 1].c -= need / 2; L[i].c += need / 2; } } L.forEach(l => { l.c = Math.min(100 - l.w / 2, Math.max(l.w / 2, l.c)); }); return L.map(l => l.c); };
    const bar = (arr, cls) => { const S = segs(arr, arr.reduce((a, x) => a + x[1], 0) || 1), pos = place(S);
      const labels = S.map((o, i) => '<div class="su-l" style="right:' + pos[i].toFixed(2) + '%;--c:' + o.c + '"><b>' + o.lb.split('|').map(esc).join('<br>') + '</b></div>').join('');
      const ticks = S.map((o, i) => Math.abs(pos[i] - o.mid) > .8 ? '<i class="su-k" style="right:' + o.mid.toFixed(2) + '%"></i>' : '').join('');
      return '<div class="su-row ' + cls + '"><div class="su-ls">' + labels + '</div><div class="su-bar">' + S.map(o => '<i style="flex-basis:' + o.w.toFixed(3) + '%;background:' + o.c + '"><span dir="ltr">' + n0(o.v) + '</span><small>ريال</small></i>').join('') + ticks + '</div></div>'; };
    return '<div class="su"><div class="su-hero"><span>' + n0(tot) + '</span><small>ريال</small><b>' + esc(hub) + '</b></div>' +
      '<div class="su-t">من أين جاء المال؟</div>' + bar(src, 'in') +
      '<div class="su-gap"></div>' +
      '<div class="su-t">وأين ذهب؟</div>' + bar(out, 'out') + '</div>';
  }
  function months(z, s, hlIdx) {
    const w = 1000, h = 330, base = 270, top = 30, slot = w / 12, bw = slot * .56, mx = Math.max(...z.map((v, i) => v + s[i]), 1), sc = (base - top) / mx;
    let o = '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" class="chart" role="img"><line x1="0" x2="' + w + '" y1="' + base + '" y2="' + base + '" stroke="' + C.grid + '" stroke-width="1.5"/>';
    for (let i = 0; i < 12; i++) {
      const cx = w - slot * (i + .5), hz = z[i] * sc, hs = s[i] * sc, hi = i === hlIdx;
      if (hz > 0) o += '<rect x="' + (cx - bw / 2) + '" y="' + (base - hz) + '" width="' + bw + '" height="' + hz + '" fill="' + (hi ? C.hl : C.z) + '"' + (hs > 0 ? '' : ' rx="3"') + '/>';
      if (hs > 0) o += '<rect x="' + (cx - bw / 2) + '" y="' + (base - hz - hs - (hz > 0 ? 2 : 0)) + '" width="' + bw + '" height="' + hs + '" rx="3" fill="' + (hi ? '#D98E6E' : C.s) + '"/>';
      const tot = z[i] + s[i];
      if (tot > 0) o += '<text x="' + cx + '" y="' + (base - hz - hs - 10) + '" class="mv" text-anchor="middle" direction="ltr">' + (tot >= 100000 ? Math.round(tot / 1000) + 'k' : n0(tot)) + '</text>';
      o += '<text x="' + cx + '" y="' + (base + 24) + '" class="ml' + (hi ? ' hi' : '') + '" text-anchor="middle" direction="rtl">' + HM[i] + '</text>';
    }
    return o + '</svg>';
  }
  function compare(hist) {
    const w = 1000, h = 330, base = 270, top = 34, n = hist.length, slot = w / n, bw = Math.min(70, slot * .3), mx = Math.max(...hist.map(x => Math.max(x.income, x.dist)), 1), sc = (base - top) / mx;
    let o = '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" class="chart" role="img"><line x1="0" x2="' + w + '" y1="' + base + '" y2="' + base + '" stroke="' + C.grid + '" stroke-width="1.5"/>';
    hist.forEach((x, i) => {
      const cx = w - slot * (i + .5), cur = i === n - 1;
      [[x.income, cur ? C.z : '#7FB5A8', 1], [x.dist, cur ? C.s : '#E0C894', -1]].forEach(([v, col, side]) => {
        const hh = v * sc, X = cx + (side > 0 ? 3 : -3 - bw);
        o += '<rect x="' + X + '" y="' + (base - hh) + '" width="' + bw + '" height="' + Math.max(1, hh) + '" rx="4" fill="' + col + '"/>';
        o += '<text x="' + (X + bw / 2) + '" y="' + (base - hh - 8) + '" class="mv" text-anchor="middle" direction="ltr">' + n0(v) + '</text>';
      });
      o += '<text x="' + cx + '" y="' + (base + 26) + '" class="ml' + (cur ? ' hi' : '') + '" text-anchor="middle">' + esc(x.year) + 'هـ</text>';
    });
    return o + '</svg>';
  }
  function dotgrid(k) {
    let o = '<svg viewBox="0 0 220 220" width="100%" class="chart" role="img">';
    for (let i = 0; i < 100; i++) { const r = Math.floor(i / 10), c = i % 10; o += '<rect x="' + (200 - c * 22) + '" y="' + (r * 22) + '" width="18" height="18" rx="3" fill="' + (i < k ? C.s : C.grid) + '"/>'; }
    return o + '</svg>';
  }
  function qr(url) {
    if (!url || typeof qrcode !== 'function') return '';
    try {
      const q = qrcode(0, 'M'); q.addData(url); q.make(); const n = q.getModuleCount(); let d = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ',' + r + 'h1v1h-1z';
      return '<svg viewBox="0 0 ' + n + ' ' + n + '" class="qrsvg" shape-rendering="crispEdges"><path d="' + d + '" fill="#0F3D3E"/></svg>';
    } catch (e) { return ''; }
  }

  /* ===== الخطوط: ثمانية من الخادم (للمستخدم المسجَّل فقط) أو المثبّتة على الجهاز، ثم بدائل مفتوحة الترخيص ===== */
  function fontCss(base, F) {
    const TH = [['TD', 'thmanyahserifdisplay', [[300, 'Light'], [700, 'Bold'], [900, 'Black']], 'thmanyah serif display'],
      ['TT', 'thmanyahseriftext', [[400, 'Regular'], [500, 'Medium']], 'thmanyah serif text'],
      ['TS', 'thmanyahsans', [[400, 'Regular'], [500, 'Medium'], [700, 'Bold']], 'thmanyah sans']];
    let css = '';
    TH.forEach(([fam, file, ws, full]) => ws.forEach(([w, nm]) => {
      const key = file + '-' + nm, src = [];
      if (F && F[key]) src.push('url(data:font/woff2;base64,' + F[key] + ') format("woff2")');
      src.push('local("' + full + ' ' + nm + '")', 'local("' + file + '-' + nm + '")');
      css += '@font-face{font-family:' + fam + ';font-weight:' + w + ';src:' + src.join(',') + '}';
    }));
    const L = (fam, f, w, range) => '@font-face{font-family:' + fam + ';font-weight:' + w + ';src:url(' + base + 'fonts/' + f + '.woff2) format("woff2")' + (range ? ';unicode-range:' + range : '') + '}';
    css += L('PX', 'ibm-plex-sans-arabic-latin-400-normal', 400, 'U+0000-00FF,U+2000-206F') + L('PX', 'ibm-plex-sans-arabic-latin-500-normal', 500, 'U+0000-00FF,U+2000-206F') + L('PX', 'ibm-plex-sans-arabic-latin-600-normal', 600, 'U+0000-00FF,U+2000-206F') +
      L('PXA', 'ibm-plex-sans-arabic-arabic-400-normal', 400) + L('PXA', 'ibm-plex-sans-arabic-arabic-500-normal', 500) + L('PXA', 'ibm-plex-sans-arabic-arabic-700-normal', 700) +
      L('AM', 'amiri-arabic-400-normal', 400) + L('AM', 'amiri-arabic-700-normal', 700);
    return css;
  }

  /* ===== الأنماط ===== */
  const CSS = `
@page{size:297mm 210mm;margin:0}
:root{--ink:#0F3D3E;--ink2:#2F5F5C;--mute:#5E716F;--gold:#B08A4A;--gold2:#C29342;--sand:#F5F0E6;--paper:#FBF8F2;--line:#E6DDCB;--z:#00876B;--hl:#B4532F}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#cfc8bb}
body{font-family:TS,PXA,sans-serif;color:var(--ink);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.TD{font-family:TD,AM,serif}.n,.chart .vl,.chart .wv,.chart .mv{font-family:PX,TS,sans-serif}
.page{--pg:var(--paper);width:297mm;height:210mm;position:relative;overflow:hidden;background:var(--pg);padding:18mm 20mm 20mm;margin:0 auto 6mm;break-after:page;page-break-after:always}
.page:last-child{break-after:auto;page-break-after:auto}
@media print{html,body{background:none}.page{margin:0}.bar{display:none!important}}
.bar{position:sticky;top:0;z-index:9;display:flex;gap:10px;align-items:center;justify-content:center;padding:10px;background:#0F3D3E;color:#F5F0E6;font:500 15.5px TS,PXA,sans-serif;margin-bottom:12px;flex-wrap:wrap}
.bar button{font:600 17px TS,PXA,sans-serif;padding:9px 18px;border-radius:8px;border:0;background:#C29342;color:#0F3D3E;cursor:pointer}
.bar button.alt{background:transparent;border:1px solid #C29342;color:#F5F0E6}
.bar span{opacity:.85}
.foot{position:absolute;bottom:9mm;right:20mm;left:20mm;display:flex;justify-content:space-between;align-items:center;font:400 10pt TS,PXA;color:var(--mute);border-top:.6pt solid var(--line);padding-top:3mm}
.foot b{font:500 9.5pt PX,TS;color:var(--gold)}
.eyebrow{font:500 10pt TS,PXA;color:var(--gold);margin-bottom:1.5mm}
h2{font:700 25pt/1.35 TD,AM,serif;color:var(--ink);font-feature-settings:'swsh'}
h3{font:700 15pt TS,PXA;color:var(--ink);margin-bottom:1mm}
.sec-head{display:flex;align-items:flex-end;gap:7mm;margin-bottom:9mm;padding-bottom:5mm;border-bottom:.8pt solid var(--line)}
.sec-head .num{font:300 46pt/1 TD,AM,serif;color:var(--gold2);min-width:22mm}
.sec-head.sm{margin-bottom:7mm}
.logo{background:center/contain no-repeat;aspect-ratio:1052/348}
.ltr{direction:ltr;unicode-bidi:isolate;display:inline-block}
/* cover / divider / back */
.art{position:absolute;inset:0;overflow:hidden}.art>svg{position:absolute;inset:0;width:100%;height:100%}
.cover,.divider,.back{padding:0}
.t-dark{color:#F5F0E6}.t-light{color:#0F3D3E}
.t-dark .art{color:#F5F0E6}.t-light .art{color:#0F3D3E}
.blk{position:absolute;right:84px;top:70px;bottom:62px;width:430px;display:flex;flex-direction:column;z-index:2}
.fund b{font:900 24px/1 TD,AM,serif;color:#C29342;font-feature-settings:'swsh'}
.t-light .fund b{color:#B08A4A}
.fund .logo{width:270px;margin-top:4px}
.mid{margin-top:auto}
.eb{font:500 14.5px TS,PXA;color:#C29342;display:flex;align-items:center;gap:12px}.eb i{flex:0 0 46px;height:1px;background:#C29342}
.t-light .eb{color:#B08A4A}
.yrw{display:flex;align-items:flex-end;gap:8px;margin:12px 0 4px}.yrw svg{display:block;height:150px;width:auto}
.yrw .h{font:300 50px/1 TD,AM,serif;color:#C29342;margin-bottom:12px}
.orn{display:flex;align-items:center;gap:10px;width:200px;margin:2px 0 14px}.orn .dm{width:6px;height:6px;background:#C29342;transform:rotate(45deg)}.orn i{flex:1;height:1px;background:#C29342;opacity:.7}
.tt{font:700 58px/1.2 TD,AM,serif;font-feature-settings:'swsh'}
.t-dark .tt{color:#F7F1E4}.t-light .tt{color:#0F3D3E}
.meta{margin-top:auto;border-top:1px solid rgba(194,147,66,.35);padding-top:16px;display:grid;grid-template-columns:auto auto auto;justify-content:space-between;gap:20px;font:400 14px/1.6 TS,PXA}
.meta b{display:block;font:500 12px TS,PXA;color:#C29342}.t-light .meta b{color:#B08A4A}
.dv{position:absolute;right:84px;top:0;bottom:0;width:430px;display:flex;flex-direction:column;justify-content:center;z-index:2}
.dv-num{font:300 40px TD,AM,serif;color:#C29342}
.dv-k{font:700 84px/1.25 TD,AM,serif;font-feature-settings:'swsh'}
.dv-big{font:300 64px/1.2 TD,AM,serif;color:#C29342;margin-top:6px}.dv-big small{font:500 18px TS,PXA;margin-right:10px;opacity:.85}
.t-dark .dv-big small{color:#F5F0E6}.t-light .dv-big small{color:#0F3D3E}
.dv p{font:400 19px/1.8 TT,PXA;opacity:.85;margin-top:14px}
.divider .foot,.back .foot{z-index:3;border-color:rgba(194,147,66,.25)}.t-dark .foot{color:rgba(245,240,230,.6)}
.bk{position:absolute;right:84px;top:0;bottom:0;width:430px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;z-index:2}
.bk .logo{width:300px;margin-top:4px}.bk p{font:400 17px/1.9 TT,PXA;opacity:.9;margin-top:10px}
.bk .rule{width:56px;height:1px;background:#C29342;margin:26px 0 14px}.bk em{font:400 14px TS,PXA;font-style:normal;opacity:.8}
.bk .ct{font:500 13.5px PX,TS;opacity:.75;margin-top:8px;direction:ltr}
/* official */
.off{display:grid;grid-template-columns:1.15fr 1fr;gap:16mm;height:100%}
.off-fund b{font:900 22.5pt/1 TD,AM,serif;color:var(--gold);display:block;margin-bottom:1mm;font-feature-settings:'swsh'}
.off-fund .logo{width:84mm;margin:1mm 0 5mm}
.off-sub{font:400 11pt/1.9 TT,PXA;color:var(--ink2);margin-bottom:9mm}
.off-meta{display:grid;gap:4mm}.off-meta div{display:grid;grid-template-columns:30mm 1fr;border-top:.6pt solid var(--line);padding-top:3mm}
.off-meta dt{font:500 10pt TS,PXA;color:var(--gold)}.off-meta dd{font:500 12pt TS,PXA}
.off-l{background:var(--sand);margin:-18mm 0 -20mm -20mm;padding:22mm 18mm 20mm 20mm}
.board{list-style:none}.board li{font:500 12.5pt/1 TS,PXA;padding:4.1mm 0;border-bottom:.6pt solid var(--line)}
.board.sm li{font-size:11pt;padding:3mm 0}
/* prose */
.ayah{font:400 22.5pt/2 AM,serif;color:#7A5F2E;text-align:center;margin:0 0 9mm}
.prose p{font:400 13.5pt/2.15 TT,PXA;color:#203e3d;margin-bottom:3mm;text-align:justify}
.prose .lead{font:500 16.5pt/1.95 TT,PXA;color:var(--ink)}
.prose.two{column-count:2;column-gap:14mm}.prose.one{max-width:205mm}.prose.narrow{max-width:none}.news-g{display:grid;grid-template-columns:1.45fr 1fr;gap:16mm;align-items:start}.news-g{margin-top:9mm}.prose.narrow p{margin:0 0 6mm}.prose.narrow .lead{margin-bottom:8mm}.nf{background:var(--sand);border-right:2.5pt solid var(--gold2);padding:8mm 8mm 9mm;display:grid;gap:7mm}.nf-h{font:700 12pt TS,PXA;color:var(--gold);padding-bottom:3mm;border-bottom:.6pt solid var(--line)}.nf-i{line-height:1.5;padding-bottom:6mm;border-bottom:.6pt solid var(--line)}.nf-i:last-child{border-bottom:0;padding-bottom:0}.nf-i b{display:block;font:600 11.5pt TS,PXA;color:var(--ink2);margin-bottom:2.5mm}.nf-d{font:600 15pt TD,PX,serif;color:var(--ink)}.nf-g{font:400 11.5pt TS,PXA;color:var(--mute);margin-top:1mm}.nf-w{font:500 11.5pt TS,PXA;color:var(--ink2);margin-top:3mm}.nf-n{font:500 11.5pt TS,PXA;color:var(--ink2);margin-top:2mm}.nf-n span{font:600 12.5pt PX,TS;color:var(--ink);margin-right:1.5mm}
.prose .sign{font:700 13pt TS,PXA;color:var(--gold);text-align:left;margin-top:5mm}
/* toc */
.toc{list-style:none;columns:2;column-gap:18mm;margin-top:4mm}
.toc li{display:flex;align-items:baseline;gap:4mm;padding:5mm 0;border-bottom:.6pt solid var(--line);break-inside:avoid}
.toc li i{font:300 21pt/1 TD,AM,serif;color:var(--gold2);font-style:normal;min-width:12mm}
.toc li span{font:500 15pt TS,PXA;flex:1}.toc li b{font:500 13pt PX,TS;color:var(--mute)}
/* kpis */
.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:9mm 12mm}
.kpi{border-top:2pt solid var(--gold2);padding-top:4mm}
.kpi b{display:block;font:500 31pt/1.15 TD,PX,serif;color:var(--ink)}
.kpi span{display:block;font:700 12.5pt TS,PXA;margin-top:1.5mm}
.kpi em{display:block;font:400 11pt TS,PXA;color:var(--mute);font-style:normal;margin-top:1mm}
.kpi .up{color:var(--z)}.kpi .dn{color:var(--hl)}
.note{font:400 13.5pt/1.9 TT,PXA;color:var(--ink2);margin-top:10mm;max-width:190mm}
.dek{font:400 13.5pt/1.9 TT,PXA;color:var(--ink2);max-width:200mm;margin:-3mm 0 4mm}
.su{margin-top:3mm}.su-hero{display:flex;align-items:baseline;gap:2.5mm;margin:2mm 0 6mm}.su-hero span{font:300 40pt/1 TD,PX,serif;color:var(--ink);direction:ltr}.su-hero small{font:500 12pt TS,PXA;color:var(--ink2)}.su-hero b{font:500 13pt TS,PXA;color:var(--gold2);margin-right:4mm;padding-right:4mm;border-right:1px solid var(--line)}.su-t{font:600 10.5pt TS,PXA;color:var(--gold2);margin-bottom:2mm}.su-t.b{margin:2mm 0 0}.su-row{position:relative}.su-ls{position:relative;height:15mm}.su-row.out .su-ls{height:9mm}.su-row.out .su-ls{order:2}.su-row.out{display:flex;flex-direction:column}.su-l{position:absolute;bottom:2.6mm;transform:translateX(50%);text-align:center;white-space:nowrap}.su-row.out .su-l{bottom:auto;top:2.6mm}.su-l b{display:block;font:600 10.5pt TS,PXA;color:var(--ink)}.su-l span{display:block;font:400 19pt/1.15 TD,PX,serif;color:var(--c)}.su-l small{font:500 9pt TS,PXA;color:var(--ink2)}.su-bar{position:relative;display:flex;gap:1mm;height:16mm}.su-bar>i small{font:500 9.5pt TS,PXA;opacity:.9}.su-bar>i{display:flex;align-items:baseline;gap:1.8mm;justify-content:center;padding-top:3.6mm;box-sizing:border-box;font:600 15pt PX,TS;color:#fff;font-style:normal;min-width:.8mm;border-radius:1.2mm}.su-bar>i:first-child{border-radius:0 3mm 3mm 0}.su-bar>i:last-child{border-radius:3mm 0 0 3mm}.su-bar>i:only-child{border-radius:3mm}.su-k{position:absolute;width:0;height:2mm;border-right:1px solid var(--mute);top:-2.2mm}.su-row.out .su-k{top:auto;bottom:-2.2mm}.su-gap{height:3mm}.su-l b{white-space:nowrap;line-height:1.6}.su-l em{display:block;font:400 10.5pt/1.3 TS,PXA;color:var(--mute);font-style:normal;margin-bottom:.6mm}.su-eq em{flex:1;height:0;border-top:1px dashed #D9CCB0}.su-eq span{font:400 9pt TS,PXA;color:var(--mute)}.su-ins{display:flex;gap:8mm;margin-top:5mm;border-top:1px solid var(--line);padding-top:4mm}.su-ins p{flex:1;font:400 13.5pt/1.8 TT,PXA;color:var(--ink2);margin:0}.su-ins b{font:600 12pt PX,TS;color:var(--ink)}.mf{position:relative;width:100%;aspect-ratio:1000/340;margin:9mm 0 4mm}.mf>svg{position:absolute;inset:0;width:100%;height:100%}.mf-c{position:absolute;box-sizing:border-box;border-radius:3mm;border:1px solid rgba(15,61,62,.08);display:flex;flex-direction:column;justify-content:center;padding:0 5mm;gap:.6mm}.mf-c{overflow:hidden}.mf-c::before{content:'';position:absolute;top:0;bottom:0;width:2mm;background:var(--c)}.mf-c.src::before{left:0}.mf-c.out::before{right:0}.mf-c.out{padding-right:6.5mm}.mf-c b{font:600 12pt TS,PXA;color:var(--ink)}.mf-c .a{font:400 20pt/1.05 TD,PX,serif;color:var(--c);direction:rtl}.mf-c .a small{font:500 9.5pt TS,PXA;color:var(--ink2);margin-right:1.5mm}.mf-c i{font:400 9pt TS,PXA;color:var(--mute);font-style:normal}.mf-h{position:absolute;box-sizing:border-box;border-radius:4mm;background:var(--ink);border:1.2px solid var(--gold2);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;box-shadow:0 2mm 5mm rgba(15,61,62,.18)}.mf-h b{font:600 13pt TS,PXA;color:#F5F0E6}.mf-h em{display:block;width:16mm;height:.4mm;background:var(--gold2);margin:2.2mm 0}.mf-h .a{font:400 24pt/1 TD,PX,serif;color:#fff}.mf-h small{font:500 10pt TS,PXA;color:#E8D9B5;margin-top:1mm}.mf-t{position:absolute;top:-6.5mm;font:600 9.5pt TS,PXA;color:var(--gold2)}.mf-t.r{right:0}.mf-t.l{left:0}.mf-band{display:grid;grid-template-columns:1fr 40mm 1fr;gap:7mm;align-items:start;border-top:1px solid var(--line);padding-top:4mm}.sb-h{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:2mm}.sb-h b{font:600 11pt TS,PXA;color:var(--ink)}.sb-h span{font:400 15.5pt TD,PX,serif;color:var(--ink)}.sb-h small{font:500 9pt TS,PXA;color:var(--ink2)}.sb-bar{display:flex;height:7mm;border-radius:3.5mm;overflow:hidden;gap:.6mm;background:var(--line)}.sb-bar i{display:flex;align-items:center;justify-content:center;font:600 9.5pt PX,TS;color:#fff;font-style:normal;min-width:1mm}.sb-l{display:flex;gap:3.5mm;margin-top:2mm;flex-wrap:nowrap;white-space:nowrap}.sb-l span{font:400 9pt TS,PXA;color:var(--ink2);display:flex;align-items:center;gap:1.5mm}.sb-l span i{width:2.5mm;height:2.5mm;border-radius:50%;display:inline-block}.sb-l b{font:600 9.5pt PX,TS;color:var(--ink)}.mf-k{text-align:center;border-inline:1px solid var(--line);padding:0 2mm}.mf-k span{display:block;font:400 26pt/1 TD,PX,serif;color:var(--gold2);direction:ltr}.mf-k b{display:block;font:600 10pt TS,PXA;color:var(--ink);margin-top:1.5mm}.mf-k i{display:block;font:400 8.5pt TS,PXA;color:var(--mute);font-style:normal}.flow .fh{font:600 13.5px TS,PXA;fill:var(--gold2)}.flow .fm{font:600 15.5px TS,PXA;fill:var(--ink2)}.flow .fl{font:600 15.5px TS,PXA;fill:var(--ink)}.flow .fv{font:600 17px PX,TS;fill:var(--ink)}.flow .fv.big{font-size:20px;font-weight:700}.flow .fu{font:500 13.5px TS,PXA;fill:var(--ink2)}.flow .fn{font:400 13px TS,PXA;fill:var(--mute)}.bridge .bl{font:500 17px TS,PXA;fill:var(--ink2)}.bridge .bl.tot{font-weight:700;fill:var(--ink)}.bridge .bv{font:600 17px PX,TS;fill:var(--ink)}.bridge .bv.tot{font-size:19px;font-weight:700}.bridge .bu{font:500 13.5px TS,PXA;fill:var(--ink2)}.bridge .bn{font:400 13.5px TS,PXA;fill:var(--mute)}.bridge .bt{font:400 12.5px TS,PXA;fill:var(--mute)}.foot-note{font:400 9.5pt TS,PXA;color:var(--mute);margin-top:2mm}
/* charts */
.chart text{font-family:TS,PXA}
.chart .lb{font:600 15px TS,PXA;fill:var(--ink)}.chart .sb{font:400 13.5px TS,PXA;fill:var(--mute)}
.chart .vl{font:600 15.5px PX,TS;fill:var(--ink)}
.chart .wv{font:500 19px PX,TS;fill:var(--ink)}a[x-apple-data-detectors],a[href^="tel"]{color:inherit!important;text-decoration:none!important;font:inherit!important}.chart .wu{font:500 15.5px TS,PXA;font-family:TS,PXA;fill:var(--ink2)}.chart .wl{font:500 15.5px TS,PXA;fill:var(--ink2)}
.chart .mv{font:500 14.5px PX,TS;fill:var(--ink2)}.chart .ml{font:500 15.5px TS,PXA;fill:var(--mute)}.chart .ml.hi{fill:var(--hl);font-weight:700}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:14mm}
.grid3{display:grid;grid-template-columns:1.25fr 1fr;gap:14mm;align-items:start}
.cap{font:400 11pt TS,PXA;color:var(--mute);margin-bottom:3mm}
.panel.soft{background:var(--sand);padding:6mm 7mm}
.split{display:flex;height:12mm;margin:4mm 0}.split .seg{border-radius:4px}.split .gap{width:2px}
.splitlab{display:flex;justify-content:space-between;font:500 14pt TS,PXA}.splitlab b{font:500 28pt TD,PX,serif;margin-left:1.5mm}
.splitlab span{display:block;font:400 11.5pt TS,PXA;color:var(--mute)}
.splitlab div:first-child b{color:var(--z)}.splitlab div:last-child{text-align:left}.splitlab div:last-child b{color:#9a7232}
.legend{display:flex;gap:6mm;font:500 10pt TS,PXA;color:var(--ink2);margin:0 0 2mm}.legend i{display:inline-block;width:3.2mm;height:3.2mm;border-radius:1mm;margin-left:1.5mm;vertical-align:-.4mm}
.insight{margin-top:5mm;background:var(--sand);border-right:2.5pt solid var(--gold2);padding:4mm 5mm;font:400 13.5pt/1.85 TT,PXA;color:var(--ink)}
.insight b{font:700 14pt TD,PX,serif;color:var(--hl)}
.big100{display:flex;gap:8mm;align-items:center}.big100 .dg{width:58mm}.big100 b{display:block;font:300 54pt/1 TD,PX,serif;color:var(--gold2)}.big100 p{font:400 13.5pt/1.9 TT,PXA;color:var(--ink2)}
/* tables */
.tp-head{display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:5mm;padding-bottom:3mm;border-bottom:.8pt solid var(--line)}
.tp-head h2{font-size:20pt}.tp-head .cnt{font:400 11pt TS,PXA;color:var(--mute)}
.tcols{display:grid;grid-template-columns:1fr 1fr;gap:10mm;height:150mm}.tcols.one{grid-template-columns:1fr}
.tcol{overflow:hidden;height:150mm}
table{width:100%;border-collapse:collapse}
th{font:500 calc(10.5pt*var(--k,1)) TS,PXA;color:var(--gold);text-align:right;padding:0 1.5mm 2mm;border-bottom:.8pt solid var(--ink)}th.m{text-align:left}
td{font:400 calc(12.5pt*var(--k,1))/1.3 TS,PXA;padding:calc(1.2mm*var(--k,1)) 1.5mm;border-bottom:.5pt solid var(--line);vertical-align:top}
td.nm{line-height:1.45}.nk{white-space:nowrap}.tg{display:inline-block;white-space:nowrap;font:500 .74em TS,PXA;color:var(--gold);border:.6pt solid var(--gold2);border-radius:2mm;padding:.1mm 1.8mm;margin-right:1mm;vertical-align:.1em}td.i{font:400 calc(10pt*var(--k,1)) PX,TS;color:var(--mute);width:9mm}
td.m{font:500 calc(12.5pt*var(--k,1)) PX,TS;text-align:left;font-variant-numeric:tabular-nums;width:22mm;white-space:nowrap}
tr:nth-child(even) td{background:rgba(245,240,230,.55)}
tr.tot td{border-top:.8pt solid var(--ink);font-weight:700;background:none}
tr.tot2 td{background:var(--ink)!important;color:var(--sand);font-weight:700;padding:2.5mm 1.5mm}tr.tot2 td.m{color:var(--gold2);font:600 calc(12.5pt*var(--k,1)) PX,TS}tr.tot2 td.tf{color:var(--sand)}tr.tot3 td{background:none!important;border:0;padding:3.5mm 0 0}tr.tot3 .tb{display:flex;align-items:center;gap:5mm;background:var(--ink);color:var(--sand);border-radius:2.5mm;padding:3.2mm 6mm;border-bottom:1.6pt solid var(--gold2)}tr.tot3 .tt{font:700 calc(13.5pt*var(--k,1)) TS,PXA;flex:none}tr.tot3 .tw{flex:1;font:400 calc(11.5pt*var(--k,1)) TT,PXA;color:#D9CCB0;text-align:center}tr.tot3 .tb:not(:has(.tw)) .tt{flex:1}tr.tot3 .tb b{font:600 calc(17pt*var(--k,1)) PX,TS;color:var(--gold2);letter-spacing:.2pt;flex:none}tr.tot3 .tb small{font:500 calc(11pt*var(--k,1)) TS,PXA;color:#D9CCB0;flex:none}
.dist td{font-size:calc(12.5pt*var(--k,1));padding:2mm 2mm}.dist td.m{font-size:calc(12.5pt*var(--k,1));width:28mm}.dist td.tf{font-size:calc(12pt*var(--k,1));color:var(--ink2);width:70mm}
.opt td{font-size:calc(12.5pt*var(--k,1));padding:2.2mm 2mm}.opt td.m{width:30mm}
/* news / notes / give */
.tl{border-right:1.2pt solid var(--gold2);padding-right:6mm;display:grid;gap:5mm}
.notes{display:grid;grid-template-columns:1fr 1fr;gap:6mm 14mm}
.notes>div{position:relative;padding-right:12mm;break-inside:avoid}
.notes i{position:absolute;right:0;top:-1mm;font:300 22pt/1 TD,AM,serif;color:var(--gold2);font-style:normal}
.notes h4{font:700 13pt TS,PXA;margin-bottom:1mm}.notes p{font:400 13pt/1.85 TT,PXA;color:#203e3d;text-align:justify}
.give{display:grid;grid-template-columns:1.2fr 1fr;gap:16mm;height:100%;align-items:center}
h2.big{font-size:32pt;margin-bottom:4mm}
.bank{display:grid;margin-top:6mm}.bank div{display:grid;grid-template-columns:28mm 1fr;padding:3.6mm 0;border-top:.6pt solid var(--line)}
.bank span{font:500 10pt TS,PXA;color:var(--gold)}.bank b{font:500 13pt TS,PXA;justify-self:start}.bank b.ltr{font:500 14pt PX,TS;letter-spacing:.4pt}
.give-l{background:var(--sand);align-self:stretch;display:flex;flex-direction:column;justify-content:center;gap:9mm;margin:-18mm 0 -20mm -20mm;padding:12mm 12mm 12mm 22mm}
.steps ol{padding-right:5mm;font:400 13.5pt/2 TT,PXA}
.qr{display:flex;gap:6mm;align-items:center}.qrsvg{width:34mm;height:34mm;flex:none;background:#FBF8F2;padding:1.5mm}
.qr b{display:block;font:700 13pt TS,PXA}.qr span{display:block;font:400 10pt TS,PXA;color:var(--mute);margin-top:1mm}.qr span.ltr{font:500 10.5pt PX,TS;color:var(--ink)}
`;

  /* نسخة المطبعة: هامش قص 3 مم + مساحة 5 مم لعلامات القص. المقاس النهائي بعد القص 297×210 مم */
  const BLEED = (function () {
    const B = 3, S = 5, O = B + S, W = 297 + 2 * O, H = 210 + 2 * O, L = S - .5, k = .15, m = v => v + 'mm';
    const lines = [[0, O, L, k], [0, H - O, L, k], [W - L, O, L, k], [W - L, H - O, L, k], [O, 0, k, L], [W - O, 0, k, L], [O, H - L, k, L], [W - O, H - L, k, L]];
    const bg = lines.map(() => 'linear-gradient(#000,#000)').join(','), pos = lines.map(l => m(l[0]) + ' ' + m(l[1])).join(','), sz = lines.map(l => m(l[2]) + ' ' + m(l[3])).join(',');
    return '@page{size:' + m(W) + ' ' + m(H) + ';margin:0}' +
      '.page{width:' + m(W) + ';height:' + m(H) + ';padding:' + m(18 + O) + ' ' + m(20 + O) + ' ' + m(20 + O) + ';background:#fff;isolation:isolate}' +
      '.page::before{content:"";position:absolute;inset:' + m(S) + ';background:var(--pg);z-index:-1}' +
      '.page::after{content:"";position:absolute;inset:0;pointer-events:none;background-image:' + bg + ';background-position:' + pos + ';background-size:' + sz + ';background-repeat:no-repeat;z-index:5}' +
      '.cover,.divider,.back{padding:0}' +
      '.art{inset:auto;left:' + m(O) + ';top:' + m(O) + ';width:297mm;height:210mm;overflow:visible;clip-path:inset(-' + m(B) + ')}.art>svg{overflow:visible}' +
      '.blk{right:calc(84px + ' + m(O) + ');top:calc(70px + ' + m(O) + ');bottom:calc(62px + ' + m(O) + ')}' +
      '.dv,.bk{right:calc(84px + ' + m(O) + ');top:' + m(O) + ';bottom:' + m(O) + '}' +
      '.foot{bottom:' + m(9 + O) + ';right:' + m(20 + O) + ';left:' + m(20 + O) + '}' +
      '.off-l{margin:' + m(-18 - B) + ' 0 ' + m(-20 - B) + ' ' + m(-20 - B) + ';padding:' + m(22 + B) + ' 18mm ' + m(20 + B) + ' ' + m(20 + B) + '}' +
      '.give-l{margin:' + m(-18 - B) + ' 0 ' + m(-20 - B) + ' ' + m(-20 - B) + ';padding:' + m(12 + B) + ' 12mm ' + m(12 + B) + ' ' + m(22 + B) + '}';
  })();

  /* ===== التصنيفات ===== */
  function kindOf(nm) {
    nm = String(nm || '');
    if (nm.indexOf('استقطاع') >= 0) return 'استقطاعات دورية';
    if (/^(وقف|أوقاف)/.test(nm)) return 'أوقاف';
    if (nm.indexOf('فاعل') >= 0) return 'فاعلو خير';
    return 'مساهمات بالاسم';
  }
  const BANDS = [[0, 100, '100 فأقل'], [100.01, 1000, 'من 101 إلى 1,000'], [1000.01, 5000, 'من 1,001 إلى 5,000'], [5000.01, 20000, 'من 5,001 إلى 20,000'], [20000.01, Infinity, 'أكثر من 20,000']];
  const DB = [['أقل من 30 ألفاً', 0, 29999.99], ['من 30 إلى 49 ألفاً', 30000, 49999.99], ['من 50 إلى 69 ألفاً', 50000, 69999.99], ['70 ألفاً فأكثر', 70000, Infinity]];
  const paras = t => String(t || '').split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);

  /* ===== بناء المستند ===== */
  AR.html = function (R, opt) {
    opt = opt || {};
    const T = R.texts || {}, D = R.data || {}, Y = String(R.year), base = opt.base || 'lib/report/';
    const cov = Object.assign({ design: 'star', theme: 'dark' }, T.cover || {}, opt.cover || {});
    const ART = window.AR_ART || {}, art = ART[cov.design] || ART.star || {};
    const theme = cov.theme === 'light' ? 'light' : 'dark';
    const artSvg = art.svg || art[theme] || '';
    const bgs = {
      star: { dark: 'radial-gradient(ellipse 55% 75% at 26% 50%,rgba(194,147,66,.07),transparent 60%),linear-gradient(120deg,#0E3F3F 0%,#0A2E33 55%,#071F26 100%)', light: 'radial-gradient(ellipse 60% 75% at 26% 50%,#EEE5D3,#F7F2E8 70%)' },
      other: { dark: 'radial-gradient(ellipse 60% 75% at 22% 50%,#0F3B3C,#0A2B2C 70%)', light: 'radial-gradient(ellipse 60% 75% at 22% 50%,#EEE5D3,#F7F2E8 70%)' }
    };
    const BG = (bgs[cov.design] || bgs.other)[theme];
    const LOGO = base + (theme === 'dark' ? 'logo-sand.svg' : 'logo-ink.svg'), LOGO_INK = base + 'logo-ink.svg';
    const fund = String(R.fund || 'الصندوق'), ord = Number(R.ordinal) || 0;
    const ordF = ord ? 'السنة ' + ordinal(ord, true) : '', ordM = ord ? 'التقرير السنوي ' + ordinal(ord, false) : 'التقرير السنوي';
    const issued = T.issued || issuedSuggest(Y, R.to);
    const SNT = '<!--SN-->';
    const FOOT = '<div class="foot"><span>' + esc(fund) + ' — التقرير السنوي ' + Y + 'هـ</span><b class="pn"></b></div>';

    // الأرقام
    const inc = (D.income || []).map((x, i) => ({ i: i + 1, name: x.name, date: x.date, z: x.type === 'زكاة' ? Number(x.amount) : 0, s: x.type === 'صدقة' ? Number(x.amount) : 0 }));
    const Z = Number(D.zakat) || 0, S = Number(D.sadaqa) || 0, INC = Z + S, CARRY = Number(D.carry) || 0, OUT = Number(D.distTotal) || 0, OP = Number(D.operating) || 0;
    const AVAIL = CARRY + INC, REM = AVAIL - OUT - OP, dist = D.dist || [];
    const NZ = inc.filter(x => x.z).length, NS = inc.filter(x => x.s).length;
    const cities = {}, cityN = {}, kinds = {}, kindN = {}, types = {}, typeN = {};
    dist.forEach(x => { const c = x.residence || 'غير محدد', k = x.kind || 'مستفيد'; cities[c] = (cities[c] || 0) + Number(x.amount); cityN[c] = (cityN[c] || 0) + 1; types[k] = (types[k] || 0) + Number(x.amount); typeN[k] = (typeN[k] || 0) + 1; });
    inc.forEach(x => { const k = kindOf(x.name); kinds[k] = (kinds[k] || 0) + x.z + x.s; kindN[k] = (kindN[k] || 0) + 1; });
    const bandS = BANDS.map(b => [b[2], 0]), bandN = BANDS.map(() => 0);
    inc.forEach(x => { const v = x.z + x.s; BANDS.forEach((b, j) => { if (v >= b[0] && v <= b[1]) { bandS[j][1] += v; bandN[j]++; } }); });
    const mz = new Array(12).fill(0), ms = new Array(12).fill(0);
    inc.forEach(x => { const m = hMonth(x.date); if (m) { mz[m - 1] += x.z; ms[m - 1] += x.s; } });
    const mTot = mz.map((v, i) => v + ms[i]), topM = mTot.indexOf(Math.max(...mTot)), hasMonths = mTot.some(v => v > 0);
    const sortD = o => Object.keys(o).map(k => [k, o[k]]).sort((a, b) => b[1] - a[1]);
    const hist = (R.history || []).filter(h => h.income || h.dist).concat([{ year: Y, income: INC, dist: OUT }]);
    const prev = hist.length > 1 ? hist[hist.length - 2] : null;
    const growth = prev && prev.income ? Math.round((INC - prev.income) * 100 / prev.income) : null;
    const amts = dist.map(x => Number(x.amount)).sort((a, b) => a - b), AVG = dist.length ? Math.round(OUT / dist.length) : 0;
    const MED = amts.length ? (amts.length % 2 ? amts[(amts.length - 1) / 2] : Math.round((amts[amts.length / 2 - 1] + amts[amts.length / 2]) / 2)) : 0;

    // الصفحات
    const PB = {}; let CUR = 'misc';
    const P = { push: h => (PB[CUR] = PB[CUR] || []).push(h) }, SEC = k => { CUR = k; };
    const page = (body, cls, sec, foot) => P.push('<section class="page ' + (cls || '') + '"' + (sec ? ' data-sec="' + esc(sec) + '"' : '') + '>' + body + (foot === false ? '' : FOOT) + '</section>');
    const yearSvg = '<svg viewBox="0 0 360 150" preserveAspectRatio="xMaxYMax meet"><defs><linearGradient id="yg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="90" y2="150"><stop offset="0" stop-color="#F0D99A"/><stop offset=".4" stop-color="#C29342"/><stop offset=".52" stop-color="#E8C77E"/><stop offset=".64" stop-color="#C29342"/><stop offset="1" stop-color="#8E672B"/></linearGradient></defs>' +
      '<text x="360" y="134" text-anchor="end" direction="ltr" fill="url(#yg)" style="font-family:TD,AM,serif;font-weight:300;font-size:176px;letter-spacing:-3px">' + esc(Y) + '</text></svg>';
    const coverCls = 't-' + theme + ' d-' + cov.design;
    // كل نسخة من الرسمة (الغلاف والفواصل والخلفي) بمعرّفات خاصة بها: تكرار المعرّفات يجعل Safari يرسم النسخ اللاحقة بألوان مختلفة
    let artN = 0;
    const artCopy = () => { const k = '_a' + (artN++); return artSvg.replace(/id="([^"]+)"/g, 'id="$1' + k + '"').replace(/url\(#([^)]+)\)/g, 'url(#$1' + k + ')').replace(/href="#([^"]+)"/g, 'href="#$1' + k + '"'); };
    const ARTB = () => '<div class="art">' + artCopy() + '</div>';

    // 1 الغلاف
    SEC('cover');
    page(ARTB() + '<div class="blk"><div class="fund"><b>صندوق</b><div class="logo" style="background-image:url(' + LOGO + ')"></div></div>' +
      '<div class="mid">' + (ord ? '<div class="eb"><i></i>' + esc(yearsWords(ord)) + ' من العطاء</div>' : '') + '<div class="yrw">' + yearSvg + '<span class="h">هـ</span></div>' + (cov.design === 'star' ? '<div class="orn"><i></i><span class="dm"></span><i></i></div>' : '') + '<div class="tt">التقرير السنوي</div></div>' +
      '<div class="meta">' + (issued ? '<span><b>صدر في</b>' + esc(issued) + '</span>' : '<span><b>فترة التقرير</b>محرم — ذو الحجة ' + esc(Y) + 'هـ</span>') + (T.origin ? '<span><b>' + esc(T.origin.split('—')[0].trim()) + '</b>' + esc((T.origin.split('—')[1] || '').trim()) + '</span>' : '') + (T.regShort ? '<span><b>مؤسسة أهلية</b>' + esc(T.regShort) + '</span>' : '') + '</div></div>',
      'cover ' + coverCls, null, false);

    // 2 البيانات الرسمية
    SEC('official');
    page('<div class="off"><div class="off-r"><div class="eyebrow">' + esc(ordM) + '</div><div class="off-fund"><b>صندوق</b><div class="logo" style="background-image:url(' + LOGO_INK + ')"></div></div>' +
      '<p class="off-sub">' + esc(T.fundLong || fund) + (T.reg ? '<br>' + esc(T.reg) : '') + '</p>' +
      '<dl class="off-meta"><div><dt>فترة التقرير</dt><dd>من غرة محرم إلى نهاية ذي الحجة ' + esc(Y) + 'هـ</dd></div>' + (issued ? '<div><dt>تاريخ الإصدار</dt><dd>' + esc(issued) + '</dd></div>' : '') + (T.preparedBy ? '<div><dt>إعداد</dt><dd>' + esc(T.preparedBy) + '</dd></div>' : '') + '</dl></div>' +
      '<div class="off-l"><div class="eyebrow">مجلس الأمناء</div><ul class="board">' + (T.board || []).map(b => '<li>' + esc(b) + '</li>').join('') + '</ul></div></div>');

    // 3 الكلمة
    SEC('intro');
    const ip = paras(String(T.intro || '').replace(/\{ordinal\}/g, ord ? 'السنة ' + ordinal(ord, true, true) : 'هذه السنة'));
    if (ip.length) {
      const N = () => SNT;
      page('<div class="sec-head"><div class="num">' + N() + '</div><div><div class="eyebrow">افتتاحية</div><h2>كلمة القائمين على الصندوق</h2></div></div>' + (T.ayah ? '<div class="ayah">﴿ ' + esc(T.ayah) + ' ﴾</div>' : '') +
        '<div class="prose two">' + ip.map((p, i) => '<p' + (i === 0 ? ' class="lead"' : '') + '>' + esc(p) + '</p>').join('') + (T.sign ? '<p class="sign">' + esc(T.sign) + '</p>' : '') + '</div>', '', 'كلمة القائمين على الصندوق');
    }
    const sn = () => SNT;
    // 4 الفهرس
    SEC('toc');
    page('<div class="sec-head"><div class="num">—</div><div><div class="eyebrow">المحتويات</div><h2>فهرس التقرير</h2></div></div><ol class="toc" id="toc"></ol>');

    // 5 العام في أرقام
    SEC('kpi');
    const covPct = OUT ? pct(INC, OUT) : 0;
    const kp = [[n0(INC), 'إجمالي الإيرادات', growth == null ? 'زكاة وصدقات خلال ' + Y + 'هـ' : '<span class="' + (growth >= 0 ? 'up' : 'dn') + '">' + (growth >= 0 ? '▲ ' : '▼ ') + Math.abs(growth) + '%</span> عن ' + esc(prev.year) + 'هـ'],
      [n0(OUT), 'إجمالي التوزيع', 'على ' + dist.length + ' مستفيداً وأسرة'], [dist.length ? n0(Math.round(OUT / dist.length)) : '—', 'متوسط التوزيع للمستفيد', 'ريال لكل مستفيد وأسرة'],
      [String(inc.length), 'مساهمة واردة', NZ + ' زكاة · ' + NS + ' صدقة'], [String(Object.keys(cities).length), 'مدن', dist.length ? 'أكثرها ' + esc(sortD(cityN)[0][0]) + ' بـ ' + sortD(cityN)[0][1] + ' مستفيداً' : '—'],
      OP ? [String(pct(OUT, OUT + OP)) + '%', 'نسبة ما وصل للمستفيدين', 'من إجمالي ما صُرف خلال العام'] : [covPct + '%', 'تغطية الإيرادات للتوزيع', 'إيرادات العام مقابل ما وُزّع']];
    page('<div class="sec-head"><div class="num">' + sn() + '</div><div><div class="eyebrow">نظرة عامة</div><h2>المؤشرات المالية لعام ' + Y + ' هـ</h2></div></div><div class="kpis">' +
      kp.map(k => '<div class="kpi"><b>' + k[0] + '</b><span>' + k[1] + '</span><em>' + k[2] + '</em></div>').join('') + '</div>' +
      '<p class="note">جميع المبالغ بالريال السعودي. ' + (OUT ? 'إيرادات هذا العام غطّت ما وُزّع على المستفيدين بنسبة ' + covPct + '%.' : '') + ''+ '</p>', '', 'المؤشرات المالية');

    // 6 رحلة الريال
    SEC('summary');
    const DEF = CARRY < 0 || REM < 0, pAv = v => !DEF && AVAIL > 0 ? pct(v, AVAIL) + '% من المتاح' : ''; // مع العجز لا تُعرض النسب
    const fSrc = [['الاشتراكات الواردة بعد التوزيع|السنوي في رمضان الماضي', CARRY, '#5E8A86', pAv(CARRY)], ['الزكاة', Z, C.z, pAv(Z)], ['الصدقات', S, C.s, pAv(S)], ['عجز ينتقل للعام القادم', -REM, '#D08A6E', '']];
    const fOut = [['التوزيع على المستفيدين', OUT, C.hl, pAv(OUT)], ['المصاريف الإدارية', OP, '#8A6A5A', pAv(OP)], ['سداد عجز العام السابق', -CARRY, '#D08A6E', '']];
    const carryTxt = CARRY < 0 ? 'بعجز سابق قدره ' + n0(-CARRY) + ' ريال' : 'بمبلغ ' + n0(CARRY) + ' ريال من الاشتراكات الواردة بعد التوزيع السنوي في رمضان الماضي';
    const wfDek = 'بدأ العام ' + carryTxt + '، ' + (INC ? 'وأُضيفت إليه زكوات وصدقات العام (' + n0(INC) + ' ريال)' : 'ولم تُسجَّل زكوات أو صدقات خلال العام') + '، ' +
      (AVAIL > 0 && OUT <= AVAIL ? 'ثم وُزّع ' + pct(OUT, AVAIL) + '% من المتاح على المستفيدين.' : 'ووُزّع على المستفيدين ' + n0(OUT) + ' ريال' + (OUT > AVAIL ? '، أي أكثر من المتاح بمقدار ' + n0(OUT - AVAIL) + ' ريال.' : '.')) +
      (REM < 0 ? ' وينتقل إلى العام القادم عجز قدره ' + n0(-REM) + ' ريال.' : '');
    page('<div class="sec-head"><div class="num">' + sn() + '</div><div><div class="eyebrow">من أين جاء المال وأين ذهب</div><h2>الحركة المالية لعام ' + Y + ' هـ</h2></div></div>' +
      sourcesUses(fSrc, fOut, DEF ? 'إجمالي حركة العام' : 'المتاح للتوزيع خلال العام') +
      '<div class="su-ins">' + (DEF ? '<p>' + wfDek + '</p>' : '<p>وُزّع <b>' + n0(OUT) + '</b> ريال على ' + dist.length + ' مستفيداً وأسرة' + (OP ? '، وصُرف <b>' + n0(OP) + '</b> ريال مصاريف إدارية' : '') + '.</p>' +
        (INC ? '<p>إيرادات العام <b>' + n0(INC) + '</b> ريال، منها زكاة <b>' + pct(Z, INC) + '%</b> وصدقات <b>' + pct(S, INC) + '%</b>' + (OUT ? '، وغطّت ما وُزّع بنسبة <b>' + pct(INC, OUT) + '%</b>.' : '.') + '</p>' : '')) + '</div>', '', 'الحركة المالية');

    // فاصل الإيرادات
    SEC('incDiv');
    const DIV = (num, k, big, p, sec) => page(ARTB() + '<div class="dv"><div class="dv-num">' + num + '</div><div class="dv-k">' + k + '</div><div class="dv-big"><span class="n">' + n0(big) + '</span><small>ريال</small></div><p>' + p + '</p></div>', 'divider ' + coverCls, sec);
    DIV(sn(), 'الإيرادات', INC, 'من ' + inc.length + ' مساهمة بين زكاة وصدقة واستقطاع دوري ووقف', 'الإيرادات');

    // تحليل الإيرادات
    SEC('incAn');
    const ki = sortD(kinds), bigI = bandS[4][1], bigN = bandN[4];
    page('<div class="sec-head sm"><div><div class="eyebrow">الإيرادات</div><h2>من أين جاءت الإيرادات؟</h2></div></div><div class="grid2">' +
      '<div class="panel"><h3>الزكاة والصدقة</h3><div class="split"><div class="seg" style="width:' + (INC ? Z / INC * 100 : 50).toFixed(2) + '%;background:' + C.z + '"></div><div class="gap"></div><div class="seg" style="flex:1;background:' + C.s + '"></div></div>' +
      '<div class="splitlab"><div><b>' + pct(Z, INC) + '%</b> زكاة <span>' + n0(Z) + ' ريال · ' + NZ + ' مساهمة</span></div><div><b>' + (INC ? 100 - pct(Z, INC) : 0) + '%</b> صدقة <span>' + n0(S) + ' ريال · ' + NS + ' مساهمة</span></div></div>' +
      '<h3 style="margin-top:12mm">حسب نوع المساهمة</h3><p class="cap">المبلغ بالريال، وتحت كل نوع عدد المساهمات</p>' + hbars(ki, { row: 54, sub: ki.map(k => kindN[k[0]] + ' مساهمة') }) + '</div>' +
      '<div class="panel"><h3>حجم المساهمات</h3><p class="cap">مجموع المبالغ في كل فئة، وتحتها عدد المساهمات</p>' + hbars(bandS, { row: 56, hl: bigI ? bandS[4][0] : null, sub: bandN.map(c => c + ' مساهمة') }) +
      ((INC && (bigN || bandN[0])) ? '<div class="insight">' + [bigN ? '<b>' + pct(bigI, INC) + '%</b> من إيرادات العام جاءت من ' + bigN + ' مساهمة كبيرة تزيد عن 20,000 ريال' : '', bandN[0] ? (bigN ? 'و' : '') + 'بلغت المساهمات الصغيرة (100 ريال فأقل) ' + bandN[0] + ' مساهمة' : ''].filter(Boolean).join('، ') + '، وكلها عطاء مبارك.</div>' : '') + '</div></div>');

    // متى وصل العطاء
    if (hasMonths) {
      const rm = mTot[8], rmP = pct(rm, INC);
      page('<div class="sec-head sm"><div><div class="eyebrow">الإيرادات</div><h2>متى وصل العطاء؟</h2></div></div>' +
        '<div class="legend"><span><i style="background:' + C.z + '"></i>زكاة</span><span><i style="background:' + C.s + '"></i>صدقة</span><span><i style="background:' + C.hl + '"></i>أعلى شهر</span></div>' + months(mz, ms, topM) +
        '<div class="insight">' + (rm ? 'وصل <b>' + rmP + '%</b> من إيرادات العام خلال شهر رمضان. ' : '') + 'أعلى شهر في الإيرادات: <b style="font-size:11pt">' + HM[topM] + '</b> بمبلغ ' + n0(mTot[topM]) + ' ريال.</div>');
    }

    // جدول الإيرادات (يُقسَّم على الصفحات بعد التحميل)
    SEC('incTab');
    // تنسيق أسماء المساهمين: الكنية بين القوسين وعبارة الترحّم لا تنكسر بين سطرين، ونوع الاستقطاع وسم صغير منفصل
    const nameFmt = raw => { let n = String(raw || '').trim(), tag = '';
      const k = n.lastIndexOf(' - '); if (k > 0) { tag = n.slice(k + 3).trim(); n = n.slice(0, k).trim(); }
      let h = esc(n).replace(/\([^)]*\)/g, m => '<span class="nk">' + m + '</span>').replace(/(رحمه|رحمها|رحمهما)(\s+الله)?/g, m => '<span class="nk">' + m + '</span>');
      return h + (tag ? ' <span class="tg">' + esc(tag) + '</span>' : ''); };
    const incRows = inc.map(r => '<tr><td class="i">' + r.i + '</td><td class="nm">' + nameFmt(r.name) + '</td><td class="m">' + (r.z ? n0(r.z) : '') + '</td><td class="m">' + (r.s ? n0(r.s) : '') + '</td></tr>').join('') +
      '<tr class="tot"><td></td><td>المجموع</td><td class="m">' + n0(Z) + '</td><td class="m">' + n0(S) + '</td></tr><tr class="tot3"><td colspan="4"><div class="tb"><span class="tt">إجمالي إيرادات ' + Y + 'هـ</span><b dir="ltr">' + n0(INC) + '</b><small>ريال</small></div></td></tr>';
    P.push('<div class="flow" data-src="t-inc" data-cols="2" data-title="بيان الإيرادات الواردة" data-sec="بيان الإيرادات" data-head="<th>م</th><th>البيان</th><th class=m>زكاة</th><th class=m>صدقة</th>"></div>');

    // فاصل التوزيع
    SEC('distDiv');
    DIV(sn(), 'التوزيع', OUT, 'على ' + dist.length + ' مستفيداً وأسرة في ' + Object.keys(cities).length + ' مدن، بعد دراسة اجتماعية لكل حالة', 'التوزيع على المستفيدين');
    SEC('distAn');
    const ci = sortD(cities), ti = sortD(types), db = DB.map(b => [b[0], amts.filter(a => a >= b[1] && a <= b[2]).length]);
    page('<div class="sec-head sm"><div><div class="eyebrow">التوزيع</div><h2>أين ذهب العطاء؟</h2></div></div><div class="grid2">' +
      '<div class="panel"><h3>حسب المدينة</h3><p class="cap">مجموع ما وُزّع بالريال، وتحت كل مدينة عدد المستفيدين</p>' + hbars(ci.slice(0, 12), { row: ci.length > 10 ? 38 : 44, lw: 125, hl: ci.length ? ci[0][0] : null, sub: ci.slice(0, 12).map(c => cityN[c[0]] + ' مستفيد') }) + '</div>' +
      '<div class="panel"><h3>حسب فئة المستفيد</h3>' + hbars(ti.slice(0, 6), { w: 480, row: 36, sub: ti.slice(0, 6).map(t => typeN[t[0]] + ' حالة') }) +
      '<h3 style="margin-top:5mm">مقدار الاستحقاق</h3><p class="cap">عدد المستفيدين في كل شريحة</p>' + hbars(db, { w: 480, row: 28, color: '#2F5F5C', fmt: String }) +
      (dist.length ? '<div class="insight">متوسط الاستحقاق <b>' + n0(AVG) + '</b> ريال، والوسيط ' + n0(MED) + ' ريال.</div>' : '') + '</div></div>');
    SEC('distTab');
    const distRows = dist.map(x => '<tr><td class="i">' + esc(x.serial) + '</td><td>' + esc(benLabel(x.kind, x.serial)) + '</td><td class="m">' + n0(x.amount) + '</td><td class="tf">' + esc(tafqeet(x.amount)) + '</td><td>' + esc(x.residence || '') + '</td></tr>').join('') +
      '<tr class="tot3"><td colspan="5"><div class="tb"><span class="tt">مجموع ما وُزّع على المستفيدين لعام ' + Y + 'هـ</span><span class="tw">' + esc(tafqeet(OUT)) + ' ريال</span><b dir="ltr">' + n0(OUT) + '</b><small>ريال</small></div></td></tr>';
    P.push('<div class="flow" data-src="t-dist" data-cols="1" data-cls="dist" data-title="بيان التوزيع على المستفيدين" data-sec="بيان التوزيع" data-head="<th>م</th><th>المستفيد</th><th class=m>المستحق رقماً</th><th>المستحق كتابةً</th><th>الإقامة</th>"></div>');

    // المصاريف الإدارية
    SEC('ops');
    if (OP) {
      const k100 = pct(OUT, OUT + OP), oc = (D.opCats || []).slice().sort((a, b) => b.amount - a.amount);
      page('<div class="sec-head"><div class="num">' + sn() + '</div><div><div class="eyebrow">الشفافية</div><h2>المصاريف الإدارية</h2></div></div><div class="grid3">' +
        '<div class="big100"><div class="dg">' + dotgrid(k100) + '</div><div><b>' + k100 + '</b><p>من كل 100 ريال صرفها الصندوق هذا العام، وصل ' + k100 + ' ريالاً للمستفيدين مباشرة، والباقي مصاريف إدارية لازمة لسلامة العمل.</p></div></div>' +
        '<div><h3>بنود المصاريف الإدارية</h3><table class="opt"><thead><tr><th>البند</th><th class="m">المبلغ (ريال)</th></tr></thead><tbody>' + oc.map(x => '<tr><td>' + esc(x.cat) + '</td><td class="m">' + n0(x.amount) + '</td></tr>').join('') +
        '<tr class="tot2"><td>المجموع</td><td class="m">' + n0(OP) + '</td></tr></tbody></table></div></div>', '', 'المصاريف الإدارية');
    }

    // مقارنة السنوات
    SEC('compare');
    if (hist.length >= 2) {
      page('<div class="sec-head"><div class="num">' + sn() + '</div><div><div class="eyebrow">عبر السنوات</div><h2>مقارنة بالسنوات السابقة</h2></div></div>' +
        '<div class="legend"><span><i style="background:' + C.z + '"></i>الإيرادات</span><span><i style="background:' + C.s + '"></i>التوزيع</span></div>' + compare(hist) +
        (growth != null ? '<div class="insight">' + (growth >= 0 ? 'ارتفعت' : 'انخفضت') + ' إيرادات العام بنسبة <b>' + Math.abs(growth) + '%</b> مقارنة بعام ' + esc(prev.year) + 'هـ.</div>' : ''), '', 'مقارنة بالسنوات السابقة');
    }

    // الأخبار
    SEC('news');
    // استخراج البيانات الرسمية (تواريخ هجرية/ميلادية، أرقام التسجيل، الجهة) من نص الخبر لعرضها في بطاقة جانبية
    const newsFacts = text => String(text || '').split(/\n+/).map(par => {
      const d = par.match(/(\d{1,2}\s+[\u0600-\u06FF]+\s+\d{4})\s*هـ\s*(?:الموافق\s*)?(\d{1,2}\s+[\u0600-\u06FF]+\s+\d{4})\s*م/); if (!d) return null;
      const lb = par.match(/(شهادة|وثيقة|قرار|عقد|ترخيص|محضر|اجتماع)\s+([\u0600-\u06FF]+(?:\s+[\u0600-\u06FF]+){0,3}?)\s+(?:في|من|عن|برقم|بتاريخ|وتاريخ)(?=\s)/), no = par.match(/برقم\s*[:：]?\s*(\d{5,})/), who = par.match(/في\s+((?:الهيئة|وزارة|المركز|مركز|كتابة)[\u0600-\u06FF\s]*?)\s+(?:برقم|بتاريخ|وتاريخ)/);
      return { t: lb ? lb[1] + ' ' + lb[2] : 'تاريخ', h: d[1] + ' هـ', g: d[2] + ' م', no: no ? no[1] : '', who: who ? who[1].trim() : '' }; }).filter(Boolean);
    (T.news || []).forEach(nw => {
      const pp = paras(nw.text), fx = newsFacts(nw.text), long = String(nw.text || '').length > 1400;
      const card = fx.length && !long ? '<aside class="nf"><div class="nf-h">البيانات الرسمية</div>' + fx.map(f => '<div class="nf-i"><b>' + esc(f.t) + '</b><div class="nf-d">' + esc(f.h) + '</div><div class="nf-g">' + esc(f.g) + '</div>' + (f.who ? '<div class="nf-w">' + esc(f.who) + '</div>' : '') + (f.no ? '<div class="nf-n">رقم التسجيل <span dir="ltr">' + esc(f.no) + '</span></div>' : '') + '</div>').join('') + '</aside>' : '';
      page('<div class="sec-head"><div class="num">' + sn() + '</div><div><div class="eyebrow">أخبار العام</div><h2>' + esc(nw.title) + '</h2></div></div>' +
        (card ? '<div class="news-g">' : '') + '<div class="prose' + (long ? ' two' : ' one') + (card ? ' narrow' : '') + '">' +
        pp.map((p, i) => '<p' + (i === 0 ? ' class="lead"' : '') + '>' + esc(p) + '</p>').join('') + '</div>' + card + (card ? '</div>' : ''), '', nw.title);
    });
    // الملاحظات
    SEC('notes');
    if ((T.notes || []).length) page('<div class="sec-head"><div class="num">' + sn() + '</div><div><div class="eyebrow">إيضاحات</div><h2>ملاحظات على التقرير</h2></div></div><div class="notes">' +
      T.notes.map((x, i) => '<div><i>' + (i + 1) + '</i><h4>' + esc(x.title) + '</h4><p>' + esc(x.text) + '</p></div>').join('') + '</div>', '', 'ملاحظات على التقرير');

    // ساهم معنا
    SEC('give');
    const B = R.bank || {}, ib = String(B.iban || '').replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim();
    page('<div class="give"><div><div class="eyebrow">ساهم معنا</div><h2 class="big">صدقة، وبرّ، وصلة رحم</h2>' + (T.giveText ? '<p class="dek">' + esc(T.giveText) + '</p>' : '') +
      '<div class="bank">' + (B.bank ? '<div><span>المصرف</span><b>' + esc(B.bank) + '</b></div>' : '') + (B.account ? '<div><span>رقم الحساب</span><b class="ltr">' + esc(B.account) + '</b></div>' : '') +
      (ib ? '<div><span>الآيبان</span><b class="ltr">' + esc(ib) + '</b></div>' : '') + (B.name ? '<div><span>باسم</span><b>' + esc(B.name) + '</b></div>' : '') + '</div></div>' +
      '<div class="give-l"><div class="steps"><h3>بعد التحويل، أبلغونا بـ:</h3><ol><li>مقدار المبلغ المحوّل وتاريخه</li><li>الاسم الذي يُسجل به الاشتراك، ومكان الإقامة</li><li>نوع المبلغ: زكاة أم صدقة</li></ol></div>' +
      '<div class="qr">' + qr(T.formUrl) + '<div>' + (T.formUrl ? '<b>امسح الرمز</b><span>لتعبئة نموذج الإبلاغ عن التحويل</span>' : '<b>للتواصل</b>') + (T.phones ? '<span class="ltr">' + esc(T.phones) + '</span>' : '') + (T.email ? '<span class="ltr">' + esc(T.email) + '</span>' : '') + '</div></div></div></div>', '', 'ساهم معنا');

    // الغلاف الخلفي
    SEC('back');
    page(ARTB() + '<div class="bk"><div class="fund"><b>صندوق</b></div><div class="logo" style="background-image:url(' + LOGO + ')"></div><p>' + esc(T.fundLong || fund) + '</p><div class="rule"></div>' +
      (T.sponsor ? '<em>' + esc(T.sponsor) + '</em>' : '') + (T.phones ? '<div class="ct">' + esc(T.phones) + '</div>' : '') + '</div>', 'back ' + coverCls, null, false);

    const pagin = `(function(){if(window.__arS)return;window.__arS=1;var done=function(){var FOOT=${JSON.stringify(FOOT)};
document.querySelectorAll('.flow').forEach(function(fl){var rows=[].slice.call(document.getElementById(fl.dataset.src).content.querySelectorAll('tr'));var cols=+fl.dataset.cols,cls=fl.dataset.cls||'';
function build(k){var out=[],first=true,idx=0;
while(idx<rows.length){var pg=document.createElement('section');pg.className='page';pg.style.setProperty('--k',k);if(first)pg.dataset.sec=fl.dataset.sec;
pg.innerHTML='<div class="tp-head"><div><div class="eyebrow">'+(first?'الجداول':'تابع')+'</div><h2>'+fl.dataset.title+'</h2></div><div class="cnt"></div></div><div class="tcols '+(cols==1?'one':'')+'"></div>'+FOOT;
fl.parentNode.insertBefore(pg,fl);out.push(pg);var wrap=pg.querySelector('.tcols'),start=idx;
for(var c=0;c<cols&&idx<rows.length;c++){var col=document.createElement('div');col.className='tcol';col.innerHTML='<table class="'+cls+'"><thead><tr>'+fl.dataset.head+'</tr></thead><tbody></tbody></table>';wrap.appendChild(col);var tb=col.querySelector('tbody');
while(idx<rows.length){var r=rows[idx].cloneNode(true);tb.appendChild(r);if(col.querySelector('table').offsetHeight>col.clientHeight){tb.removeChild(r);if(/tot/.test(r.className)){var kk=0;while(kk<5&&tb.children.length>6){tb.removeChild(tb.lastChild);idx--;kk++;}}if(!tb.children.length){tb.appendChild(r);idx++;}break;}idx++;}}
first=false;if(idx===start)idx++;}
return out;}
function clear(l){l.forEach(function(x){x.remove();});}
var ks=[1,.98,.96,.94,.92,.9,.88,.86],cnt=ks.map(function(k){var l=build(k);var n=l.length;clear(l);return n;}),mn=Math.min.apply(null,cnt),best=ks[cnt.indexOf(mn)];
build(best);fl.remove();});
var pages=[].slice.call(document.querySelectorAll('.page'));pages.forEach(function(p,i){var b=p.querySelector('.pn');if(b)b.textContent=i+1;});
var toc=document.getElementById('toc'),k=0;pages.forEach(function(p,i){if(p.dataset.sec){k++;toc.insertAdjacentHTML('beforeend','<li><i>'+String(k).padStart(2,'0')+'</i><span>'+p.dataset.sec+'</span><b>'+(i+1)+'</b></li>');}});
window.READY=pages.length;document.title=document.title;var s=document.getElementById('st');if(s)s.textContent=pages.length+' صفحة — جاهز';};
var yr=function(){return Promise.all([].map.call(document.querySelectorAll('.yrw svg'),function(sv){var t=sv.querySelector('text');if(!t)return;var fam='300 704px TD';
return (document.fonts?document.fonts.load(fam,t.textContent):Promise.resolve()).then(function(){var c=document.createElement('canvas');c.width=1440;c.height=600;var x=c.getContext('2d');x.direction='ltr';x.font=fam+',AM,serif';x.textAlign='right';x.textBaseline='alphabetic';
if(x.letterSpacing!==undefined)x.letterSpacing='-12px';var g=x.createLinearGradient(0,0,360,600);[[0,'#F0D99A'],[.4,'#C29342'],[.52,'#E8C77E'],[.64,'#C29342'],[1,'#8E672B']].forEach(function(s){g.addColorStop(s[0],s[1]);});x.fillStyle=g;x.fillText(t.textContent,1440,536);
var im=new Image();im.src=c.toDataURL('image/png');im.alt=t.textContent;im.style.height='150px';im.style.width='360px';im.style.display='block';sv.parentNode.replaceChild(im,sv);}).catch(function(){});}));};
var T=function(p,ms){return Promise.race([p,new Promise(function(r){setTimeout(r,ms);})]);};var safe=function(){try{done();}catch(e){window.ARERR=String(e&&e.message||e);window.READY=-1;}};T(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve(),4000).then(function(){return T(yr(),5000);}).then(function(){setTimeout(safe,60);},function(){setTimeout(safe,60);});})();`;
    // ترتيب الصفحات: الكلمة والملاحظات والأخبار، ثم «العام في أرقام» مدخلاً للأرقام، ثم كل قسم (تحليل ثم جدول)، ثم الملخص التفصيلي في الخاتمة
    const ORDER = ['cover', 'official', 'toc', 'intro', 'notes', 'news', 'kpi', 'incDiv', 'incAn', 'incTab', 'distDiv', 'distAn', 'distTab', 'ops', 'summary', 'compare', 'give', 'back'];
    let k = 0; const ordered = ORDER.concat(Object.keys(PB).filter(x => ORDER.indexOf(x) < 0)).map(x => (PB[x] || []).join('')).join('').replace(/<!--SN-->/g, () => String(++k).padStart(2, '0'));
    AR.runner = pagin;
    const bar = opt.toolbar === false ? '' : '<div class="bar"><span id="st">جارٍ تجهيز الصفحات…</span><button onclick="window.print()">طباعة / حفظ PDF</button><button class="alt" onclick="window.close()">إغلاق</button><span style="font-size:12px">' +
      (opt.bleed ? 'نسخة المطبعة: المقاس النهائي بعد القص 297×210 مم، مع هامش قص 3 مم وعلامات القص. عند الحفظ: الهوامش «بلا» ولا تختر «ملاءمة الصفحة».' : 'للحفظ: اختر «حفظ بصيغة PDF» والمقاس أفقي، والهوامش «بلا».') + '</span></div>';
    return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="format-detection" content="telephone=no,date=no,address=no,email=no"><title>التقرير السنوي ' + esc(Y) + 'هـ — ' + esc(fund) + '</title><style>' + fontCss(base, opt.fonts) + CSS +
      '.cover,.divider,.back{--pg:' + BG + '}' + (opt.bleed ? BLEED : '') + '</style></head><body>' + bar + ordered +
      '<template id="t-inc"><tbody>' + incRows + '</tbody></template><template id="t-dist"><tbody>' + distRows + '</tbody></template><script>' + pagin + '<\/script></body></html>';
  };
})();
