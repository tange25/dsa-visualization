/* ============================================================
   几何算法 · 2D 旋转与缩放矩阵（rotate-scale-2d）
   自原 js/viz-geo.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.geo;
  var push = H.push, f2 = H.f2, num = H.num, clamp = H.clamp, mat = H.mat, matMul = H.matMul,
      matVec = H.matVec, ms = H.ms, terms = H.terms, parsePts = H.parsePts, bracket = H.bracket,
      drawMat = H.drawMat, view2 = H.view2, gridStr = H.gridStr, polyStr = H.polyStr,
      panelStr = H.panelStr, extraDefs = H.extraDefs;

  /* ---------------- 本主题私有助手 ---------------- */
  function near(a, b) { return Math.abs(a - b) < 1e-6; }

  DSV.register({
    id: 'rotate-scale-2d', name: '2D 旋转与缩放矩阵', category: '几何算法',
    desc: '二维图形的线性变换都可以写成 2×2 矩阵：缩放 S = [[sx,0],[0,sy]]，绕原点逆时针旋转 R = [[cosθ,-sinθ],[sinθ,cosθ]]。复合时「右乘的先作用」，M = R·S 表示先缩放后旋转；而 S·R 表示先旋转后缩放，两者一般不等（矩阵乘法不可交换）。每个顶点只做一次矩阵—向量乘法（4 次乘法 + 2 次加法），n 个顶点总代价 O(n)。',
    viewBox: '0 0 1000 700',
    code: [
      'rotateScale2D(P, θ, sx, sy):',
      '  S = [[sx, 0], [0, sy]]              // 缩放矩阵',
      '  R = [[cosθ, -sinθ], [sinθ, cosθ]]   // 旋转矩阵',
      '  for i = 0 to 1:',
      '    for j = 0 to 1:                   // M = R·S',
      '      M[i][j] = Σ(k=0..1) R[i][k]·S[k][j]',
      '  for t = 0 to n-1:                   // 逐顶点变换',
      '    x′ = M[0][0]·x + M[0][1]·y',
      '    y′ = M[1][0]·x + M[1][1]·y',
      '  return P′'
    ],
    inputs: [
      { key: 'theta', label: '旋转角 θ（度）', def: '30', hint: '逆时针为正，例如 30 / -45' },
      { key: 'sx', label: '缩放 sx', def: '1.5', hint: 'x 方向缩放因子' },
      { key: 'sy', label: '缩放 sy', def: '0.8', hint: 'y 方向缩放因子' },
      { key: 'pts', label: '多边形顶点（x,y 交替）', def: '0,0, 3,0, 1.5,2.5', hint: '逗号分隔，至少 3 个点' }
    ],
    actions: [{ key: 'run', label: '开始演示', primary: true }],
    samples: [
      { label: '示例：旋转 30° + 不等比缩放', values: { theta: '30', sx: '1.5', sy: '0.8', pts: '0,0, 3,0, 1.5,2.5' } },
      { label: '示例：正方形旋转 90° 并放大', values: { theta: '90', sx: '1.5', sy: '1.5', pts: '-1,-1, 1,-1, 1,1, -1,1' } },
      { label: '示例：顺时针 45°（负角）', values: { theta: '-45', sx: '1.2', sy: '1.2', pts: '0,0, 3,0, 1.5,2.5' } }
    ],
    random: function () {
      return {
        theta: String(15 * DSV.ri(-11, 11)),
        sx: (DSV.ri(6, 18) / 10).toFixed(1),
        sy: (DSV.ri(6, 18) / 10).toFixed(1),
        pts: '0,0, 3,0, 1.5,2.5'
      };
    },
    run: function (v) {
      var th = clamp(num(v.theta, 30), -720, 720);
      var sx = clamp(num(v.sx, 1), -4, 4), sy = clamp(num(v.sy, 1), -4, 4);
      var pts = parsePts(v.pts), n = pts.length, i, j, t;
      var rad = th * Math.PI / 180, c = Math.cos(rad), s = Math.sin(rad);
      var SM = [[sx, 0], [0, sy]];
      var RM = [[c, -s], [s, c]];
      var M = matMul(RM, SM);        // 先缩放后旋转
      var MS = matMul(SM, RM);       // 先旋转后缩放（对比用）
      var outPts = [], alt = null, st = [];
      for (t = 0; t < n; t++) { outPts.push(null); }

      function rows(cur) {
        var r = [];
        for (var k = 0; k < n; k++) {
          var p = pts[k], q = outPts[k];
          r.push({
            t: 'P' + k + '：(' + f2(p[0]) + ', ' + f2(p[1]) + ') → ' + (q ? '(' + f2(q[0]) + ', ' + f2(q[1]) + ')' : '待计算'),
            cls: k === cur ? 'active' : (q ? 'done' : '')
          });
        }
        return r;
      }
      function sn(o) {
        o = o || {};
        return {
          title: '2D 旋转与缩放：θ = ' + f2(th) + '°，sx = ' + f2(sx) + '，sy = ' + f2(sy),
          sub: '灰色虚线 = 原图；金色实线 = R·S（先缩放后旋转）；红色虚线 = S·R（先旋转后缩放）',
          pts: pts, out: outPts.slice(), hl: (o.hl == null ? -1 : o.hl), full: !!o.full,
          alt: alt ? alt.slice() : null,
          formula: o.formula || '',
          rows: o.rows || rows(o.hl == null ? -1 : o.hl),
          mats: [
            { label: '缩放矩阵 S', M: SM, hl: o.hlS || null },
            { label: '旋转矩阵 R(θ)', M: RM, hl: o.hlR || null },
            { label: 'M = R·S（先缩放后旋转）', M: M, hl: o.hlM || null },
            { label: '对比 S·R（先旋转后缩放）', M: MS, hl: o.hlMS || null }
          ]
        };
      }

      push(st, [0], '开始：多边形有 ' + n + ' 个顶点，θ = ' + f2(th) + '°，sx = ' + f2(sx) + '，sy = ' + f2(sy) +
        '。先构造两个基本矩阵 S 与 R，再算复合矩阵 M = R·S：矩阵从右往左作用，所以先缩放、后旋转。',
        sn({ sub: '第一步：构造基本矩阵', formula: 'S = [[sx, 0], [0, sy]]；R = [[cosθ, -sinθ], [sinθ, cosθ]]' }));

      push(st, [1], 'S[0][0] = sx = ' + f2(sx) + '：顶点的 x 坐标乘以 ' + f2(sx),
        sn({ hlS: [0, 0], formula: 'S[0][0] = sx = ' + f2(sx) }));
      push(st, [1], 'S[0][1] = 0：缩放不产生交叉项，x 不受 y 影响',
        sn({ hlS: [0, 1], formula: 'S[0][1] = 0' }));
      push(st, [1], 'S[1][0] = 0：同理 y 不受 x 影响',
        sn({ hlS: [1, 0], formula: 'S[1][0] = 0' }));
      push(st, [1], 'S[1][1] = sy = ' + f2(sy) + '：顶点的 y 坐标乘以 ' + f2(sy),
        sn({ hlS: [1, 1], formula: 'S = ' + ms(SM) }));

      push(st, [2], 'R[0][0] = cosθ = cos ' + f2(th) + '° = ' + f2(c),
        sn({ hlR: [0, 0], formula: 'cos ' + f2(th) + '° = ' + f2(c) + '，sin ' + f2(th) + '° = ' + f2(s) }));
      push(st, [2], 'R[0][1] = -sinθ = -' + f2(s) + ' = ' + f2(-s) + '（旋转矩阵的右上角带负号）',
        sn({ hlR: [0, 1], formula: 'R[0][1] = -sinθ = ' + f2(-s) }));
      push(st, [2], 'R[1][0] = sinθ = ' + f2(s),
        sn({ hlR: [1, 0], formula: 'R[1][0] = sinθ = ' + f2(s) }));
      push(st, [2], 'R[1][1] = cosθ = ' + f2(c) + '，于是 R = ' + ms(RM) + '（行列式 = cos²+sin² = 1，是保长变换）',
        sn({ hlR: [1, 1], formula: 'R = ' + ms(RM) }));

      for (i = 0; i < 2; i++) {
        for (j = 0; j < 2; j++) {
          var tm = terms(RM, SM, i, j);
          push(st, [3, 4, 5], 'M[' + i + '][' + j + '] = Σ(k=0..1) R[' + i + '][k]·S[k][' + j + '] = ' + tm.expr + ' = ' + f2(tm.val),
            sn({ hlM: [i, j], formula: 'M[' + i + '][' + j + '] = ' + tm.expr + ' = ' + f2(tm.val) }));
        }
      }
      push(st, [3, 4, 5], '复合矩阵算完：M = R·S = ' + ms(M) + '。它把「先缩放再旋转」两步合并成一步矩阵乘法。',
        sn({ formula: 'M = R·S = ' + ms(M), sub: '第二步：把 M 作用到每个顶点' }));

      for (t = 0; t < n; t++) {
        var p = pts[t];
        push(st, [6], '取第 ' + (t + 1) + ' 个顶点 P' + t + ' = (' + f2(p[0]) + ', ' + f2(p[1]) + ')，把它写成列向量 v = [x, y]ᵀ，计算 v′ = M·v',
          sn({ hl: t, rows: rows(t), formula: 'v = [' + f2(p[0]) + ', ' + f2(p[1]) + ']ᵀ' }));
        var nx = M[0][0] * p[0] + M[0][1] * p[1];
        push(st, [7], 'x′ = M[0][0]·x + M[0][1]·y = ' + f2(M[0][0]) + '×' + f2(p[0]) + ' + ' + f2(M[0][1]) + '×' + f2(p[1]) + ' = ' + f2(nx),
          sn({ hl: t, rows: rows(t), formula: 'x′ = ' + f2(M[0][0]) + '×' + f2(p[0]) + ' + ' + f2(M[0][1]) + '×' + f2(p[1]) + ' = ' + f2(nx) }));
        var ny = M[1][0] * p[0] + M[1][1] * p[1];
        push(st, [8], 'y′ = M[1][0]·x + M[1][1]·y = ' + f2(M[1][0]) + '×' + f2(p[0]) + ' + ' + f2(M[1][1]) + '×' + f2(p[1]) + ' = ' + f2(ny),
          sn({ hl: t, rows: rows(t), formula: 'y′ = ' + f2(M[1][0]) + '×' + f2(p[0]) + ' + ' + f2(M[1][1]) + '×' + f2(p[1]) + ' = ' + f2(ny) }));
        outPts[t] = [nx, ny];
        push(st, [7, 8], 'P' + t + ' 变换完成：(' + f2(p[0]) + ', ' + f2(p[1]) + ') → (' + f2(nx) + ', ' + f2(ny) + ')',
          sn({ hl: t, rows: rows(t), formula: 'P′' + t + ' = (' + f2(nx) + ', ' + f2(ny) + ')' }));
      }

      var same = true;
      for (i = 0; i < 2; i++) { for (j = 0; j < 2; j++) { if (!near(M[i][j], MS[i][j])) { same = false; } } }
      alt = [];
      for (t = 0; t < n; t++) { alt.push(matVec(MS, pts[t])); }
      push(st, [3, 4, 5], '换个顺序：先旋转后缩放的复合矩阵是 S·R = ' + ms(MS) + '。' +
        (same ? '本例中 S·R 恰好等于 R·S（sx = sy 或 θ 为 0 的特殊情形），此时乘法可交换。'
          : '对比 R·S = ' + ms(M) + ' 可见两者不同 —— 矩阵乘法不满足交换律，变换顺序会改变结果。'),
        sn({ full: true, hlMS: [0, 0], rows: rows(-1), formula: 'S·R = ' + ms(MS) + '，R·S = ' + ms(M) }));
      push(st, [3, 4, 5], '画面上的红色虚线多边形就是「先旋转后缩放」的结果，与金色实线（先缩放后旋转）位置明显不同：' +
        '几何上先缩放会沿着原坐标轴拉伸，先旋转则是先在原方向拉伸再整体转过去。',
        sn({ full: true, rows: rows(-1), sub: '红色虚线 = S·R 的结果，与金色实线对比' }));
      push(st, [9], '完成：' + n + ' 个顶点各做一次 2×2 矩阵—向量乘法（4 次乘法 + 2 次加法），总代价 O(n)；' +
        '所有顶点的变换可以一次合成到矩阵 M 中，这就是图形管线里「模型变换矩阵」的由来。',
        sn({ full: true, rows: rows(-1), formula: 'P′ = M·P，M = R·S = ' + ms(M) }));
      return st;
    },
    render: function (kr, s) {
      kr.html('__defs', S.arrowDefs() + extraDefs());
      if (!s) { kr.html('__e', S.text(500, 300, '点击「开始演示」查看 2D 旋转与缩放矩阵', 'vs')); kr.end(); return; }
      var V = view2({ cx: 380, cy: 250, sc: 44 });
      var o = { xmin: -6, xmax: 6, ymin: -4, ymax: 4 }, i;
      kr.html('__t', S.text(500, 26, s.title, 'vt'));
      kr.html('__st', S.text(500, 48, s.sub, 'vs'));

      var g = gridStr(V, o);
      if (s.alt) { g += polyStr(V, s.alt, 'fill:rgba(168,64,47,.12);stroke:#a8402f;stroke-width:2.2;stroke-dasharray:7 5'); }
      g += polyStr(V, s.pts, 'fill:rgba(120,140,128,.10);stroke:#8aa896;stroke-width:2;stroke-dasharray:7 5');
      if (s.full) { g += polyStr(V, s.out, 'fill:rgba(255,204,51,.22);stroke:#006633;stroke-width:2.6'); }
      for (i = 0; i < s.pts.length; i++) {
        var p = s.pts[i], q = s.out[i];
        g += S.circle(V.X(p[0]), V.Y(p[1]), 5, '', ' style="fill:#fff;stroke:#006633;stroke-width:2"');
        g += S.text(V.X(p[0]) + 13, V.Y(p[1]) - 12, 'P' + i, 'tag');
        if (q) {
          g += S.line(V.X(p[0]), V.Y(p[1]), V.X(q[0]), V.Y(q[1]), '', ' style="stroke:#e6ad10;stroke-width:1.6;stroke-dasharray:4 3"');
          g += S.circle(V.X(q[0]), V.Y(q[1]), 5, '', ' style="fill:' + (i === s.hl ? '#ffcc33' : '#e6ad10') + ';stroke:#006633;stroke-width:2"');
          var lqx = V.X(q[0]) + 13, lqy = V.Y(q[1]) - 12;
          if (Math.abs(V.X(q[0]) - V.X(p[0])) + Math.abs(V.Y(q[1]) - V.Y(p[1])) < 14) { lqx += 22; lqy -= 22; }
          g += S.text(lqx, lqy, "P′" + i, 'nd-label');
        }
      }
      kr.html('__plane', g);
      kr.html('__panel', panelStr(706, 84, 260, s.rows, '顶点变换：v′ = M·v'));
      if (s.formula) { kr.html('__f', S.text(500, 452, s.formula, 'vs')); }
      drawMat(kr, 'm0', s.mats[0], 62, 512, { cw: 74, ch: 38 });
      drawMat(kr, 'm1', s.mats[1], 218, 512, { cw: 74, ch: 38 });
      drawMat(kr, 'm2', s.mats[2], 374, 512, { cw: 74, ch: 38 });
      drawMat(kr, 'm3', s.mats[3], 530, 512, { cw: 74, ch: 38 });
      kr.html('__note', S.text(500, 664, '结果[i][j] = Σ a[i][k]·b[k][j]：高亮格为当前正在计算的元素', 'tag'));
      kr.end();
    }
  });

})();
