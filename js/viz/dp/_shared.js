/* ============================================================
   动态规划 · 章节公共助手
   挂在 DSV.h.dp，供本章 8 个主题解构使用
   ------------------------------------------------------------
   本文件由 topics.js 清单保证先于本章主题加载；请勿直接修改共享助手的行为。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;

  function push(steps, code, desc, snap) { steps.push({ code: code, desc: desc, snap: snap }); }

  function dpGrid(kr, g) {
    var R = g.R, C = g.C;
    var ox = g.ox || 50, oy = g.oy || 96;
    var cw = g.cw || Math.min(48, Math.floor((960 - ox) / Math.max(1, C)));
    var ch = g.ch || Math.min(40, Math.floor((600 - oy) / Math.max(1, R)));
    kr.html('__t', S.text(500, 30, g.title || '', 'vt'));
    if (g.sub) { kr.html('__s', S.text(500, 56, g.sub, 'vs')); }
    // 表头（上：列；左：行）
    var i;
    if (g.headC) {
      for (i = 0; i < R; i++) {
        var hc = (g.markC === i) ? 'ptr' : 'vs';
        if (g.rowLabelL != null) { kr.html('hl' + i, S.textL(g.rowLabelL, oy + i * ch + ch / 2, g.headC[i], hc)); }
        else { kr.html('hl' + i, S.text(ox - 16, oy + i * ch + ch / 2, g.headC[i], hc)); }
      }
    }
    if (g.headR) {
      for (i = 0; i < C; i++) {
        var hr = (g.markR === i) ? 'ptr' : 'vs';
        kr.html('ht' + i, S.text(ox + i * cw + cw / 2, oy - 14, g.headR[i], hr));
      }
    }
    for (var r = 0; r < R; r++) {
      for (var c = 0; c < C; c++) {
        var cell = (g.get && g.get(r, c)) || { v: '', cls: '' };
        var x = ox + c * cw, y = oy + r * ch;
        kr.g('g_' + r + '_' + c, 'translate(' + x + ',' + y + ')', 'k',
          '<rect class="cell ' + (cell.cls || '') + '" x="3" y="3" width="' + (cw - 6) + '" height="' + (ch - 6) + '" rx="4"/>' +
          (cell.v !== '' && cell.v != null ? S.text(cw / 2, ch / 2, cell.v, 'cell-txt') : ''));
      }
    }
    if (g.note) { kr.html('__n', S.text(500, oy + R * ch + 26, g.note, 'vs')); }
  }

  /* ---------------- 导出给本章主题 ---------------- */
  DSV.h.dp = {
    push: push,
    dpGrid: dpGrid
  };
})();
