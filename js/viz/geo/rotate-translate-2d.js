/* ============================================================
   几何算法 · 2D 旋转与平移矩阵（rotate-translate-2d）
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
      drawMat = H.drawMat, drawVec = H.drawVec, view2 = H.view2, gridStr = H.gridStr,
      polyStr = H.polyStr, panelStr = H.panelStr, extraDefs = H.extraDefs;

  DSV.register({
    id: 'rotate-translate-2d', name: '2D 旋转与平移矩阵', category: '几何算法',
    desc: '平移不是线性变换（它不保持原点），所以要升一维用齐次坐标表示：二维点 (x, y) 写成 (x, y, 1)，平移就变成 3×3 矩阵 T = [[1,0,tx],[0,1,ty],[0,0,1]] 的乘法。旋转同样升维成 R = [[cosθ,-sinθ,0],[sinθ,cosθ,0],[0,0,1]]，于是「先旋转后平移」可以合并成一个矩阵 M = T·R，顶点只做一次 3×3 矩阵 × 三维向量的乘法，代价 O(n)。',
    viewBox: '0 0 1000 700',
    code: [
      'rotateTranslate2D(P, θ, tx, ty):',
      '  R = [[cosθ,-sinθ,0], [sinθ,cosθ,0], [0,0,1]]   // 齐次旋转矩阵',
      '  T = [[1,0,tx], [0,1,ty], [0,0,1]]              // 齐次平移矩阵',
      '  for i = 0 to 2:',
      '    for j = 0 to 2:                              // M = T·R',
      '      M[i][j] = Σ(k=0..2) T[i][k]·R[k][j]',
      '  for t = 0 to n-1:',
      '    v = [x, y, 1]ᵀ                               // 齐次坐标：二维点写成 (x, y, 1)',
      '    v′ = M · v                                   // 一次矩阵乘法同时完成旋转与平移',
      '  return P′'
    ],
    inputs: [
      { key: 'theta', label: '旋转角 θ（度）', def: '45', hint: '逆时针为正' },
      { key: 'tx', label: '平移 tx', def: '2', hint: 'x 方向平移量' },
      { key: 'ty', label: '平移 ty', def: '1', hint: 'y 方向平移量' },
      { key: 'pts', label: '多边形顶点（x,y 交替）', def: '0,0, 3,0, 1.5,2.5', hint: '逗号分隔，至少 3 个点' }
    ],
    actions: [{ key: 'run', label: '开始演示', primary: true }],
    samples: [
      { label: '示例：旋转 45° 后平移 (2,1)', values: { theta: '45', tx: '2', ty: '1', pts: '0,0, 3,0, 1.5,2.5' } },
      { label: '示例：旋转 180° 后平移 (-3,2)', values: { theta: '180', tx: '-3', ty: '2', pts: '-1,-1, 1,-1, 1,1, -1,1' } },
      { label: '示例：只平移不旋转（θ=0）', values: { theta: '0', tx: '3', ty: '-2', pts: '0,0, 3,0, 1.5,2.5' } }
    ],
    random: function () {
      return {
        theta: String(15 * DSV.ri(-11, 11)),
        tx: String(DSV.ri(-4, 4)), ty: String(DSV.ri(-3, 3)),
        pts: '0,0, 3,0, 1.5,2.5'
      };
    },
    run: function (v) {
      var th = clamp(num(v.theta, 0), -720, 720);
      var tx = clamp(num(v.tx, 0), -10, 10), ty = clamp(num(v.ty, 0), -10, 10);
      var pts = parsePts(v.pts), n = pts.length, i, j, t;
      var rad = th * Math.PI / 180, c = Math.cos(rad), s = Math.sin(rad);
      var RM = [[c, -s, 0], [s, c, 0], [0, 0, 1]];
      var TM = [[1, 0, tx], [0, 1, ty], [0, 0, 1]];
      var M = matMul(TM, RM);        // 先旋转后平移
      var MT = matMul(RM, TM);       // 先平移后旋转（对比）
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
          title: '2D 旋转 + 平移（齐次坐标）：θ = ' + f2(th) + '°，t = (' + f2(tx) + ', ' + f2(ty) + ')',
          sub: '灰色虚线 = 原图；金色实线 = T·R（先旋转后平移）；红色虚线 = R·T（先平移后旋转）',
          pts: pts, out: outPts.slice(), hl: (o.hl == null ? -1 : o.hl), full: !!o.full,
          alt: alt ? alt.slice() : null,
          formula: o.formula || '',
          rows: o.rows || rows(o.hl == null ? -1 : o.hl),
          vec: o.vec || null, res: o.res || null,
          mats: [
            { label: '平移矩阵 T', M: TM, hl: o.hlT || null },
            { label: '旋转矩阵 R(θ)', M: RM, hl: o.hlR || null },
            { label: 'M = T·R（先旋转后平移）', M: M, hl: o.hlM || null }
          ]
        };
      }

      push(st, [0], '开始：多边形有 ' + n + ' 个顶点。平移不能写成 2×2 矩阵（它把原点也移动了），' +
        '所以引入齐次坐标：把二维点 (x, y) 写成 (x, y, 1)，第三分量恒为 1，' +
        '于是平移变成一次矩阵乘法。θ = ' + f2(th) + '°，t = (' + f2(tx) + ', ' + f2(ty) + ')。',
        sn({ formula: '齐次坐标：(x, y) → (x, y, 1)' }));

      push(st, [1], 'R 的左上 2×2 块就是普通旋转矩阵：R[0][0] = cosθ = ' + f2(c) + '，R[0][1] = -sinθ = ' + f2(-s) +
        '，R[1][0] = sinθ = ' + f2(s) + '，R[1][1] = cosθ = ' + f2(c),
        sn({ hlR: [0, 0], formula: 'R = ' + ms(RM) + '，左上块为 2D 旋转' }));
      push(st, [1], 'R 的第三列是 (0, 0, 1)ᵀ：旋转不动原点，也不改变齐次分量（第三行保证 (x, y, 1) 的 1 仍然是 1）',
        sn({ hlR: [1, 2], formula: 'R 的第三列 = (0, 0, 1)ᵀ' }));

      push(st, [2], 'T 的对角线是 1（不缩放），第三列放平移量：T[0][2] = tx = ' + f2(tx) + '，T[1][2] = ty = ' + f2(ty),
        sn({ hlT: [0, 2], formula: 'T = ' + ms(TM) }));
      push(st, [2], 'T 的第三行 (0, 0, 1) 保证齐次坐标的第三分量恒为 1 —— 这就是「平移也能用矩阵乘法表示」的关键',
        sn({ hlT: [2, 0], formula: 'T 的第三行 = (0, 0, 1)' }));

      for (i = 0; i < 3; i++) {
        for (j = 0; j < 3; j++) {
          var tm = terms(TM, RM, i, j);
          push(st, [3, 4, 5], 'M[' + i + '][' + j + '] = Σ(k=0..2) T[' + i + '][k]·R[k][' + j + '] = ' + tm.expr + ' = ' + f2(tm.val),
            sn({ hlM: [i, j], formula: 'M[' + i + '][' + j + '] = ' + tm.expr + ' = ' + f2(tm.val) }));
        }
      }
      push(st, [3, 4, 5], '复合矩阵 M = T·R = ' + ms(M) + '：左上角仍是旋转，第三列变成了平移后的位置，' +
        '一次乘法就能同时完成「旋转 + 平移」。',
        sn({ formula: 'M = T·R = ' + ms(M), sub: '第三步：用 M 变换每个顶点' }));

      for (t = 0; t < n; t++) {
        var p = pts[t];
        push(st, [6, 7], '取顶点 P' + t + ' = (' + f2(p[0]) + ', ' + f2(p[1]) + ')，写成齐次列向量 v = [' + f2(p[0]) + ', ' + f2(p[1]) + ', 1]ᵀ',
          sn({ hl: t, rows: rows(t), vec: [p[0], p[1], 1], res: null, formula: 'v = [' + f2(p[0]) + ', ' + f2(p[1]) + ', 1]ᵀ' }));
        var o3 = matVec(M, [p[0], p[1], 1]);
        outPts[t] = [o3[0], o3[1]];
        push(st, [8], 'v′ = M·v：x′ = ' + f2(o3[0]) + '，y′ = ' + f2(o3[1]) + '，第三分量 = ' + f2(o3[2]) +
          '（仍为 1，说明结果还是合法的二维点）。P' + t + '：(' + f2(p[0]) + ', ' + f2(p[1]) + ') → (' + f2(o3[0]) + ', ' + f2(o3[1]) + ')',
          sn({ hl: t, rows: rows(t), vec: [p[0], p[1], 1], res: o3, formula: 'v′ = M·v = [' + f2(o3[0]) + ', ' + f2(o3[1]) + ', ' + f2(o3[2]) + ']ᵀ' }));
      }

      alt = [];
      for (t = 0; t < n; t++) { alt.push(matVec(MT, pts[t]).slice(0, 2)); }
      push(st, [3, 4, 5], '顺序问题：若先平移后旋转，复合矩阵是 R·T = ' + ms(MT) + '，' +
        '它的第三列是「被旋转过的平移量」(' + f2(MT[0][2]) + ', ' + f2(MT[1][2]) + ')，与 T·R 的 (' + f2(M[0][2]) + ', ' + f2(M[1][2]) + ') 不同。',
        sn({ full: true, hlM: [0, 2], rows: rows(-1), formula: 'R·T = ' + ms(MT) + ' ≠ T·R' }));
      push(st, [8], '画面中红色虚线是「先平移后旋转」的结果：图形整体转到了别的位置，而金色实线（先旋转后平移）只是绕自身旋转后再整体挪动。',
        sn({ full: true, rows: rows(-1), sub: '红色虚线 = R·T 的结果' }));
      push(st, [9], '完成：' + n + ' 个顶点各一次 3×3 矩阵 × 三维向量（9 次乘法 + 6 次加法），代价 O(n)；' +
        '齐次坐标让旋转、缩放、平移、乃至透视投影都能统一成矩阵乘法，是计算机图形学的基础工具。',
        sn({ full: true, rows: rows(-1), formula: 'M = T·R = ' + ms(M) }));
      return st;
    },
    render: function (kr, s) {
      kr.html('__defs', S.arrowDefs() + extraDefs());
      if (!s) { kr.html('__e', S.text(500, 300, '点击「开始演示」查看 2D 旋转与平移（齐次坐标）', 'vs')); kr.end(); return; }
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
      drawMat(kr, 'm0', s.mats[0], 60, 522, { cw: 58, ch: 32 });
      drawMat(kr, 'm1', s.mats[1], 280, 522, { cw: 58, ch: 32 });
      drawMat(kr, 'm2', s.mats[2], 500, 522, { cw: 58, ch: 32 });
      if (s.vec) { drawVec(kr, 'v0', '齐次列向量 v', s.vec, 720, 522, { cw: 52, ch: 32 }); }
      if (s.res) { drawVec(kr, 'v1', '结果 v′ = M·v', s.res, 800, 522, { cw: 52, ch: 32 }); }
      kr.html('__note', S.text(500, 664, '齐次坐标把二维点写成 (x, y, 1)，第三行 (0,0,1) 保证第三分量不变', 'tag'));
      kr.end();
    }
  });

})();
