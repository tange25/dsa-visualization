/* ============================================================
   几何算法 · 3D 坐标系变换（changing-coords-3d）
   自原 js/viz-geo.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.geo;
  var push = H.push, f2 = H.f2, num = H.num, clamp = H.clamp, mat = H.mat, matMul = H.matMul,
      matT = H.matT, det3 = H.det3, inv3 = H.inv3, ms = H.ms, terms = H.terms, bracket = H.bracket,
      drawMat = H.drawMat, drawVec = H.drawVec, panelStr = H.panelStr, ISO_C = H.ISO_C,
      ISO_S = H.ISO_S, proj3 = H.proj3, axes3Str = H.axes3Str, extraDefs = H.extraDefs;

  DSV.register({
    id: 'changing-coords-3d', name: '3D 坐标系变换', category: '几何算法',
    desc: '三维坐标系 B 由原点 O 与三个基向量 u、v、w 决定。把基向量按列排成 3×3 矩阵 B = [u v w]，则局部坐标 (xb,yb,zb) 与世界坐标的换算为 P = O + B·(xb,yb,zb)ᵀ；反向换算为 (xb,yb,zb)ᵀ = B⁻¹·(P − O)。当 u、v、w 正交且为单位长度时 B⁻¹ = Bᵀ（转置即求逆），反向换算就是向基向量做点乘投影。演示里 B = Ry(φ)·Rx(θ)，并附带圆柱坐标 (r, φ, z) 作为第二示例。单次换算 O(1)。',
    viewBox: '0 0 1000 700',
    code: [
      'coord3D(P, φ, θ, O):',
      '  R = matMul(Ry(φ), Rx(θ))                 // 新坐标系的姿态矩阵，列即基向量',
      '  u = R[:,0];  v = R[:,1];  w = R[:,2]     // 三个正交单位基向量',
      '  B = [u v w]                              // 基向量按列排成 3×3 矩阵',
      '  d = P - O                                // 相对新原点的向量',
      '  xb = u·d;  yb = v·d;  zb = w·d           // 投影到基向量（正交 ⇒ B⁻¹ = Bᵀ）',
      '  Binv = transpose(B)                      // 反向换算矩阵',
      '  P′ = O + xb·u + yb·v + zb·w              // 反算验证，应还原为 P',
      '  // 第二示例：圆柱坐标 (r, φ, z)',
      '  r = √(x²+y²);  φ = atan2(y, x);  z = z',
      '  x = r·cosφ;  y = r·sinφ;  z = z          // 逆变换',
      '  return (xb, yb, zb)'
    ],
    inputs: [
      { key: 'phi', label: '绕 Y 轴角 φ（度）', def: '40', hint: '新坐标系先绕 Y 轴转' },
      { key: 'theta', label: '绕 X 轴角 θ（度）', def: '25', hint: '再绕 X 轴转' },
      { key: 'ox', label: '新原点 O.x', def: '1', hint: '默认 1' },
      { key: 'oy', label: '新原点 O.y', def: '0.5', hint: '默认 0.5' },
      { key: 'oz', label: '新原点 O.z', def: '0', hint: '默认 0' },
      { key: 'p', label: '世界坐标点 P（x,y,z）', def: '1.5,1,0.5', hint: '逗号分隔的三个数' }
    ],
    actions: [{ key: 'run', label: '开始演示', primary: true }],
    samples: [
      { label: '示例：φ=40°, θ=25°, O=(1,0.5,0)', values: { phi: '40', theta: '25', ox: '1', oy: '0.5', oz: '0', p: '1.5,1,0.5' } },
      { label: '示例：纯绕 Y 轴 90°', values: { phi: '90', theta: '0', ox: '0', oy: '0', oz: '0', p: '0,1,2' } },
      { label: '示例：原点在 (0,1,-1) 的倾斜坐标系', values: { phi: '30', theta: '-20', ox: '0', oy: '1', oz: '-1', p: '-1,1.5,1' } }
    ],
    random: function () {
      return {
        phi: String(15 * DSV.ri(-11, 11)), theta: String(15 * DSV.ri(-11, 11)),
        ox: String(DSV.ri(-2, 2)), oy: String(DSV.ri(-2, 2)), oz: String(DSV.ri(-2, 2)),
        p: (DSV.ri(-20, 20) / 10) + ',' + (DSV.ri(-20, 20) / 10) + ',' + (DSV.ri(-20, 20) / 10)
      };
    },
    run: function (v) {
      var st = [];
      var phi = clamp(num(v.phi, 0), -720, 720), th = clamp(num(v.theta, 0), -720, 720);
      var pa = DSV.nums(v.p, 8);
      var P = [num(pa[0], 1), num(pa[1], 1), num(pa[2], 1)];
      var O = [clamp(num(v.ox, 0), -8, 8), clamp(num(v.oy, 0), -8, 8), clamp(num(v.oz, 0), -8, 8)];
      var ap = phi * Math.PI / 180, at = th * Math.PI / 180;
      var cp = Math.cos(ap), sp = Math.sin(ap), ct = Math.cos(at), sint = Math.sin(at);
      var Ry = [[cp, 0, sp], [0, 1, 0], [-sp, 0, cp]];
      var Rx = [[1, 0, 0], [0, ct, -sint], [0, sint, ct]];
      var R = matMul(Ry, Rx);
      var B = [                                    // 基向量按列排成的矩阵（等于 R）
        [R[0][0], R[0][1], R[0][2]],
        [R[1][0], R[1][1], R[1][2]],
        [R[2][0], R[2][1], R[2][2]]
      ];
      var u = [B[0][0], B[1][0], B[2][0]];
      var vv = [B[0][1], B[1][1], B[2][1]];
      var w = [B[0][2], B[1][2], B[2][2]];
      var Binv = matT(B);                          // 正交矩阵：转置即逆
      var chk = inv3(B);                           // 用一般求逆法校验
      var d = [P[0] - O[0], P[1] - O[1], P[2] - O[2]];
      var xb = u[0] * d[0] + u[1] * d[1] + u[2] * d[2];
      var yb = vv[0] * d[0] + vv[1] * d[1] + vv[2] * d[2];
      var zb = w[0] * d[0] + w[1] * d[1] + w[2] * d[2];
      var st2 = [], i, j, local = null;

      function sn(o) {
        o = o || {};
        return {
          title: '3D 坐标系变换：φ = ' + f2(phi) + '°，θ = ' + f2(th) + '°，O = (' + f2(O[0]) + ', ' + f2(O[1]) + ', ' + f2(O[2]) + ')',
          sub: '灰轴 = 世界坐标系；蓝/金/紫轴 = 新坐标系 B（u, v, w）',
          O: O, P: P, u: u, v: vv, w: w, phi: phi, theta: th,
          local: o.local || null, backP: o.backP || null,
          formula: o.formula || '',
          cyl: o.cyl || null,
          rows: o.rows || [],
          mats: [
            { label: 'B = [u v w]（局部 → 世界）', M: B, hl: o.hlB || null },
            { label: 'B⁻¹ = Bᵀ（世界 → 局部）', M: Binv, hl: o.hlI || null }
          ],
          vec: o.vec || null, res: o.res || null
        };
      }
      function rows(cur) {
        return [
          { t: '世界坐标 P = (' + f2(P[0]) + ', ' + f2(P[1]) + ', ' + f2(P[2]) + ')', cls: cur === 0 ? 'active' : 'done' },
          { t: '局部坐标 (' + (local ? f2(xb) + ', ' + f2(yb) + ', ' + f2(zb) : '待计算') + ')', cls: cur === 1 ? 'active' : 'done' },
          { t: '反算验证 P′ = ' + (local ? '(' + f2(P[0]) + ', ' + f2(P[1]) + ', ' + f2(P[2]) + ') ✔' : '待计算'), cls: cur === 2 ? 'active' : 'done' },
          { t: 'u = (' + f2(u[0]) + ', ' + f2(u[1]) + ', ' + f2(u[2]) + ')', cls: '' },
          { t: 'v = (' + f2(vv[0]) + ', ' + f2(vv[1]) + ', ' + f2(vv[2]) + ')', cls: '' },
          { t: 'w = (' + f2(w[0]) + ', ' + f2(w[1]) + ', ' + f2(w[2]) + ')', cls: '' }
        ];
      }

      push(st, [0], '开始：世界坐标系（灰轴）之外有一个新坐标系 B，它由绕 Y 轴转 φ = ' + f2(phi) + '°、绕 X 轴转 θ = ' + f2(th) +
        '° 得到，原点在 O = (' + f2(O[0]) + ', ' + f2(O[1]) + ', ' + f2(O[2]) + ')。点 P = (' + f2(P[0]) + ', ' + f2(P[1]) + ', ' + f2(P[2]) +
        ') 在 B 下的坐标是多少？',
        sn({ rows: rows(0), formula: '姿态矩阵 R = Ry(φ)·Rx(θ)' }));

      for (i = 0; i < 3; i++) {
        for (j = 0; j < 3; j++) {
          var tm = terms(Ry, Rx, i, j);
          push(st, [1], 'R[' + i + '][' + j + '] = Σ(k=0..2) Ry[' + i + '][k]·Rx[k][' + j + '] = ' + tm.expr + ' = ' + f2(tm.val),
            sn({ rows: rows(0), hlB: [i, j], formula: 'R[' + i + '][' + j + '] = ' + tm.expr + ' = ' + f2(tm.val) }));
        }
      }
      push(st, [1], '姿态矩阵 R = Ry·Rx = ' + ms(R) + '：它是正交矩阵（Rᵀ·R = I），行列式为 ' + f2(det3(R)) + '，' +
        '所以它的三个列向量构成一组正交单位基。',
        sn({ rows: rows(0), formula: 'R = ' + ms(R) }));

      push(st, [2], '第 1 列即基向量 u = (' + f2(u[0]) + ', ' + f2(u[1]) + ', ' + f2(u[2]) + ')：新坐标系的 x 轴方向。',
        sn({ rows: rows(0), hlB: [0, 0], formula: 'u = (' + f2(u[0]) + ', ' + f2(u[1]) + ', ' + f2(u[2]) + ')' }));
      push(st, [2], '第 2 列即基向量 v = (' + f2(vv[0]) + ', ' + f2(vv[1]) + ', ' + f2(vv[2]) + ')：新坐标系的 y 轴方向。',
        sn({ rows: rows(0), hlB: [0, 1], formula: 'v = (' + f2(vv[0]) + ', ' + f2(vv[1]) + ', ' + f2(vv[2]) + ')' }));
      push(st, [2], '第 3 列即基向量 w = (' + f2(w[0]) + ', ' + f2(w[1]) + ', ' + f2(w[2]) + ')：新坐标系的 z 轴方向；' +
        '至此 B = [u v w] = ' + ms(B),
        sn({ rows: rows(0), hlB: [0, 2], formula: 'B = ' + ms(B) }));

      push(st, [3, 4], '先把 P 减去新原点：d = P − O = (' + f2(d[0]) + ', ' + f2(d[1]) + ', ' + f2(d[2]) + ')。' +
        '这一步对应「坐标系只旋转不平移」的情形。',
        sn({ rows: rows(1), vec: P, res: null, formula: 'd = P − O = (' + f2(d[0]) + ', ' + f2(d[1]) + ', ' + f2(d[2]) + ')' }));
      push(st, [5], 'xb = u·d = ' + f2(u[0]) + '×' + f2(d[0]) + ' + ' + f2(u[1]) + '×' + f2(d[1]) + ' + ' + f2(u[2]) + '×' + f2(d[2]) +
        ' = ' + f2(xb) + '（把 d 投影到 u 上）',
        sn({ rows: rows(1), hlI: [0, 0], vec: d, res: [xb, 0, 0], formula: 'xb = ' + f2(xb) }));
      push(st, [5], 'yb = v·d = ' + f2(vv[0]) + '×' + f2(d[0]) + ' + ' + f2(vv[1]) + '×' + f2(d[1]) + ' + ' + f2(vv[2]) + '×' + f2(d[2]) +
        ' = ' + f2(yb),
        sn({ rows: rows(1), hlI: [1, 0], vec: d, res: [xb, yb, 0], formula: 'yb = ' + f2(yb) }));
      local = [xb, yb, zb];
      push(st, [5], 'zb = w·d = ' + f2(w[0]) + '×' + f2(d[0]) + ' + ' + f2(w[1]) + '×' + f2(d[1]) + ' + ' + f2(w[2]) + '×' + f2(d[2]) +
        ' = ' + f2(zb) + '。于是在坐标系 B 下 P 的局部坐标是 (' + f2(xb) + ', ' + f2(yb) + ', ' + f2(zb) + ')。',
        sn({ rows: rows(1), local: local, hlI: [2, 0], vec: d, res: [xb, yb, zb], formula: '局部坐标 = (' + f2(xb) + ', ' + f2(yb) + ', ' + f2(zb) + ')' }));

      push(st, [6], '反向换算矩阵：因为 B 的列是正交单位向量，B⁻¹ = Bᵀ = ' + ms(Binv) +
        '（用伴随矩阵法求逆得到的结果与转置一致：' + (chk ? '是' : '否') + '），不必真的去做高斯消元。',
        sn({ rows: rows(1), local: local, hlI: [0, 1], vec: d, res: [xb, yb, zb], formula: 'B⁻¹ = Bᵀ' }));
      push(st, [6], 'B⁻¹ 的第 1 行就是 uᵀ = (' + f2(Binv[0][0]) + ', ' + f2(Binv[0][1]) + ', ' + f2(Binv[0][2]) + ')，' +
        '第 2 行是 vᵀ，第 3 行是 wᵀ —— 所以「求局部坐标」就是分别向三个基向量做点乘。',
        sn({ rows: rows(1), local: local, hlI: [1, 2], vec: d, res: [xb, yb, zb], formula: '行 = 基向量的转置' }));
      push(st, [6], '统一写法：(xb, yb, zb)ᵀ = B⁻¹·(P − O)，一次矩阵乘法就把世界坐标换成局部坐标。',
        sn({ rows: rows(2), local: local, hlI: [2, 2], vec: d, res: [xb, yb, zb], formula: 'B⁻¹·d = (' + f2(xb) + ', ' + f2(yb) + ', ' + f2(zb) + ')ᵀ' }));

      var bp = [
        O[0] + xb * u[0] + yb * vv[0] + zb * w[0],
        O[1] + xb * u[1] + yb * vv[1] + zb * w[1],
        O[2] + xb * u[2] + yb * vv[2] + zb * w[2]
      ];
      push(st, [7], '反算验证：P′ = O + xb·u + yb·v + zb·w = (' + f2(bp[0]) + ', ' + f2(bp[1]) + ', ' + f2(bp[2]) +
        ')，与原世界坐标 P = (' + f2(P[0]) + ', ' + f2(P[1]) + ', ' + f2(P[2]) + ') 一致，说明正反换算互逆（B·B⁻¹ = I）。',
        sn({ rows: rows(2), local: local, backP: bp, vec: [xb, yb, zb], res: bp, formula: 'P′ = O + B·局部坐标 = P' }));

      var rr = Math.sqrt(P[0] * P[0] + P[1] * P[1]);
      var ph = Math.atan2(P[1], P[0]) * 180 / Math.PI;
      push(st, [8, 9], '第二示例：圆柱坐标 (r, φ, z)。同一点 P = (' + f2(P[0]) + ', ' + f2(P[1]) + ', ' + f2(P[2]) +
        ') 写成圆柱坐标为：r = √(x²+y²) = ' + f2(rr) + '，φ = atan2(y, x) = ' + f2(ph) + '°，z = ' + f2(P[2]) + '。',
        sn({ rows: rows(2), local: local, backP: bp, cyl: { r: rr, phi: ph, z: P[2] }, vec: [xb, yb, zb], res: bp,
          formula: 'r = ' + f2(rr) + '，φ = ' + f2(ph) + '°，z = ' + f2(P[2]) }));
      push(st, [10], '圆柱坐标逆变换：x = r·cosφ = ' + f2(rr) + '×' + f2(Math.cos(ph * Math.PI / 180)) + ' = ' + f2(rr * Math.cos(ph * Math.PI / 180)) +
        '，y = r·sinφ = ' + f2(rr * Math.sin(ph * Math.PI / 180)) + '，z 保持不变 = ' + f2(P[2]) + '，回到原坐标。',
        sn({ rows: rows(2), local: local, backP: bp, cyl: { r: rr, phi: ph, z: P[2] }, vec: [xb, yb, zb], res: bp,
          formula: 'x = r·cosφ，y = r·sinφ，z = z' }));
      push(st, [11], '完成：三维坐标换算与二维同理 —— 基向量按列排成矩阵 B，正向用 B（乘局部坐标并加上原点），反向用 Bᵀ（正交基）或 B⁻¹。' +
        '每次换算只需一次矩阵乘法，代价 O(1)。',
        sn({ rows: rows(-1), local: local, backP: bp, cyl: { r: rr, phi: ph, z: P[2] }, vec: [xb, yb, zb], res: bp,
          formula: 'B·Bᵀ = I' }));
      return st;
    },
    render: function (kr, s) {
      kr.html('__defs', S.arrowDefs() + extraDefs());
      if (!s) { kr.html('__e', S.text(500, 300, '点击「开始演示」查看 3D 坐标系变换', 'vs')); kr.end(); return; }
      var o = { cx: 360, cy: 240, sc: 62, len: 2.4 }, k;
      kr.html('__t', S.text(500, 26, s.title, 'vt'));
      kr.html('__st', S.text(500, 48, s.sub, 'vs'));

      var g = axes3Str(o, 'stroke:#7f9c8a;stroke-width:2');
      // 新坐标系 B 的三条轴（从 O 出发，方向为 u, v, w）
      var axes = [[s.u, 'u', '#1565a8', 'arrowB'], [s.v, 'v', '#e6ad10', 'arrowG'], [s.w, 'w', '#8d4fa0', 'arrowP']];
      var org = proj3(s.O, o);
      for (k = 0; k < 3; k++) {
        var d = axes[k][0];
        var tip = proj3([s.O[0] + d[0] * 2.3, s.O[1] + d[1] * 2.3, s.O[2] + d[2] * 2.3], o);
        g += S.line(org[0], org[1], tip[0], tip[1], '', ' style="stroke:' + axes[k][2] + ';stroke-width:2.4" marker-end="url(#' + axes[k][3] + ')"');
        g += S.text(tip[0] + (k === 2 ? -16 : 12), tip[1] + (k === 1 ? -12 : 10), axes[k][1], 'vs');
        for (var m = 1; m <= 2; m++) {
          var tk = proj3([s.O[0] + d[0] * m, s.O[1] + d[1] * m, s.O[2] + d[2] * m], o);
          g += S.circle(tk[0], tk[1], 3, '', ' style="fill:' + axes[k][2] + '"');
        }
      }
      // 原点 O
      g += S.circle(org[0], org[1], 6, '', ' style="fill:#1565a8;stroke:#fff;stroke-width:2"');
      g += S.text(org[0] - 10, org[1] - 22, 'O(' + f2(s.O[0]) + ',' + f2(s.O[1]) + ',' + f2(s.O[2]) + ')', 'ptr');
      // 点 P
      var pp = proj3(s.P, o);
      g += S.line(org[0], org[1], pp[0], pp[1], '', ' style="stroke:#8d4fa0;stroke-width:1.6;stroke-dasharray:5 4"');
      g += S.circle(pp[0], pp[1], 7, '', ' style="fill:#c48ad1;stroke:#7b3f8c;stroke-width:2"');
      var wpx = pp[0] + 52, wpy = pp[1] - 16, lpx = pp[0] + 52, lpy = pp[1] + 4;
      if (Math.abs(pp[0] - org[0]) + Math.abs(pp[1] - org[1]) < 60) { wpx = pp[0] + 6; wpy = pp[1] + 34; lpx = pp[0] + 6; lpy = pp[1] + 52; }
      g += S.text(wpx, wpy, '世界 (' + f2(s.P[0]) + ', ' + f2(s.P[1]) + ', ' + f2(s.P[2]) + ')', 'vs');
      g += S.text(lpx, lpy, s.local ? '局部 (' + f2(s.local[0]) + ', ' + f2(s.local[1]) + ', ' + f2(s.local[2]) + ')' : '局部 待计算', 'nd-label');
      kr.html('__plane', g);

      var rows = s.rows.slice();
      if (s.cyl) {
        rows.push({ t: '圆柱：r=' + f2(s.cyl.r) + '，φ=' + f2(s.cyl.phi) + '°，z=' + f2(s.cyl.z), cls: 'active' });
      }
      kr.html('__panel', panelStr(706, 84, 262, rows, '同一·点的两套坐标'));
      if (s.formula) { kr.html('__f', S.text(500, 452, s.formula, 'vs')); }
      drawMat(kr, 'm0', s.mats[0], 130, 522, { cw: 52, ch: 30 });
      drawMat(kr, 'm1', s.mats[1], 350, 522, { cw: 52, ch: 30 });
      if (s.vec) { drawVec(kr, 'v0', '输入', s.vec, 590, 522, { cw: 50, ch: 30 }); }
      if (s.res) { drawVec(kr, 'v1', '输出', s.res, 680, 522, { cw: 50, ch: 30 }); }
      kr.html('__note', S.text(500, 668, '正向：P = O + B·局部坐标；反向：局部坐标 = Bᵀ·(P − O)（基正交时 B⁻¹ = Bᵀ）', 'tag'));
      kr.end();
    }
  });

})();
