/* ============================================================
   几何算法 · 章节公共助手
   挂在 DSV.h.geo，供本章 7 个主题解构使用
   ------------------------------------------------------------
   本文件由 topics.js 清单保证先于本章主题加载；请勿直接修改共享助手的行为。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;

  function push(steps, code, desc, snap) { steps.push({ code: code, desc: desc, snap: snap }); }

  function f2(v) {
    if (typeof v !== 'number' || !isFinite(v)) { return '—'; }
    if (v === 0) { v = 0; }
    return v.toFixed(2);
  }

  function num(v, def) {
    var x = parseFloat(v);
    return isFinite(x) ? x : def;
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function mat(r, c) {
    var m = [], i, j, row;
    for (i = 0; i < r; i++) { row = []; for (j = 0; j < c; j++) { row.push(0); } m.push(row); }
    return m;
  }

  function matMul(A, B) {
    var n = A.length, k = B.length, m = B[0].length, C = mat(n, m), i, j, t, s;
    for (i = 0; i < n; i++) {
      for (j = 0; j < m; j++) {
        s = 0;
        for (t = 0; t < k; t++) { s += A[i][t] * B[t][j]; }
        C[i][j] = s;
      }
    }
    return C;
  }

  function matVec(M, v) {
    var n = M.length, m = M[0].length, o = [], i, j, s;
    for (i = 0; i < n; i++) {
      s = 0;
      for (j = 0; j < m; j++) { s += M[i][j] * v[j]; }
      o.push(s);
    }
    return o;
  }

  function matT(A) {
    var n = A.length, m = A[0].length, C = mat(m, n), i, j;
    for (i = 0; i < n; i++) { for (j = 0; j < m; j++) { C[j][i] = A[i][j]; } }
    return C;
  }

  function det2(A) { return A[0][0] * A[1][1] - A[0][1] * A[1][0]; }

  function det3(A) {
    return A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1])
      - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0])
      + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
  }

  function inv3(A) {
    var d = det3(A);
    if (!isFinite(d) || Math.abs(d) < 1e-9) { return null; }
    var C = mat(3, 3), i, j, r, c, rs, row, minor;
    for (i = 0; i < 3; i++) {
      for (j = 0; j < 3; j++) {
        rs = [];
        for (r = 0; r < 3; r++) {
          if (r === i) { continue; }
          row = [];
          for (c = 0; c < 3; c++) { if (c === j) { continue; } row.push(A[r][c]); }
          rs.push(row);
        }
        minor = rs[0][0] * rs[1][1] - rs[0][1] * rs[1][0];
        C[j][i] = ((i + j) % 2 === 0 ? 1 : -1) * minor / d;   // 转置存放即伴随矩阵
      }
    }
    return C;
  }

  function inv2(A) {
    var d = det2(A);
    if (!isFinite(d) || Math.abs(d) < 1e-9) { return null; }
    return [[A[1][1] / d, -A[0][1] / d], [-A[1][0] / d, A[0][0] / d]];
  }

  function ms(M) {
    return '[' + M.map(function (r) { return '[' + r.map(f2).join(', ') + ']'; }).join(', ') + ']';
  }

  function terms(A, B, i, j) {
    var parts = [], sum = 0, k;
    for (k = 0; k < B.length; k++) {
      parts.push(f2(A[i][k]) + '×' + f2(B[k][j]));
      sum += A[i][k] * B[k][j];
    }
    return { expr: parts.join(' + '), val: sum };
  }

  function parsePts(s) {
    var f = DSV.nums(s, 24), p = [], i;
    for (i = 0; i + 1 < f.length; i += 2) { p.push([clamp(f[i], -10, 10), clamp(f[i + 1], -10, 10)]); }
    if (p.length < 3) { p = [[0, 0], [3, 0], [1.5, 2.5]]; }
    if (p.length > 8) { p = p.slice(0, 8); }
    return p;
  }

  function bracket(x, y, w, h) {
    return S.path('M' + (x - 9) + ' ' + y + ' L' + (x - 2) + ' ' + y + ' L' + (x - 2) + ' ' + (y + h) + ' L' + (x - 9) + ' ' + (y + h), 'edge') +
      S.path('M' + (x + w + 2) + ' ' + y + ' L' + (x + w + 9) + ' ' + y + ' L' + (x + w + 9) + ' ' + (y + h) + ' L' + (x + w + 2) + ' ' + (y + h), 'edge');
  }

  function drawMat(kr, key, m, x, y, opt) {
    opt = opt || {};
    var cw = opt.cw || 58, ch = opt.ch || 32;
    var M = m.M || [], rows = M.length, cols = rows ? M[0].length : 0;
    var w = cols * cw, h = rows * ch, s = '', i, j, on, cls;
    if (m.label) { s += S.text(x + w / 2, y - 20, m.label, 'vs'); }
    s += bracket(x, y, w, h);
    for (i = 0; i < rows; i++) {
      for (j = 0; j < cols; j++) {
        on = !!(m.hl && m.hl[0] === i && m.hl[1] === j);
        cls = on ? (m.hlCls || 'active') : (m.cls || '');
        s += '<rect class="cell ' + cls + '" x="' + (x + j * cw + 2) + '" y="' + (y + i * ch + 2) +
          '" width="' + (cw - 4) + '" height="' + (ch - 4) + '" rx="4"/>' +
          S.text(x + j * cw + cw / 2, y + i * ch + ch / 2, f2(M[i][j]), 'cell-txt');
      }
    }
    if (m.note) { s += S.text(x + w / 2, y + h + 20, m.note, 'tag'); }
    kr.html(key, s);
  }

  function drawVec(kr, key, label, V, x, y, opt) {
    opt = opt || {};
    var cw = opt.cw || 52, ch = opt.ch || 32, n = V.length, s = '', i;
    if (label) { s += S.text(x + cw / 2, y - 20, label, 'vs'); }
    s += bracket(x, y, cw, n * ch);
    for (i = 0; i < n; i++) {
      var on = opt.hl === i;
      s += '<rect class="cell ' + (on ? (opt.hlCls || 'active') : (opt.cls || '')) + '" x="' + (x + 2) +
        '" y="' + (y + i * ch + 2) + '" width="' + (cw - 4) + '" height="' + (ch - 4) + '" rx="4"/>' +
        S.text(x + cw / 2, y + i * ch + ch / 2, f2(V[i]), 'cell-txt');
    }
    kr.html(key, s);
  }

  function view2(o) {
    return {
      X: function (x) { return o.cx + x * o.sc; },
      Y: function (y) { return o.cy - y * o.sc; }
    };
  }

  function gridStr(V, o) {
    var s = '', x, y;
    for (x = o.xmin; x <= o.xmax; x++) { s += S.line(V.X(x), V.Y(o.ymin), V.X(x), V.Y(o.ymax), 'edge dim'); }
    for (y = o.ymin; y <= o.ymax; y++) { s += S.line(V.X(o.xmin), V.Y(y), V.X(o.xmax), V.Y(y), 'edge dim'); }
    s += S.line(V.X(o.xmin - 0.4), V.Y(0), V.X(o.xmax + 0.6), V.Y(0), 'edge', 'marker-end="url(#arrow)"');
    s += S.line(V.X(0), V.Y(o.ymin - 0.4), V.X(0), V.Y(o.ymax + 0.6), 'edge', 'marker-end="url(#arrow)"');
    s += S.text(V.X(o.xmax + 0.6), V.Y(0) - 14, 'x', 'vs');
    s += S.text(V.X(0) + 18, V.Y(o.ymax - 0.35) + 2, 'y', 'vs');
    for (x = o.xmin; x <= o.xmax; x++) { if (x !== 0) { s += S.text(V.X(x), V.Y(0) + 15, x, 'tag'); } }
    for (y = o.ymin; y <= o.ymax; y++) { if (y !== 0) { s += S.text(V.X(0) - 14, V.Y(y), y, 'tag'); } }
    return s;
  }

  function polyStr(V, pts, style) {
    if (!pts || pts.length < 2) { return ''; }
    var d = pts.map(function (p) { return V.X(p[0]) + ',' + V.Y(p[1]); }).join(' ');
    return S.poly(d, '', ' style="' + style + '"');
  }

  function panelStr(x, y, w, rows, title) {
    var h = 44 + rows.length * 26 + 12, s = '<rect class="frame dash" x="' + x + '" y="' + y +
      '" width="' + w + '" height="' + h + '" rx="6"/>' + S.text(x + w / 2, y + 18, title, 'vs'), k;
    for (k = 0; k < rows.length; k++) {
      var r = rows[k] || {}, yy = y + 44 + k * 26;
      if (r.cls) {
        s += '<rect class="cell ' + r.cls + '" x="' + (x + 8) + '" y="' + (yy - 11) + '" width="' + (w - 16) + '" height="22" rx="3"/>';
      }
      s += S.text(x + w / 2, yy, r.t, 'cell-txt');
    }
    return s;
  }

  var ISO = Math.PI / 6, ISO_C = Math.cos(ISO), ISO_S = Math.sin(ISO);

  function proj3(p, o) {
    var X = (p[0] - p[2]) * ISO_C;
    var Y = (p[0] + p[2]) * ISO_S - p[1] * 0.92;   // 竖直方向略压缩，视觉更像等轴测
    return [o.cx + o.sc * X, o.cy + o.sc * Y];
  }

  function axes3Str(o, style, lab) {
    var L = o.len || 2.4, dirs = [[[L, 0, 0], 'X'], [[0, L, 0], 'Y'], [[0, 0, L], 'Z']];
    var s = '', i, a, b, mid;
    for (i = 0; i < 3; i++) {
      a = proj3([0, 0, 0], o);
      b = proj3(dirs[i][0], o);
      mid = proj3([dirs[i][0][0] * -0.45, dirs[i][0][1] * -0.45, dirs[i][0][2] * -0.45], o);
      s += S.line(mid[0], mid[1], a[0], a[1], '', ' style="' + style + ';opacity:.35"');
      s += S.line(a[0], a[1], b[0], b[1], '', ' style="' + style + '" marker-end="url(#arrow)"');
      s += S.text(b[0] + (i === 0 ? 14 : (i === 2 ? -14 : 0)), b[1] + (i === 1 ? -14 : 8), (lab ? lab[i] : dirs[i][1]), 'vs');
    }
    return s;
  }

  var CUBE_V = [], CUBE_E = [];

  (function () {
    var i, j;
    for (i = 0; i < 8; i++) { CUBE_V.push([(i & 1) ? 1 : -1, (i & 2) ? 1 : -1, (i & 4) ? 1 : -1]); }
    for (i = 0; i < 8; i++) {
      for (j = i + 1; j < 8; j++) {
        var d = i ^ j;
        if (d === 1 || d === 2 || d === 4) { CUBE_E.push([i, j]); }
      }
    }
  })();

  function extraDefs() {
    return '<defs>' +
      '<marker id="arrowB" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
      '<path d="M 0 0 L 10 5 L 0 10 z" fill="#1565a8"/></marker>' +
      '<marker id="arrowG" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
      '<path d="M 0 0 L 10 5 L 0 10 z" fill="#e6ad10"/></marker>' +
      '<marker id="arrowP" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
      '<path d="M 0 0 L 10 5 L 0 10 z" fill="#8d4fa0"/></marker>' +
      '</defs>';
  }

  function parsePts2(s) {
    var f = DSV.nums(s, 30), p = [], i;
    for (i = 0; i + 1 < f.length; i += 2) { p.push([clamp(f[i], -8, 8), clamp(f[i + 1], -6, 6)]); }
    var seen = {}, out = [];
    p.forEach(function (q) { var k = q[0] + ',' + q[1]; if (!seen[k]) { seen[k] = 1; out.push(q); } });
    return out.slice(0, 12);
  }

  /* ---------------- 导出给本章主题 ---------------- */
  DSV.h.geo = {
    push: push,
    f2: f2,
    num: num,
    clamp: clamp,
    mat: mat,
    matMul: matMul,
    matVec: matVec,
    matT: matT,
    det2: det2,
    det3: det3,
    inv3: inv3,
    inv2: inv2,
    ms: ms,
    terms: terms,
    parsePts: parsePts,
    bracket: bracket,
    drawMat: drawMat,
    drawVec: drawVec,
    view2: view2,
    gridStr: gridStr,
    polyStr: polyStr,
    panelStr: panelStr,
    ISO: ISO,
    ISO_C: ISO_C,
    ISO_S: ISO_S,
    proj3: proj3,
    axes3Str: axes3Str,
    CUBE_V: CUBE_V,
    CUBE_E: CUBE_E,
    extraDefs: extraDefs,
    parsePts2: parsePts2
  };
})();
