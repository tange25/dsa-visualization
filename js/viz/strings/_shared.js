/* ============================================================
   字符串算法 · 章节公共助手
   挂在 DSV.h.strings，供本章 9 个主题解构使用
   ------------------------------------------------------------
   本文件由 topics.js 清单保证先于本章主题加载；请勿直接修改共享助手的行为。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;

  function push(steps, code, desc, snap) { steps.push({ code: code, desc: desc, snap: snap }); }

  function rep(n, v) { var a = []; for (var i = 0; i < n; i++) { a.push(v == null ? '' : v); } return a; }

  function drawChars(kr, key, chars, y, opt) {
    opt = opt || {};
    var n = chars.length;
    var cw = opt.cw || Math.min(46, Math.floor((1000 - 80) / Math.max(1, n)));
    var x0 = opt.x0 == null ? (1000 - n * cw) / 2 : opt.x0;
    if (opt.label) { kr.html(key + '_lab', S.text(500, opt.labelY == null ? (y - 36) : opt.labelY, opt.label, 'vs')); }
    for (var i = 0; i < n; i++) {
      var cx = x0 + i * cw + cw / 2;
      kr.g(key + '_' + i, 'translate(' + cx + ',' + y + ')', 'k',
        '<rect class="cell ' + ((opt.cls && opt.cls[i]) || '') + '" x="' + (-cw / 2 + 3) + '" y="-22" width="' + (cw - 6) + '" height="44" rx="4"/>' +
        S.text(0, 0, chars[i], 'cell-txt') + S.text(0, 34, i, 'idx-txt'));
    }
    return { x0: x0, cw: cw };
  }

  function drawRow(kr, key, label, items, y, opt) {
    opt = opt || {};
    var cw = opt.cw || 54, gap = opt.gap || 6, n = items.length;
    var total = n * cw + (n - 1) * gap, x0 = (1000 - total) / 2;
    if (label) { kr.html(key + '_lab', S.text(500, y - 30, label, 'vs')); }
    for (var i = 0; i < n; i++) {
      var it = items[i] || {}, cx = x0 + i * (cw + gap) + cw / 2;
      kr.g(key + '_' + i, 'translate(' + cx + ',' + y + ')', 'k',
        '<rect class="cell ' + (it.cls || '') + '" x="' + (-cw / 2) + '" y="-18" width="' + cw + '" height="36" rx="4"/>' +
        S.text(0, -5, it.top == null ? '' : it.top, 'cell-txt') +
        S.text(0, 12, it.sub == null ? '' : it.sub, 'idx-txt'));
    }
    return { x0: x0, cw: cw, gap: gap };
  }

  function ptr(kr, key, x, y, txt, red) {
    kr.g(key, 'translate(' + x + ',' + y + ')', 'k', S.text(0, 0, txt, 'ptr' + (red ? ' ptr-t' : '')));
  }

  function frame(kr, key, x, y, w, h) {
    kr.html(key, '<rect class="frame dash" x="' + x + '" y="' + y + '" width="' + Math.max(0, w) + '" height="' + Math.max(0, h) + '" rx="6"/>');
  }

  function cut(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) + '…' : s; }

  function depthOf(root, kidsOf) {
    var d = 0;
    (function w(n, k) {
      if (k > d) { d = k; }
      var ks = kidsOf(n);
      for (var i = 0; i < ks.length; i++) { w(ks[i], k + 1); }
    })(root, 0);
    return d;
  }

  function layoutNary(root, kidsOf, opt) {
    opt = opt || {};
    var W = opt.W || 1000, top = opt.top || 96, dy = opt.dy || 66, sp = opt.sp || 112;
    var slot = {}, dep = {}, cursor = 0;
    (function walk(n, d) {
      dep[n.id] = d;
      var ks = kidsOf(n);
      if (!ks.length) { slot[n.id] = cursor; cursor++; return; }
      for (var i = 0; i < ks.length; i++) { walk(ks[i], d + 1); }
      slot[n.id] = (slot[ks[0].id] + slot[ks[ks.length - 1].id]) / 2;
    })(root, 0);
    var span = Math.max(1, cursor - 1);
    var step = Math.min(sp, (W - 100) / span);
    var pos = {};
    for (var id in slot) {
      if (!Object.prototype.hasOwnProperty.call(slot, id)) { continue; }
      pos[id] = { x: W / 2 + (slot[id] - span / 2) * step, y: top + dep[id] * dy };
    }
    return pos;
  }

  function edgeBox(txt, cls) {
    var w = Math.max(24, 14 + 11 * String(txt).length);
    return '<rect class="cell ' + (cls || '') + '" x="' + (-w / 2) + '" y="-12" width="' + w + '" height="24" rx="4"/>' +
      S.text(0, 0, txt, 'cell-txt');
  }

  function mkTNode(id, ch) { return { id: id, ch: ch, end: false, word: '', kids: {} }; }

  /* ---------------- 导出给本章主题 ---------------- */
  DSV.h.strings = {
    push: push,
    rep: rep,
    drawChars: drawChars,
    drawRow: drawRow,
    ptr: ptr,
    frame: frame,
    cut: cut,
    depthOf: depthOf,
    layoutNary: layoutNary,
    edgeBox: edgeBox,
    mkTNode: mkTNode
  };
})();
