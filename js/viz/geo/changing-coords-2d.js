/* ============================================================
   几何算法 · 2D 坐标系变换（changing-coords-2d）
   自原 js/viz-geo.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.geo;
  var push = H.push, f2 = H.f2, num = H.num, clamp = H.clamp, mat = H.mat, matT = H.matT,
      det3 = H.det3, inv3 = H.inv3, ms = H.ms, bracket = H.bracket, drawMat = H.drawMat,
      drawVec = H.drawVec, view2 = H.view2, gridStr = H.gridStr, panelStr = H.panelStr,
      extraDefs = H.extraDefs;

  DSV.register({
    id: 'changing-coords-2d', name: '2D 坐标系变换', category: '几何算法',
    desc: '同一个点在不同坐标系下有不同的坐标。设新坐标系 B 的原点为 O、基向量为 u 与 v，则局部坐标 (xb, yb) 换算到世界坐标为 P = O + xb·u + yb·v；写成齐次矩阵就是 M = [[u.x, v.x, O.x], [u.y, v.y, O.y], [0, 0, 1]]（三列依次是 u、v、原点）。反向换算用 M 的逆矩阵：xb = u·(P-O)，yb = v·(P-O)，当 u、v 正交且为单位长度时 M⁻¹ 的旋转部分就是转置。每次换算只做常数次乘法，代价 O(1)。',
    viewBox: '0 0 1000 700',
    code: [
      'coord2D(xb, yb, O, φ):',
      '  u = (cosφ, sinφ);  v = (-sinφ, cosφ)      // 新坐标系的一组正交单位基',
      '  M = [[u.x, v.x, O.x], [u.y, v.y, O.y], [0, 0, 1]]',
      '  P = O + xb·u + yb·v                       // 局部坐标 → 世界坐标',
      '  P.x = O.x + xb·u.x + yb·v.x',
      '  P.y = O.y + xb·u.y + yb·v.y',
      '  Minv = inverse(M)                         // 反向换算矩阵',
      '  d = P - O                                 // 先减去原点',
      '  xb = u·d;  yb = v·d                       // 投影到基向量（正交基即转置）',
      '  return P, (xb, yb)'
    ],
    inputs: [
      { key: 'ox', label: '新原点 O.x', def: '2', hint: '世界坐标下的 x' },
      { key: 'oy', label: '新原点 O.y', def: '1', hint: '世界坐标下的 y' },
      { key: 'phi', label: '新坐标系旋转角 φ（度）', def: '30', hint: '基向量 u = (cosφ, sinφ)' },
      { key: 'xb', label: '局部坐标 xb', def: '2', hint: '在坐标系 B 下的 x' },
      { key: 'yb', label: '局部坐标 yb', def: '1', hint: '在坐标系 B 下的 y' }
    ],
    actions: [{ key: 'run', label: '开始演示', primary: true }],
    samples: [
      { label: '示例：原点 (2,1) 旋转 30°', values: { ox: '2', oy: '1', phi: '30', xb: '2', yb: '1' } },
      { label: '示例：原点 (-1,2) 旋转 -45°', values: { ox: '-1', oy: '2', phi: '-45', xb: '1.5', yb: '2' } },
      { label: '示例：原点 (0,0) 旋转 90°（纯旋转）', values: { ox: '0', oy: '0', phi: '90', xb: '3', yb: '1' } }
    ],
    random: function () {
      return {
        ox: String(DSV.ri(-3, 3)), oy: String(DSV.ri(-3, 3)),
        phi: String(15 * DSV.ri(-11, 11)),
        xb: String(DSV.ri(-3, 4)), yb: String(DSV.ri(-3, 4))
      };
    },
    run: function (v) {
      var ox = clamp(num(v.ox, 0), -10, 10), oy = clamp(num(v.oy, 0), -10, 10);
      var phi = clamp(num(v.phi, 0), -720, 720);
      var xb = clamp(num(v.xb, 0), -10, 10), yb = clamp(num(v.yb, 0), -10, 10);
      var rad = phi * Math.PI / 180, c = Math.cos(rad), s = Math.sin(rad);
      var u = [c, s], w = [-s, c];                    // w 即第二个基向量 v（避免与输入 yb 混淆命名）
      var M = [[u[0], w[0], ox], [u[1], w[1], oy], [0, 0, 1]];
      var Minv = inv3(M);
      var st = [];
      if (!Minv) { Minv = matT(M); }                  // 理论上不会奇异（正交基），兜底用转置
      var P = [ox + xb * u[0] + yb * w[0], oy + xb * u[1] + yb * w[1]];
      var back = null;

      function sn(o) {
        o = o || {};
        return {
          title: '2D 坐标系变换：O = (' + f2(ox) + ', ' + f2(oy) + ')，φ = ' + f2(phi) + '°，局部坐标 (' + f2(xb) + ', ' + f2(yb) + ')',
          sub: '黑色实线 = 世界坐标系；蓝色/金色 = 新坐标系 B（含单位刻度网格）',
          ox: ox, oy: oy, u: u, v: w, phi: phi,
          P: o.P || null, showP: !!o.P,
          local: [xb, yb], back: o.back || null,
          formula: o.formula || '',
          rows: o.rows || [],
          mats: [
            { label: 'M：局部 → 世界（列 = u, v, O）', M: M, hl: o.hlM || null },
            { label: 'M⁻¹：世界 → 局部', M: Minv, hl: o.hlI || null }
          ],
          vec: o.vec || null, res: o.res || null
        };
      }
      function rows(cur) {
        var r = [
          { t: '局部坐标：(' + f2(xb) + ', ' + f2(yb) + ')', cls: cur === 0 ? 'active' : 'done' },
          { t: '世界坐标：' + (P ? '(' + f2(P[0]) + ', ' + f2(P[1]) + ')' : '待计算'), cls: cur === 1 ? 'active' : 'done' },
          { t: '反算回去：' + (back ? '(' + f2(back[0]) + ', ' + f2(back[1]) + ')' : '待计算'), cls: cur === 2 ? 'active' : 'done' },
          { t: '基 u = (' + f2(u[0]) + ', ' + f2(u[1]) + ')', cls: '' },
          { t: '基 v = (' + f2(w[0]) + ', ' + f2(w[1]) + ')', cls: '' }
        ];
        return r;
      }

      push(st, [0], '开始：世界坐标系（黑轴）之外，还有一个新坐标系 B：原点 O = (' + f2(ox) + ', ' + f2(oy) +
        ')，基向量由旋转角 φ = ' + f2(phi) + '° 决定。点 P 在 B 下的坐标为 (' + f2(xb) + ', ' + f2(yb) + ')，求它的世界坐标。',
        sn({ rows: rows(0), formula: 'P = O + xb·u + yb·v' }));

      push(st, [1], '基向量 u = (cosφ, sinφ) = (cos ' + f2(phi) + '°, sin ' + f2(phi) + '°) = (' + f2(u[0]) + ', ' + f2(u[1]) + ')：' +
        '它是 B 的 x 轴方向上的单位向量。',
        sn({ rows: rows(0), formula: 'u = (' + f2(u[0]) + ', ' + f2(u[1]) + ')' }));
      push(st, [1], '基向量 v = (-sinφ, cosφ) = (' + f2(-s) + ', ' + f2(c) + ')：它是 u 逆时针旋转 90° 得到的单位向量，' +
        '与 u 正交（u·v = ' + f2(u[0] * w[0] + u[1] * w[1]) + ' ≈ 0），所以 B 是一个直角坐标系。',
        sn({ rows: rows(0), formula: 'v = (' + f2(w[0]) + ', ' + f2(w[1]) + ')，u·v = 0' }));

      push(st, [2], 'M 的第 1 列放基向量 u：M[0][0] = u.x = ' + f2(u[0]) + '，M[1][0] = u.y = ' + f2(u[1]),
        sn({ hlM: [0, 0], rows: rows(0), formula: '第 1 列 = u' }));
      push(st, [2], 'M 的第 2 列放基向量 v：M[0][1] = v.x = ' + f2(w[0]) + '，M[1][1] = v.y = ' + f2(w[1]),
        sn({ hlM: [0, 1], rows: rows(0), formula: '第 2 列 = v' }));
      push(st, [2], 'M 的第 3 列放原点 O：M[0][2] = O.x = ' + f2(ox) + '，M[1][2] = O.y = ' + f2(oy) +
        ' —— 这就是齐次坐标的好处：平移（原点）也能写进矩阵。',
        sn({ hlM: [0, 2], rows: rows(0), formula: '第 3 列 = O = (' + f2(ox) + ', ' + f2(oy) + ')' }));
      push(st, [2], 'M 的最后一行固定为 (0, 0, 1)，于是 M = ' + ms(M) + '，用它可以一步完成局部 → 世界的换算。',
        sn({ hlM: [2, 2], rows: rows(0), formula: 'M = ' + ms(M) }));

      push(st, [3, 4], '正向换算：P.x = O.x + xb·u.x + yb·v.x = ' + f2(ox) + ' + ' + f2(xb) + '×' + f2(u[0]) +
        ' + ' + f2(yb) + '×' + f2(w[0]) + ' = ' + f2(P[0]),
        sn({ rows: rows(1), vec: [xb, yb, 1], res: null, formula: 'P.x = ' + f2(P[0]) }));
      push(st, [3, 5], 'P.y = O.y + xb·u.y + yb·v.y = ' + f2(oy) + ' + ' + f2(xb) + '×' + f2(u[1]) +
        ' + ' + f2(yb) + '×' + f2(w[1]) + ' = ' + f2(P[1]) + '，所以世界坐标 P = (' + f2(P[0]) + ', ' + f2(P[1]) + ')',
        sn({ P: P, rows: rows(1), vec: [xb, yb, 1], res: [P[0], P[1], 1], formula: 'P = (' + f2(P[0]) + ', ' + f2(P[1]) + ')' }));
      push(st, [3], '检验：等价的写法是齐次矩阵乘法 [P.x, P.y, 1]ᵀ = M·[xb, yb, 1]ᵀ，' +
        '展开就是 O + xb·u + yb·v，两种写法完全一样。',
        sn({ P: P, rows: rows(1), vec: [xb, yb, 1], res: [P[0], P[1], 1], formula: 'M·[xb, yb, 1]ᵀ = [' + f2(P[0]) + ', ' + f2(P[1]) + ', 1]ᵀ' }));

      push(st, [6], '反向换算：先求 M 的逆。因为 u、v 是正交单位向量，M 的旋转部分 R 满足 R⁻¹ = Rᵀ，' +
        '平移部分为 -Rᵀ·O；这里直接用伴随矩阵法算 3×3 的逆：M⁻¹ = ' + ms(Minv),
        sn({ P: P, rows: rows(2), hlI: [0, 0], formula: 'M⁻¹ = ' + ms(Minv) }));
      push(st, [6], 'M⁻¹ 的第 1 行是 (' + f2(Minv[0][0]) + ', ' + f2(Minv[0][1]) + ', ' + f2(Minv[0][2]) + ')：' +
        '前两个分量正好是 u（正交基下「投影到 u」就是点乘 u），常数项是 -O·u。',
        sn({ P: P, rows: rows(2), hlI: [0, 1], formula: '第 1 行 ≈ (u, -O·u)' }));
      push(st, [6], 'M⁻¹ 的第 2 行是 (' + f2(Minv[1][0]) + ', ' + f2(Minv[1][1]) + ', ' + f2(Minv[1][2]) + ') ≈ (v, -O·v)，' +
        '第三行仍是 (0, 0, 1)。',
        sn({ P: P, rows: rows(2), hlI: [1, 2], formula: '第 2 行 ≈ (v, -O·v)' }));

      var d = [P[0] - ox, P[1] - oy];
      push(st, [7], '把世界坐标减去原点：d = P - O = (' + f2(P[0]) + ' - ' + f2(ox) + ', ' + f2(P[1]) + ' - ' + f2(oy) +
        ') = (' + f2(d[0]) + ', ' + f2(d[1]) + ')，得到相对新原点的向量。',
        sn({ P: P, rows: rows(2), vec: [P[0], P[1], 1], res: null, formula: 'd = (' + f2(d[0]) + ', ' + f2(d[1]) + ')' }));
      var bx = u[0] * d[0] + u[1] * d[1];
      var by = w[0] * d[0] + w[1] * d[1];
      back = [bx, by];
      push(st, [8], '向基向量投影：xb = u·d = ' + f2(u[0]) + '×' + f2(d[0]) + ' + ' + f2(u[1]) + '×' + f2(d[1]) + ' = ' + f2(bx),
        sn({ P: P, back: back, rows: rows(2), hlI: [0, 0], vec: [P[0], P[1], 1], res: [bx, 0, 1], formula: 'xb = ' + f2(bx) }));
      push(st, [8], 'yb = v·d = ' + f2(w[0]) + '×' + f2(d[0]) + ' + ' + f2(w[1]) + '×' + f2(d[1]) + ' = ' + f2(by) +
        '，反算得到 (' + f2(bx) + ', ' + f2(by) + ')，与输入的局部坐标一致，换算正确。',
        sn({ P: P, back: back, rows: rows(2), hlI: [1, 0], vec: [P[0], P[1], 1], res: [bx, by, 1], formula: 'yb = ' + f2(by) }));
      push(st, [9], '完成：局部 → 世界用 M（乘一次矩阵），世界 → 局部用 M⁻¹（再乘一次）。' +
        '由于每一步都是固定次数的乘法，单次换算代价 O(1)；这也说明「换坐标系」本质就是左乘一个基向量矩阵（或其逆）。',
        sn({ P: P, back: back, rows: rows(-1), vec: [P[0], P[1], 1], res: [bx, by, 1], formula: 'M·M⁻¹ = I' }));
      return st;
    },
    render: function (kr, s) {
      kr.html('__defs', S.arrowDefs() + extraDefs());
      if (!s) { kr.html('__e', S.text(500, 300, '点击「开始演示」查看 2D 坐标系变换', 'vs')); kr.end(); return; }
      var V = view2({ cx: 380, cy: 250, sc: 44 });
      var o = { xmin: -6, xmax: 6, ymin: -4, ymax: 4 }, k;
      kr.html('__t', S.text(500, 26, s.title, 'vt'));
      kr.html('__st', S.text(500, 640, s.sub, 'vs'));

      var g = gridStr(V, o);
      // 新坐标系 B 的单位刻度网格（沿 u、v 方向）
      var OX = s.ox, OY = s.oy, ux = s.u[0], uy = s.u[1], vx = s.v[0], vy = s.v[1];
      for (k = -5; k <= 5; k++) {
        g += S.line(V.X(OX + k * ux - 5 * vx), V.Y(OY + k * uy - 5 * vy),
          V.X(OX + k * ux + 5 * vx), V.Y(OY + k * uy + 5 * vy), '',
          ' style="stroke:#9ec9f5;stroke-width:1;stroke-dasharray:3 5;opacity:.7"');
        g += S.line(V.X(OX - 5 * ux + k * vx), V.Y(OY - 5 * uy + k * vy),
          V.X(OX + 5 * ux + k * vx), V.Y(OY + 5 * uy + k * vy), '',
          ' style="stroke:#f0d98a;stroke-width:1;stroke-dasharray:3 5;opacity:.7"');
      }
      // 新坐标系的两条轴
      g += S.line(V.X(OX - 0.6 * ux), V.Y(OY - 0.6 * uy), V.X(OX + 5.2 * ux), V.Y(OY + 5.2 * uy), '',
        ' style="stroke:#1565a8;stroke-width:2.4" marker-end="url(#arrowB)"');
      g += S.line(V.X(OX - 0.6 * vx), V.Y(OY - 0.6 * vy), V.X(OX + 5.2 * vx), V.Y(OY + 5.2 * vy), '',
        ' style="stroke:#e6ad10;stroke-width:2.4" marker-end="url(#arrowG)"');
      g += S.text(V.X(OX + 5.2 * ux), V.Y(OY + 5.2 * uy) - 12, 'u', 'vs');
      g += S.text(V.X(OX + 5.2 * vx) + 6, V.Y(OY + 5.2 * vy) - 6, 'v', 'vs');
      // 原点标记
      g += S.circle(V.X(OX), V.Y(OY), 6, '', ' style="fill:#1565a8;stroke:#fff;stroke-width:2"');
      g += S.text(V.X(OX), V.Y(OY) - 20, 'O(' + f2(OX) + ',' + f2(OY) + ')', 'ptr');
      // 单位刻度点
      for (k = 1; k <= 4; k++) {
        g += S.circle(V.X(OX + k * ux), V.Y(OY + k * uy), 3, '', ' style="fill:#1565a8"');
        g += S.circle(V.X(OX + k * vx), V.Y(OY + k * vy), 3, '', ' style="fill:#e6ad10"');
      }
      // 目标点 P
      if (s.showP) {
        var px = s.P[0], py = s.P[1];
        g += S.line(V.X(OX), V.Y(OY), V.X(px), V.Y(py), '', ' style="stroke:#8d4fa0;stroke-width:1.8;stroke-dasharray:5 4"');
        g += S.line(V.X(OX + s.local[0] * ux), V.Y(OY + s.local[0] * uy), V.X(px), V.Y(py), '',
          ' style="stroke:#e6ad10;stroke-width:1.6"');
        g += S.circle(V.X(px), V.Y(py), 7, '', ' style="fill:#c48ad1;stroke:#7b3f8c;stroke-width:2"');
        g += S.text(V.X(px) + 46, V.Y(py) - 16, '世界 (' + f2(px) + ', ' + f2(py) + ')', 'vs');
        g += S.text(V.X(px) + 46, V.Y(py) + 4, '局部 (' + f2(s.local[0]) + ', ' + f2(s.local[1]) + ')', 'nd-label');
      }
      kr.html('__plane', g);
      kr.html('__panel', panelStr(706, 84, 260, s.rows, '同一·点的两套坐标'));
      if (s.formula) { kr.html('__f', S.text(500, 452, s.formula, 'vs')); }
      drawMat(kr, 'm0', s.mats[0], 150, 522, { cw: 58, ch: 32 });
      drawMat(kr, 'm1', s.mats[1], 400, 522, { cw: 58, ch: 32 });
      if (s.vec) { drawVec(kr, 'v0', '输入', s.vec, 660, 522, { cw: 52, ch: 32 }); }
      if (s.res) { drawVec(kr, 'v1', '输出', s.res, 742, 522, { cw: 52, ch: 32 }); }
      kr.html('__note', S.text(500, 664, 'M 的三列依次是基向量 u、v 与新原点 O；M⁻¹ 完成反向换算', 'tag'));
      kr.end();
    }
  });

})();
