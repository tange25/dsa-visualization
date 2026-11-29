/* ============================================================
   堆结构 · 章节公共助手
   挂在 DSV.h.heaps，供本章 6 个主题解构使用
   ------------------------------------------------------------
   本文件由 topics.js 清单保证先于本章主题加载；请勿直接修改共享助手的行为。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;

  function push(steps, code, desc, snap) { steps.push({ code: code, desc: desc, snap: snap }); }

  function treeSnap(st, hl, title, sub) { return { root: DSV.clone(st.root), hl: hl || {}, title: title || '', sub: sub || '' }; }

  function mkHNode(v, st, withNpl) { var n = { id: 'h' + st.next, v: v, left: null, right: null }; st.next++; if (withNpl) { n.npl = 0; } return n; }

  function swapFields(a, b) {
    var t = a.v; a.v = b.v; b.v = t;
    t = a.left; a.left = b.left; b.left = t;
    t = a.right; a.right = b.right; b.right = t;
    if ('npl' in a && 'npl' in b) { t = a.npl; a.npl = b.npl; b.npl = t; }
  }

  function swapChildren(n) { var t = n.left; n.left = n.right; n.right = t; }

  function drawPointerTree(kr, snap, showNpl) {
    kr.html('__t', S.text(500, 30, snap.title || '堆', 'vt'));
    if (!snap.root) { kr.html('__e', S.text(500, 260, '（堆为空）', 'vs')); return; }
    DSV.drawTree(kr, snap.root, {
      top: 70, dy: 80, dx: 46, nodeSize: 58,
      node: function (n) {
        var cls = (snap.hl && snap.hl[n.id]) || '';
        var sub = showNpl ? ('npl=' + (n.npl || 0)) : '';
        return { inner: S.circle(0, 0, 26) + S.text(0, showNpl ? -3 : 0, n.v) + (showNpl ? S.rect(-22, 32, 44, 16, 'cell') + S.text(0, 40, sub, 'nd-label') : ''), cls: cls };
      },
      edge: function (p, c) { return (snap.hl && snap.hl[c.id] === 'path') ? 'tree path' : 'tree'; }
    });
  }

  function kidsOf(n) {
    if (!n) { return []; }
    if (n.kids) { return n.kids; }
    var arr = []; var c = n.child; while (c) { arr.push(c); c = c.sibling; } return arr;
  }

  function layoutF(r) { // r: 根结点；返回 {pos:id->{x,y}, order, depth}
    var pos = {}, counter = 0, depth = 0;
    (function walk(n, d) {
      if (!n) { return; }
      kidsOf(n).forEach(function (c) { walk(c, d + 1); });
      pos[n.id] = { order: counter++, depth: d };
      depth = Math.max(depth, d);
    })(r, 0);
    return { pos: pos, n: counter, depth: depth };
  }

  function drawFNode(kr, n, x, y, cls, extra) {
    kr.g('f_' + n.id, 'translate(' + x + ',' + y + ')', 'k nd ' + (cls || ''),
      '<circle r="24"></circle>' + S.text(0, extra ? -3 : 0, n.v) + (extra ? S.text(0, 40, extra, 'nd-label') : ''));
  }

  function drawForest(kr, roots, hl, title, sub, opts) {
    opts = opts || {};
    kr.html('__t', S.text(500, 28, title || '堆', 'vt'));
    if (sub) { kr.html('__s', S.text(500, 52, sub, 'vs')); }
    if (!roots || !roots.length) { kr.html('__e', S.text(500, 280, '（堆为空）', 'vs')); return; }
    // 先为每棵树确定宽度（列数）
    var infos = roots.map(function (r) { return layoutF(r); });
    var colGap = 70, dx = 64, dy = 70, perH = (opts.depth0 || 0);
    // 每棵树占一列区域，水平居中排列
    var maxDepth = 0; infos.forEach(function (I) { maxDepth = Math.max(maxDepth, I.depth); });
    var totalCols = 0; infos.forEach(function (I) { totalCols += I.n; });
    var W = 1000, usable = W - 80;
    var slot = Math.max(46, Math.min(dx, usable / Math.max(1, totalCols)));
    var x0 = 40, curX = x0;
    roots.forEach(function (r, ri) {
      var I = infos[ri];
      var treeW = (I.n - 1) * slot;
      var ox = curX + treeW / 2;
      curX += treeW + colGap;
      var yTop = 84;
      // 画边
      (function edges(n) {
        var p = I.pos[n.id]; if (!p) { return; }
        kidsOf(n).forEach(function (c) {
          var cp = I.pos[c.id];
          if (cp) { kr.html('fe_' + n.id + '_' + c.id, S.line(ox + (p.order - (I.n - 1) / 2) * slot, yTop + p.depth * dy, ox + (cp.order - (I.n - 1) / 2) * slot, yTop + cp.depth * dy, 'edge tree')); }
          edges(c);
        });
      })(r);
      // 画结点
      (function nodesFn(n) {
        var p = I.pos[n.id]; if (!p) { return; }
        var x = ox + (p.order - (I.n - 1) / 2) * slot, y = yTop + p.depth * dy;
        var cls = (hl && hl[n.id]) || (opts.degree && n.degree != null ? '' : '');
        drawFNode(kr, n, x, y, cls, opts.extra ? opts.extra(n) : '');
        kidsOf(n).forEach(function (c) { nodesFn(c); });
      })(r);
    });
  }

  /* ---------------- 导出给本章主题 ---------------- */
  DSV.h.heaps = {
    push: push,
    treeSnap: treeSnap,
    mkHNode: mkHNode,
    swapFields: swapFields,
    swapChildren: swapChildren,
    drawPointerTree: drawPointerTree,
    kidsOf: kidsOf,
    layoutF: layoutF,
    drawFNode: drawFNode,
    drawForest: drawForest
  };
})();
