/* ============================================================
   排序 · 章节公共助手
   挂在 DSV.h.sorting，供本章 13 个主题解构使用
   ------------------------------------------------------------
   本文件由 topics.js 清单保证先于本章主题加载；请勿直接修改共享助手的行为。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;

  function push(steps, code, desc, snap) { steps.push({ code: code, desc: desc, snap: snap }); }

  function zeros(n) { var a = []; for (var i = 0; i < n; i++) { a.push(''); } return a; }

  function drawArr(kr, snap, opt) {
    opt = opt || {};
    var a = snap.a || [], n = a.length;
    var baseY = opt.baseY || 420, topY = opt.topY || 90, cw = opt.cw || 46;
    if (snap.title) { kr.html('__t', S.text(500, 30, snap.title, 'vt')); }
    if (!n) { kr.html('__t2', S.text(500, baseY - 120, '（数组为空，请输入数据）', 'vs')); return; }
    var lay = DSV.barLayout(n, { baseY: baseY, topY: topY, cw: cw });
    var max = 1;
    a.forEach(function (v) { if (typeof v === 'number') { max = Math.max(max, Math.abs(v)); } });
    var maxH = baseY - topY - 40;
    for (var i = 0; i < n; i++) {
      var L = lay[i], v = a[i];
      var h = (typeof v === 'number') ? 22 + (Math.abs(v) / max) * maxH : 44;
      var cls = (snap.c && snap.c[i]) || '';
      var inner = '<rect class="bar ' + cls + '" x="' + (-L.w / 2) + '" y="' + (-h) + '" width="' + L.w + '" height="' + h + '" rx="3"/>' +
        S.text(0, -h - 12, v, 'bar-val') +
        S.text(0, 18, i, 'idx-txt');
      kr.g('b' + i, 'translate(' + L.cx + ',' + baseY + ')', 'k', inner);
    }
    (snap.idx || []).forEach(function (p, k) {
      var L = lay[p.i]; if (!L) { return; }
      kr.g('p' + k, 'translate(' + L.cx + ',' + (baseY + 38) + ')', 'k', S.text(0, 0, p.t, 'ptr' + (p.c ? ' ptr-t' : '')));
    });
    if (snap.sub) { kr.html('__s', S.text(500, baseY + 62, snap.sub, 'vs')); }
  }

  function drawRow(kr, key, label, items, y, opt) {
    opt = opt || {};
    var cw = opt.cw || 36, gap = opt.gap || 4, n = items.length;
    var total = n * cw + (n - 1) * gap;
    var x0 = (1000 - total) / 2;
    var inner = '';
    if (label) { inner += S.text(500, y - 24, label, 'vs'); }
    for (var i = 0; i < n; i++) {
      var it = items[i] || {};
      var x = x0 + i * (cw + gap);
      if (it.v === undefined || it.v === null || it.v === '') { continue; }
      inner += '<rect class="cell ' + (it.cls || '') + '" x="' + x + '" y="' + (y - 14) + '" width="' + cw + '" height="28" rx="4"/>' +
        S.text(x + cw / 2, y, it.v, 'cell-txt');
      if (it.m) { inner += S.text(x + cw / 2, y + 22, it.m, 'ptr'); }
    }
    kr.html(key, inner);
  }

  function drawBuckets(kr, bks, y0, opt) {
    opt = opt || {};
    var m = bks.length, cw = opt.cw || 44, gap = 8, H = opt.h || 230;
    var total = m * cw + (m - 1) * gap, x0 = (1000 - total) / 2;
    if (opt.title) { kr.html('__bt', S.text(500, y0 - 22, opt.title, 'vs')); }
    for (var b = 0; b < m; b++) {
      var x = x0 + b * (cw + gap);
      var inner = S.text(x + cw / 2, y0, (opt.labels ? opt.labels[b] : b), 'vs') +
        '<rect class="frame dash" x="' + x + '" y="' + (y0 + 12) + '" width="' + cw + '" height="' + H + '" rx="4"/>';
      var list = bks[b] || [];
      // 自底向上入桶：最后一个元素恰好落在框架内（底边距框架底 2px）；
      // 元素较多时压缩行距（最小等于格子高度，保证互不重叠）
      var pitch = Math.max(25, Math.min(27, (H - 4) / Math.max(1, list.length)));
      for (var k = 0; k < list.length; k++) {
        var yy = y0 + 12 + H - 27 - k * pitch;
        inner += '<rect class="cell ' + (list[k].cls || '') + '" x="' + x + '" y="' + yy + '" width="' + cw + '" height="25" rx="4"/>' +
          S.text(x + cw / 2, yy + 13, list[k].v, 'cell-txt');
      }
      kr.html('bk' + b, inner);
    }
  }

  var IN = [{ key: 'arr', label: '数组', def: '5,2,9,1,5,6,3', hint: '逗号或空格分隔的数字' }];

  var SAM = [
    { label: '示例：小规模乱序', values: { arr: '5,2,9,1,5,6,3' } },
    { label: '示例：完全逆序', values: { arr: '9,8,7,6,5,4,3,2,1' } },
    { label: '示例：近乎有序', values: { arr: '1,2,3,5,4,6,7,8' } },
    { label: '示例：含重复元素', values: { arr: '4,4,2,7,2,9,4,1' } }
  ];

  var RND = function () { return { arr: DSV.randArr(DSV.ri(8, 14), 1, 99).join(',') }; };

  /* ---------------- 导出给本章主题 ---------------- */
  DSV.h.sorting = {
    push: push,
    zeros: zeros,
    drawArr: drawArr,
    drawRow: drawRow,
    drawBuckets: drawBuckets,
    IN: IN,
    SAM: SAM,
    RND: RND
  };
})();
