/* ============================================================
   几何算法 · 凸包（Andrew 单调链）（geo-convex-hull）
   自原 js/viz-geo.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.geo;
  var push = H.push, f2 = H.f2, clamp = H.clamp, view2 = H.view2, gridStr = H.gridStr,
      polyStr = H.polyStr, panelStr = H.panelStr, extraDefs = H.extraDefs, parsePts2 = H.parsePts2;

  /* ---------------- 本主题私有助手 ---------------- */
  function crossZ(a, b, c) {
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  }

  DSV.register({
    id: 'geo-convex-hull', name: '凸包（Andrew 单调链）', category: '几何算法',
    desc: '把点集按 x 升序排列（x 相同按 y），先从左到右构造「下凸链」：每加入新点，若末尾两个点与新点不构成左转（叉积 ≤ 0）就弹出末尾；再从右到左构造「上凸链」，两段拼起来就是凸包。只需排序 + 两次线性扫描，时间 O(n log n)，空间 O(n)。',
    viewBox: '0 0 1000 640',
    code: [
      'convexHull(P):',
      '  P 按 x 升序排序（x 相同按 y）',
      '  下链：for p in P（从左到右）:',
      '    while 末两点与 p 叉积 ≤ 0: 弹出末尾',
      '    把 p 加入下链',
      '  上链：for p in P（从右到左）: 同理',
      '  凸包 = 下链 + 上链（去掉重复端点）'
    ],
    inputs: [
      { key: 'pts', label: '点集（每行 "x y"）', multiline: true,
        def: '1 1\n4 1\n5 3\n2 4\n0 3\n3 2\n6 2',
        hint: '每行一个点 "x y"，x 范围 -8~8，y 范围 -6~6，最多 12 个点' }
    ],
    samples: [
      { label: '示例：7 个散点', values: { pts: '1 1\n4 1\n5 3\n2 4\n0 3\n3 2\n6 2' } },
      { label: '示例：含共线点', values: { pts: '0 0\n2 0\n4 0\n1 2\n3 2\n2 3' } },
      { label: '示例：凹四边形', values: { pts: '0 0\n5 0\n5 4\n2 1\n0 4' } }
    ],
    random: function () {
      var n = DSV.ri(8, 11), lines = [], i;
      for (i = 0; i < n; i++) { lines.push(DSV.ri(-6, 6) + ' ' + DSV.ri(-4, 4)); }
      return { pts: lines.join('\n') };
    },
    run: function (v) {
      var pts = parsePts2(v.pts);
      if (pts.length < 3) {
        return [{
          code: [0],
          desc: '有效点少于 3 个，无法构造凸包。请在点集输入框里每行填一个 "x y"，至少 3 个点。',
          snap: { empty: '点太少：至少需要 3 个点' }
        }];
      }
      var st = [];
      var P = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      function mkrows(cur, msg) {
        var r = [
          { t: '排序后共 ' + P.length + ' 个点', cls: 'done' },
          { t: '当前处理：P' + cur, cls: 'active' }
        ];
        if (msg) { r.push({ t: msg, cls: '' }); }
        return r;
      }
      function snap(o) {
        o = o || {};
        return {
          title: '凸包 Andrew 单调链（共 ' + P.length + ' 个点）',
          sub: o.sub || '', pts: P.slice(),
          lower: (o.lower || []).map(function (p) { return p.slice(); }),
          upper: (o.upper || []).map(function (p) { return p.slice(); }),
          hull: (o.hull || []).map(function (p) { return p.slice(); }),
          hlIdx: o.hlIdx == null ? -1 : o.hlIdx,
          popIdx: o.popIdx == null ? -1 : o.popIdx,
          rows: o.rows || []
        };
      }
      push(st, [0], '输入点集共 ' + P.length + ' 个点：' + P.map(function (p, k) { return 'P' + k + '(' + f2(p[0]) + ',' + f2(p[1]) + ')'; }).join('，') +
        '。先把所有点按 x 升序排列（x 相同按 y）', snap({ sub: '第一步：排序', rows: mkrows(-1) }));
      /* ---- 下链 ---- */
      var lower = [];
      for (var i = 0; i < P.length; i++) {
        while (lower.length >= 2) {
          var a = lower[lower.length - 2], b = lower[lower.length - 1];
          var cr = crossZ(a, b, P[i]);
          if (cr <= 0) {
            push(st, [3, 4], '加入 P' + i + '(' + f2(P[i][0]) + ',' + f2(P[i][1]) + ') 前检查：末两点 (' +
              f2(a[0]) + ',' + f2(a[1]) + ') → (' + f2(b[0]) + ',' + f2(b[1]) + ') 与 P' + i + ' 的叉积 = ' +
              f2(cr) + (cr === 0 ? '（共线）' : '（右转）') + ' ≤ 0，弹出 (' + f2(b[0]) + ',' + f2(b[1]) + ')',
              snap({ sub: '下链：弹出凹点', lower: lower.slice(0, lower.length - 1), hlIdx: i, popIdx: lower.length - 1,
                rows: mkrows(i, '叉积 ' + f2(cr) + ' ≤ 0，弹出') }));
            lower.pop();
          } else { break; }
        }
        lower.push(P[i]);
        push(st, [4, 5], '把 P' + i + '(' + f2(P[i][0]) + ',' + f2(P[i][1]) + ') 加入下链。当前下链：' +
          lower.map(function (p) { return '(' + f2(p[0]) + ',' + f2(p[1]) + ')'; }).join(' → '),
          snap({ sub: '下链构造中', lower: lower.slice(), hlIdx: i, rows: mkrows(i) }));
      }
      /* ---- 上链 ---- */
      var upper = [];
      for (i = P.length - 1; i >= 0; i--) {
        while (upper.length >= 2) {
          var a2 = upper[upper.length - 2], b2 = upper[upper.length - 1];
          var cr2 = crossZ(a2, b2, P[i]);
          if (cr2 <= 0) {
            push(st, [3, 4], '上链加入 P' + i + '(' + f2(P[i][0]) + ',' + f2(P[i][1]) + ') 前检查：叉积 = ' +
              f2(cr2) + ' ≤ 0，弹出 (' + f2(b2[0]) + ',' + f2(b2[1]) + ')',
              snap({ sub: '上链：弹出凹点', lower: lower.slice(), upper: upper.slice(0, upper.length - 1), hlIdx: i,
                rows: mkrows(i, '叉积 ' + f2(cr2) + ' ≤ 0，弹出') }));
            upper.pop();
          } else { break; }
        }
        upper.push(P[i]);
        push(st, [4, 5], '把 P' + i + ' 加入上链（从右往左走）。当前上链：' +
          upper.map(function (p) { return '(' + f2(p[0]) + ',' + f2(p[1]) + ')'; }).join(' → '),
          snap({ sub: '上链构造中', lower: lower.slice(), upper: upper.slice(), hlIdx: i, rows: mkrows(i) }));
      }
      /* ---- 拼接 ---- */
      var hull = lower.slice(0, lower.length - 1).concat(upper.slice(0, upper.length - 1));
      push(st, [6], '下链与上链都构造完毕：下链 ' + (lower.length - 1) + ' 段、上链 ' + (upper.length - 1) +
        ' 段，去掉两条链首尾重复的端点后拼接，得到凸包共 ' + hull.length + ' 个顶点：' +
        hull.map(function (p) { return '(' + f2(p[0]) + ',' + f2(p[1]) + ')'; }).join(' → '),
        snap({ sub: '凸包完成', hull: hull, lower: lower.slice(), upper: upper.slice(), rows: [{ t: '凸包 ' + hull.length + ' 个顶点', cls: 'done' }] }));
      return st;
    },
    render: function (kr, s) {
      kr.html('__defs', S.arrowDefs() + extraDefs());
      if (!s) { kr.html('__e', S.text(500, 300, '点击「开始演示」构造凸包', 'vs')); kr.end(); return; }
      if (s.empty) {
        kr.html('__t', S.text(500, 26, '凸包 Andrew 单调链', 'vt'));
        kr.html('__w', S.text(500, 300, s.empty, 'vwarn'));
        kr.end();
        return;
      }
      var V = view2({ cx: 380, cy: 280, sc: 40 });
      var o = { xmin: -8, xmax: 8, ymin: -6, ymax: 6 };
      kr.html('__t', S.text(500, 26, s.title, 'vt'));
      kr.html('__st', S.text(500, 48, s.sub, 'vs'));
      var g = gridStr(V, o);
      if (s.hull && s.hull.length >= 3) {
        var hd = s.hull.map(function (p) { return V.X(p[0]) + ',' + V.Y(p[1]); }).join(' ') + ' ' +
          V.X(s.hull[0][0]) + ',' + V.Y(s.hull[0][1]);
        g += S.poly(hd, '', ' style="fill:rgba(255,204,51,.18);stroke:#e6ad10;stroke-width:2.6"');
      }
      g += polyStr(V, s.lower, 'fill:none;stroke:#1565a8;stroke-width:2.2');
      g += polyStr(V, s.upper, 'fill:none;stroke:#8d4fa0;stroke-width:2.2');
      for (var i = 0; i < s.pts.length; i++) {
        var p = s.pts[i];
        var isHull = s.hull && s.hull.some(function (q) { return q[0] === p[0] && q[1] === p[1]; });
        g += S.circle(V.X(p[0]), V.Y(p[1]), 5, '',
          ' style="fill:' + (i === s.hlIdx ? '#ffcc33' : (isHull ? '#e6ad10' : '#fff')) + ';stroke:' +
          (i === s.popIdx ? '#a8402f' : '#006633') + ';stroke-width:2"');
        g += S.text(V.X(p[0]) + 11, V.Y(p[1]) - 11, 'P' + i, 'tag');
      }
      kr.html('__plane', g);
      kr.html('__panel', panelStr(700, 84, 270, s.rows || [], '构造过程'));
      kr.end();
    }
  });

})();
