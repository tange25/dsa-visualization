/* ============================================================
   几何算法 · 最近点对（分治）（geo-closest-pair）
   自原 js/viz-geo.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.geo;
  var push = H.push, f2 = H.f2, clamp = H.clamp, view2 = H.view2, gridStr = H.gridStr,
      panelStr = H.panelStr, extraDefs = H.extraDefs, parsePts2 = H.parsePts2;

  DSV.register({
    id: 'geo-closest-pair', name: '最近点对（分治）', category: '几何算法',
    desc: '在 n 个点中找欧氏距离最近的一对。分治：按 x 坐标从中线切开，左、右两半分别递归求最近对，得到距离 d；再只检查中线两侧宽 d 的带状区域——带内按 y 排序后，每个点只需和它后面最多 7 个点比较（鸽笼原理），即可找到跨两半的更近点。排序 O(n log n)，递归合并每层 O(n)，总时间 O(n log n)。',
    viewBox: '0 0 1000 640',
    code: [
      'closestPair(P, lo, hi):',
      '  if 点数 ≤ 3: 暴力枚举所有点对',
      '  mid = (lo+hi)/2；中线 x = P[mid].x',
      '  dL = 左半递归；dR = 右半递归；d = min(dL,dR)',
      '  strip = 带内 |x-中线| < d 的点（按 y 排序）',
      '  for s in strip: 与后面至多 7 个点比较',
      '    若距离 < d: 更新 d 与最近对',
      '  return d'
    ],
    inputs: [
      { key: 'pts', label: '点集（每行 "x y"）', multiline: true,
        def: '1 3\n2 8\n3 1\n5 6\n6 2\n7 9\n8 4\n9 7',
        hint: '每行一个点 "x y"，x 范围 -8~8，y 范围 -6~6，最多 10 个点' }
    ],
    samples: [
      { label: '示例：8 个散点', values: { pts: '1 3\n2 8\n3 1\n5 6\n6 2\n7 9\n8 4\n9 7' } },
      { label: '示例：含更近跨线对', values: { pts: '0 0\n1 4\n3 2\n4 6\n6 5\n8 1\n9 3' } },
      { label: '示例：只有 3 个点', values: { pts: '0 0\n4 0\n1 2' } }
    ],
    random: function () {
      var n = DSV.ri(7, 10), lines = [], i;
      for (i = 0; i < n; i++) { lines.push(DSV.ri(-7, 7) + ' ' + DSV.ri(-5, 5)); }
      return { pts: lines.join('\n') };
    },
    run: function (v) {
      var pts = parsePts2(v.pts).slice(0, 10);
      if (pts.length < 2) {
        return [{
          code: [0],
          desc: '有效点少于 2 个，无法找最近点对。请在点集输入框里每行填一个 "x y"，至少 2 个点。',
          snap: { empty: '点太少：至少需要 2 个点' }
        }];
      }
      var st = [];
      var P = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      var best = { d: Infinity, pair: null };
      function d2(a, b) { var dx = a[0] - b[0], dy = a[1] - b[1]; return Math.sqrt(dx * dx + dy * dy); }
      function snap(o) {
        o = o || {};
        return {
          title: '最近点对分治（共 ' + P.length + ' 个点，已按 x 排序）',
          sub: o.sub || '', pts: P.slice(),
          region: o.region || null,
          midX: o.midX == null ? null : o.midX,
          stripX: o.stripX == null ? null : o.stripX,
          cmp: o.cmp ? [o.cmp[0].slice(), o.cmp[1].slice()] : null,
          bestPair: best.pair ? [best.pair[0].slice(), best.pair[1].slice()] : null,
          bestD: best.d,
          rows: o.rows || []
        };
      }
      function tryPair(a, b, tag) {
        var d = d2(a, b);
        var rows = [{ t: '比较 (' + f2(a[0]) + ',' + f2(a[1]) + ') 与 (' + f2(b[0]) + ',' + f2(b[1]) + ')', cls: 'compare' },
          { t: '距离 = ' + f2(d) + '，当前最优 = ' + f2(best.d), cls: '' }];
        if (d < best.d) {
          best.d = d; best.pair = [a, b];
          rows.push({ t: '刷新最优！', cls: 'active' });
          push(st, [5, 6], tag + '比较 (' + f2(a[0]) + ',' + f2(a[1]) + ') 与 (' + f2(b[0]) + ',' + f2(b[1]) + ')：距离 = ' +
            f2(d) + ' < 当前最优 ' + f2(best.d) + '，刷新最近对',
            snap({ sub: tag + '找到更近的点对', cmp: [a, b], rows: rows }));
          return true;
        }
        push(st, [5], tag + '比较 (' + f2(a[0]) + ',' + f2(a[1]) + ') 与 (' + f2(b[0]) + ',' + f2(b[1]) + ')：距离 = ' +
          f2(d) + ' ≥ 当前最优 ' + f2(best.d) + '，不刷新', snap({ sub: tag + '无改进', cmp: [a, b], rows: rows }));
        return false;
      }
      function cp(lo, hi, tag) {
        var len = hi - lo;
        if (len <= 3) {
          push(st, [1], tag + '区间 [P' + lo + '..P' + (hi - 1) + '] 只有 ' + len + ' 个点，直接暴力枚举全部点对',
            snap({ sub: tag + '小规模：暴力', region: [lo, hi], rows: [{ t: len + ' 个点，暴力枚举', cls: 'active' }] }));
          for (var i = lo; i < hi; i++) {
            for (var j = i + 1; j < hi; j++) {
              tryPair(P[i], P[j], tag);
            }
          }
          return best.d;
        }
        var mid = Math.floor((lo + hi) / 2);
        var midX = P[mid][0];
        push(st, [2], tag + '区间 [P' + lo + '..P' + (hi - 1) + '] 共 ' + len + ' 个点，在 x = ' + f2(midX) +
          ' 处切一刀，分成左 [' + lo + '..' + (mid - 1) + '] 与右 [' + mid + '..' + (hi - 1) + '] 两半',
          snap({ sub: tag + '分治切分', region: [lo, hi], midX: midX, rows: [{ t: '中线 x = ' + f2(midX), cls: 'active' }] }));
        var dL = cp(lo, mid, tag + ' 左半:');
        var dR = cp(mid, hi, tag + ' 右半:');
        var d = Math.min(dL, dR);
        push(st, [3], tag + '左右两半都算完：左半最优 = ' + f2(dL) + '，右半最优 = ' + f2(dR) +
          '，取较小者 d = ' + f2(d) + '。接下来只需检查中线附近宽 2d 的带状区域里是否藏着跨两半的更近点对',
          snap({ sub: tag + '进入带内合并', region: [lo, hi], midX: midX, stripX: d,
            rows: [{ t: '左半 ' + f2(dL), cls: 'done' }, { t: '右半 ' + f2(dR), cls: 'done' }, { t: 'd = ' + f2(d), cls: 'active' }] }));
        /* 带状区域：|x - midX| < d，按 y 排序 */
        var strip = [];
        for (var k = lo; k < hi; k++) { if (Math.abs(P[k][0] - midX) < d) { strip.push(P[k]); } }
        strip.sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
        push(st, [4], tag + '收集带内 |x - ' + f2(midX) + '| < ' + f2(d) + ' 的点共 ' + strip.length +
          ' 个，并按 y 坐标排序。鸽笼原理保证：每个点只需和后面至多 7 个点比较',
          snap({ sub: tag + '带状区域', region: [lo, hi], midX: midX, stripX: d,
            rows: [{ t: '带内 ' + strip.length + ' 个点，按 y 排序', cls: 'active' }] }));
        for (var a = 0; a < strip.length; a++) {
          for (var b2 = a + 1; b2 < Math.min(a + 8, strip.length); b2++) {
            if (Math.abs(strip[b2][1] - strip[a][1]) >= d) { break; }
            tryPair(strip[a], strip[b2], tag + ' 带内:');
          }
        }
        return best.d;
      }
      push(st, [0], '点集共 ' + P.length + ' 个点，先按 x 坐标升序排列。随后分治：一直切到两半各 ≤ 3 个点时暴力枚举，再合并带状区域',
        snap({ sub: '开始分治', region: [0, P.length], rows: [{ t: '按 x 排序完成', cls: 'done' }] }));
      cp(0, P.length, '');
      push(st, [6], '分治结束。全局最近点对：(' + f2(best.pair[0][0]) + ',' + f2(best.pair[0][1]) + ') 与 (' +
        f2(best.pair[1][0]) + ',' + f2(best.pair[1][1]) + ')，距离 = ' + f2(best.d) +
        '。每层合并只检查 O(n) 个带内比较，总时间 O(n log n)。',
        snap({ sub: '最近点对已找到', rows: [{ t: '最近距离 = ' + f2(best.d), cls: 'active' }] }));
      return st;
    },
    render: function (kr, s) {
      kr.html('__defs', S.arrowDefs() + extraDefs());
      if (!s) { kr.html('__e', S.text(500, 300, '点击「开始演示」求最近点对', 'vs')); kr.end(); return; }
      if (s.empty) {
        kr.html('__t', S.text(500, 26, '最近点对（分治）', 'vt'));
        kr.html('__w', S.text(500, 300, s.empty, 'vwarn'));
        kr.end();
        return;
      }
      var V = view2({ cx: 380, cy: 280, sc: 40 });
      var o = { xmin: -8, xmax: 8, ymin: -6, ymax: 6 };
      kr.html('__t', S.text(500, 26, s.title, 'vt'));
      kr.html('__st', S.text(500, 48, s.sub, 'vs'));
      var g = gridStr(V, o);
      /* 当前递归区间：底部画一条粗线 */
      if (s.region) {
        var x0 = V.X(s.pts[s.region[0]][0]), x1 = V.X(s.pts[s.region[1] - 1][0]);
        g += S.line(x0, V.Y(-5.4), x1, V.Y(-5.4), 'edge', ' style="stroke:#1565a8;stroke-width:4"');
      }
      /* 中线 */
      if (s.midX != null) {
        g += S.line(V.X(s.midX), V.Y(-5.6), V.X(s.midX), V.Y(5.6), 'edge', ' style="stroke:#a8402f;stroke-width:1.6;stroke-dasharray:6 4"');
      }
      /* 带状区域 */
      if (s.midX != null && s.stripX != null && isFinite(s.stripX)) {
        g += S.rect(V.X(s.midX - s.stripX), V.Y(5.6), (V.X(s.midX + s.stripX) - V.X(s.midX - s.stripX)),
          (V.Y(-5.6) - V.Y(5.6)), '', ' style="fill:rgba(168,64,47,.08);stroke:none"');
      }
      for (var i = 0; i < s.pts.length; i++) {
        var p = s.pts[i];
        g += S.circle(V.X(p[0]), V.Y(p[1]), 5, '', ' style="fill:#fff;stroke:#006633;stroke-width:2"');
        g += S.text(V.X(p[0]) + 10, V.Y(p[1]) - 10, 'P' + i, 'tag');
      }
      if (s.cmp) {
        g += S.line(V.X(s.cmp[0][0]), V.Y(s.cmp[0][1]), V.X(s.cmp[1][0]), V.Y(s.cmp[1][1]), '',
          ' style="stroke:#a8402f;stroke-width:2.4"');
      }
      if (s.bestPair) {
        g += S.line(V.X(s.bestPair[0][0]), V.Y(s.bestPair[0][1]), V.X(s.bestPair[1][0]), V.Y(s.bestPair[1][1]), '',
          ' style="stroke:#e6ad10;stroke-width:3"');
      }
      kr.html('__plane', g);
      kr.html('__panel', panelStr(700, 84, 270, s.rows || [], '当前状态'));
      kr.html('__bd', S.text(500, 560, '当前全局最优距离 = ' + (isFinite(s.bestD) ? f2(s.bestD) : '∞') +
        '　·　红虚线=分治中线，红色矩形=比较带状区域，金线=当前最优对', 'vs'));
      kr.end();
    }
  });

})();
