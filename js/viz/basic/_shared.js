/* ============================================================
   基础结构 · 章节公共助手
   挂在 DSV.h.basic，供本章 9 个主题解构使用
   ------------------------------------------------------------
   本文件由 topics.js 清单保证先于本章主题加载；请勿直接修改共享助手的行为。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;

  function push(steps, code, desc, snap) { steps.push({ code: code, desc: desc, snap: snap }); }

  function zeros(n) { var a = []; for (var i = 0; i < n; i++) { a.push(''); } return a; }

  var C_EDGE = '#7f9c8a';   // 普通连线（与 .edge 同色）

  var C_HL = '#c9920a';     // 高亮连线（金色）

  function arrow(x1, y1, x2, y2, cls, color) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy);
    if (!len) { return ''; }
    var ux = dx / len, uy = dy / len;
    var h = len > 18 ? 9 : Math.max(3, len * 0.45), w = 4.5;
    var bx = x2 - ux * h, by = y2 - uy * h;
    var px = -uy * w, py = ux * w;
    var p1 = (bx + px).toFixed(1) + ',' + (by + py).toFixed(1);
    var p2 = (bx - px).toFixed(1) + ',' + (by - py).toFixed(1);
    var p3 = x2.toFixed(1) + ',' + y2.toFixed(1);
    return S.line(x1, y1, bx.toFixed(1), by.toFixed(1), 'edge ' + (cls || '')) +
      '<polygon points="' + p1 + ' ' + p2 + ' ' + p3 + '" fill="' + (color || C_EDGE) + '"/>';
  }

  function nodeBox(v, cls, id, bw) {
    return '<rect class="cell ' + (cls || '') + '" x="' + (-bw / 2) + '" y="-24" width="' + bw + '" height="48" rx="5"/>' +
      S.text(0, -6, v, 'cell-txt') +
      S.text(0, 12, 'N' + id, 'nd-label');
  }

  function drawPend(kr, pend, x, y, label) {
    if (!pend) { return; }
    kr.g('__pend', 'translate(' + x + ',' + y + ')', 'k',
      '<rect class="frame dash" x="-52" y="-32" width="104" height="64" rx="6"/>' +
      nodeBox(pend.v, 'active', pend.id, 86) +
      S.text(0, -44, label, 'vs'));
  }

  function drawList(kr, s, opt) {
    opt = opt || {};
    var nodes = s.nodes || [], n = nodes.length, i;
    var bw = 86, gap = 44, pitch = bw + gap, cy = opt.cy || 300;
    var total = n > 0 ? (n * bw + (n - 1) * gap) : 0;
    var x0 = (1000 - total) / 2;
    var cxs = [];
    for (i = 0; i < n; i++) { cxs.push(x0 + i * pitch + bw / 2); }
    var cm = (s.c || zeros(n));
    for (i = 0; i < n; i++) {
      var sx = cxs[i] + bw / 2 + 2, ex = cxs[i] + pitch - bw / 2 - 10;
      var hl = (opt.hlNext === i) ? 'hl' : '';
      kr.html('ea' + i, arrow(sx, cy, ex, cy, hl, hl ? C_HL : C_EDGE) + S.text((sx + ex) / 2, cy - 13, 'next', 'tag'));
    }
    if (n > 0) {
      var nx = cxs[n - 1] + bw / 2 + 34;
      kr.html('enull', arrow(cxs[n - 1] + bw / 2 + 2, cy, nx - 16, cy, '', C_EDGE) +
        '<rect class="cell dead" x="' + nx + '" y="' + (cy - 13) + '" width="42" height="26" rx="4"/>' +
        S.text(nx + 21, cy, 'null', 'tag'));
    }
    for (i = 0; i < n; i++) {
      kr.g('n' + nodes[i].id, 'translate(' + cxs[i] + ',' + cy + ')', 'k', nodeBox(nodes[i].v, cm[i], nodes[i].id, bw));
    }
    return { cxs: cxs, bw: bw, pitch: pitch, cy: cy, n: n };
  }

  var IN_SEQ = { key: 'init', label: '初始序列', def: '3,1,4,1,5', hint: '逗号或空格分隔' };

  var IN_CAP = { key: 'cap', label: '数组容量', def: '6', hint: '3-8' };

  function seq(v) { return DSV.toks(v.init); }

  function capOf(v, lo, hi) {
    var c = parseInt(v.cap, 10);
    if (!isFinite(c)) { c = 6; }
    return Math.max(lo, Math.min(hi, c));
  }

  function autoVal() { return String(DSV.ri(10, 99)); }

  var ACT_RUN = [{ key: 'run', label: '开始演示', primary: true }];

  /* ---------------- 导出给本章主题 ---------------- */
  DSV.h.basic = {
    push: push,
    zeros: zeros,
    C_EDGE: C_EDGE,
    C_HL: C_HL,
    arrow: arrow,
    nodeBox: nodeBox,
    drawPend: drawPend,
    drawList: drawList,
    IN_SEQ: IN_SEQ,
    IN_CAP: IN_CAP,
    seq: seq,
    capOf: capOf,
    autoVal: autoVal,
    ACT_RUN: ACT_RUN
  };
})();
