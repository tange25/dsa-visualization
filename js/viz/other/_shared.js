/* ============================================================
   其他 · 章节公共助手
   挂在 DSV.h.other，供本章 6 个主题解构使用
   ------------------------------------------------------------
   本文件由 topics.js 清单保证先于本章主题加载；请勿直接修改共享助手的行为。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;

  function push(steps, code, desc, snap) { steps.push({ code: code, desc: desc, snap: snap }); }

  function drawRow(kr, key, label, items, y, opt) {
    opt = opt || {};
    var cw = opt.cw || 48, gap = opt.gap || 5, n = items.length;
    var total = n * cw + (n - 1) * gap;
    var x0 = (1000 - total) / 2, inner = '', i;
    if (label) { inner += S.text(500, y - 26, label, 'vs'); }
    for (i = 0; i < n; i++) {
      var it = items[i] || {}, x = x0 + i * (cw + gap);
      inner += '<rect class="cell ' + (it.cls || '') + '" x="' + x + '" y="' + (y - 15) +
        '" width="' + cw + '" height="30" rx="4"/>' +
        S.text(x + cw / 2, y, it.v, 'cell-txt') +
        S.text(x + cw / 2, y + 25, it.m, 'idx-txt');
    }
    kr.html(key, inner);
  }

  /* ---------------- 导出给本章主题 ---------------- */
  DSV.h.other = {
    push: push,
    drawRow: drawRow
  };
})();
