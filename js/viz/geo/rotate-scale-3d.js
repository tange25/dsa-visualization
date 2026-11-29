/* ============================================================
   几何算法 · 3D 旋转与缩放矩阵（rotate-scale-3d）
   自原 js/viz-geo.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.geo;
  var push = H.push, f2 = H.f2, num = H.num, clamp = H.clamp, mat = H.mat, matMul = H.matMul,
      matVec = H.matVec, ms = H.ms, terms = H.terms, bracket = H.bracket, drawMat = H.drawMat,
      drawVec = H.drawVec, panelStr = H.panelStr, ISO_C = H.ISO_C, ISO_S = H.ISO_S, proj3 = H.proj3,
      axes3Str = H.axes3Str, CUBE_V = H.CUBE_V, CUBE_E = H.CUBE_E, extraDefs = H.extraDefs;

  /* ---------------- 本主题私有助手 ---------------- */
  function cubeStr(vts, o, style) {
    var s = '', k, a, b;
    for (k = 0; k < CUBE_E.length; k++) {
      a = proj3(vts[CUBE_E[k][0]], o);
      b = proj3(vts[CUBE_E[k][1]], o);
      s += S.line(a[0], a[1], b[0], b[1], '', ' style="' + style + '"');
    }
    return s;
  }

  DSV.register({
    id: 'rotate-scale-3d', name: '3D 旋转与缩放矩阵', category: '几何算法',
    desc: '三维旋转用 3×3 正交矩阵表示：绕 X 轴 Rx、绕 Y 轴 Ry、绕 Z 轴 Rz（绕 Z 轴时 z 不变，退化成二维旋转），均匀缩放为 S = s·I₃。组合旋转就是矩阵连乘 M = Rz·Ry·Rx·S（右乘先作用），再把 M 作用到每个顶点 v′ = M·v。画面使用等轴测投影把三维画到二维：x′ = cx + s·(x−z)·cos30°，y′ = cy + s·((x+z)·sin30° − 0.92·y)。n 个顶点的变换代价 O(n)。',
    viewBox: '0 0 1000 700',
    code: [
      'rotateScale3D(V, θx, θy, θz, s):',
      '  S = s · I₃                                       // 均匀缩放矩阵',
      '  Rx = [[1,0,0],[0,cx,-sx],[0,sx,cx]]              // 绕 X 轴旋转',
      '  Ry = [[cy,0,sy],[0,1,0],[-sy,0,cy]]              // 绕 Y 轴旋转',
      '  Rz = [[cz,-sz,0],[sz,cz,0],[0,0,1]]              // 绕 Z 轴旋转',
      '  A = matMul(Ry, Rx)                               // A[i][j] = Σ Ry[i][k]·Rx[k][j]',
      '  B = matMul(Rz, A);  M = matMul(B, S)             // 组合旋转 + 缩放',
      '  for t = 0 to n-1:',
      '    V′[t] = matVec(M, V[t])                        // 3×3 矩阵 × 三维向量',
      '  return V′'
    ],
    inputs: [
      { key: 'rx', label: '绕 X 轴角 θx（度）', def: '30', hint: '右手系，逆时针为正' },
      { key: 'ry', label: '绕 Y 轴角 θy（度）', def: '0', hint: '右手系' },
      { key: 'rz', label: '绕 Z 轴角 θz（度）', def: '45', hint: '绕 Z 轴等价于 2D 旋转' },
      { key: 's', label: '缩放因子 s', def: '1.2', hint: '三个方向同时缩放' }
    ],
    actions: [{ key: 'run', label: '开始演示', primary: true }],
    samples: [
      { label: '示例：绕 Z 轴 45° + 放大 1.2', values: { rx: '0', ry: '0', rz: '45', s: '1.2' } },
      { label: '示例：绕 X 轴 30°（顶面可见）', values: { rx: '30', ry: '0', rz: '0', s: '1' } },
      { label: '示例：绕 Y 轴 60° + 缩小 0.7', values: { rx: '0', ry: '60', rz: '0', s: '0.7' } },
      { label: '示例：三轴组合旋转', values: { rx: '30', ry: '45', rz: '20', s: '1.1' } }
    ],
    random: function () {
      return {
        rx: String(15 * DSV.ri(-11, 11)), ry: String(15 * DSV.ri(-11, 11)), rz: String(15 * DSV.ri(-11, 11)),
        s: (DSV.ri(6, 16) / 10).toFixed(1)
      };
    },
    run: function (v) {
      var rx = clamp(num(v.rx, 0), -720, 720), ry = clamp(num(v.ry, 0), -720, 720), rz = clamp(num(v.rz, 0), -720, 720);
      var sc = clamp(num(v.s, 1), -3, 3);
      var ax = rx * Math.PI / 180, ay = ry * Math.PI / 180, az = rz * Math.PI / 180;
      var cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
      var SM = [[sc, 0, 0], [0, sc, 0], [0, 0, sc]];
      var Rx = [[1, 0, 0], [0, cx, -sx], [0, sx, cx]];
      var Ry = [[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]];
      var Rz = [[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]];
      var A = matMul(Ry, Rx), B = matMul(Rz, A), M = matMul(B, SM);
      var n = CUBE_V.length, st = [], t, i, j;
      var outV = [];
      for (t = 0; t < n; t++) { outV.push(null); }

      function rows(cur) {
        var r = [];
        for (var k = 0; k < n; k++) {
          var p = CUBE_V[k], q = outV[k];
          r.push({
            t: 'V' + k + ' (' + p[0] + ',' + p[1] + ',' + p[2] + ') → ' + (q ? '(' + f2(q[0]) + ',' + f2(q[1]) + ',' + f2(q[2]) + ')' : '待计算'),
            cls: k === cur ? 'active' : (q ? 'done' : '')
          });
        }
        return r;
      }
      function sn(o) {
        o = o || {};
        return {
          title: '3D 旋转与缩放：θx = ' + f2(rx) + '°，θy = ' + f2(ry) + '°，θz = ' + f2(rz) + '°，s = ' + f2(sc),
          sub: '灰色虚线立方体 = 原始；金色实线 = 变换后（等轴测投影）',
          src: CUBE_V, out: outV.slice(), hl: (o.hl == null ? -1 : o.hl), full: !!o.full,
          formula: o.formula || '', rows: o.rows || rows(o.hl == null ? -1 : o.hl),
          vec: o.vec || null, res: o.res || null,
          mats: o.mats || [
            { label: 'A = Ry·Rx', M: A, hl: null },
            { label: 'B = Rz·A', M: B, hl: null },
            { label: 'M = B·S', M: M, hl: null }
          ]
        };
      }

      push(st, [0], '开始：立方体 8 个顶点 V0…V7 = (±1, ±1, ±1)，12 条棱。目标是把「缩放 + 绕 X/Y/Z 组合旋转」合成一个 3×3 矩阵 M，' +
        '再逐顶点计算 v′ = M·v。画面用等轴测投影把三维画到二维。',
        sn({ formula: 'M = Rz·Ry·Rx·S（右乘先作用：先缩放，再依次绕 X、Y、Z 旋转）' }));

      push(st, [1], '均匀缩放矩阵 S = s·I₃ = ' + ms(SM) + '：三个方向同乘 ' + f2(sc) + '，对角线全为 s，其余为 0。',
        sn({ mats: [{ label: 'S = s·I₃', M: SM, hl: [0, 0] }, { label: 'A = Ry·Rx', M: A, hl: null }, { label: 'M = B·S', M: M, hl: null }],
          formula: 'S = ' + ms(SM) }));
      push(st, [2], '绕 X 轴旋转：x 坐标不动，yz 平面内做二维旋转，Rx = ' + ms(Rx) + '（cosθx = ' + f2(cx) + '，sinθx = ' + f2(sx) + '）。',
        sn({ mats: [{ label: 'Rx（绕 X 轴）', M: Rx, hl: [1, 1] }, { label: 'A = Ry·Rx', M: A, hl: null }, { label: 'M = B·S', M: M, hl: null }],
          formula: 'Rx = ' + ms(Rx) }));
      push(st, [3], '绕 Y 轴旋转：y 坐标不动，zx 平面内旋转，注意 sin 的符号位置与绕 X 不同：Ry = ' + ms(Ry) +
        '（cosθy = ' + f2(cy) + '，sinθy = ' + f2(sy) + '）。',
        sn({ mats: [{ label: 'Ry（绕 Y 轴）', M: Ry, hl: [0, 2] }, { label: 'A = Ry·Rx', M: A, hl: null }, { label: 'M = B·S', M: M, hl: null }],
          formula: 'Ry = ' + ms(Ry) }));
      push(st, [4], '绕 Z 轴旋转：z 坐标不动，xy 平面内旋转，退化成二维旋转：Rz = ' + ms(Rz) +
        '（cosθz = ' + f2(cz) + '，sinθz = ' + f2(sz) + '）。',
        sn({ mats: [{ label: 'Rz（绕 Z 轴）', M: Rz, hl: [0, 1] }, { label: 'A = Ry·Rx', M: A, hl: null }, { label: 'M = B·S', M: M, hl: null }],
          formula: 'Rz = ' + ms(Rz) }));

      for (i = 0; i < 3; i++) {
        for (j = 0; j < 3; j++) {
          var tm = terms(Ry, Rx, i, j);
          push(st, [5], 'A[' + i + '][' + j + '] = Σ(k=0..2) Ry[' + i + '][k]·Rx[k][' + j + '] = ' + tm.expr + ' = ' + f2(tm.val),
            sn({
              mats: [
                { label: 'Ry', M: Ry, hl: null },
                { label: 'Rx', M: Rx, hl: null },
                { label: 'A = Ry·Rx', M: A, hl: [i, j] }
              ], formula: 'A[' + i + '][' + j + '] = ' + tm.expr + ' = ' + f2(tm.val)
            }));
        }
      }
      push(st, [5], 'A = Ry·Rx = ' + ms(A) + '：把绕 X 与绕 Y 的两次旋转合并成一个矩阵（先绕 X，再绕 Y）。',
        sn({ mats: [{ label: 'A = Ry·Rx', M: A, hl: null }, { label: 'Rz', M: Rz, hl: null }, { label: 'M = B·S', M: M, hl: null }],
          formula: 'A = ' + ms(A) }));
      push(st, [6], '再左乘 Rz 得到 B = Rz·A = ' + ms(B) + '（逐元素的算法与上面相同，这里直接给出结果）。',
        sn({ mats: [{ label: 'A = Ry·Rx', M: A, hl: null }, { label: 'B = Rz·A', M: B, hl: [0, 0] }, { label: 'M = B·S', M: M, hl: null }],
          formula: 'B = Rz·A = ' + ms(B) }));
      push(st, [6], '最后乘上缩放：M = B·S = ' + ms(M) + '。因为 S = s·I₃，这等价于把 B 的每个元素乘以 ' + f2(sc) +
        '；矩阵的行列式 = s³ = ' + f2(sc * sc * sc) + '，即体积放大倍数。',
        sn({ mats: [{ label: 'B = Rz·A', M: B, hl: null }, { label: 'S = s·I₃', M: SM, hl: [1, 1] }, { label: 'M = B·S', M: M, hl: null }],
          formula: 'M = ' + ms(M) + '，det(M) = ' + f2(sc * sc * sc) }));

      for (t = 0; t < n; t++) {
        var p = CUBE_V[t];
        push(st, [7], '取顶点 V' + t + ' = (' + p[0] + ', ' + p[1] + ', ' + p[2] + ')，准备计算 v′ = M·v',
          sn({ hl: t, rows: rows(t), vec: p, res: null, formula: 'v = [' + p[0] + ', ' + p[1] + ', ' + p[2] + ']ᵀ' }));
        var q = matVec(M, p);
        outV[t] = q;
        push(st, [8], 'V' + t + '：x′ = ' + f2(q[0]) + '，y′ = ' + f2(q[1]) + '，z′ = ' + f2(q[2]) +
          '（每一项都是 M 的一行与 v 的点积，共 9 次乘法 + 6 次加法）',
          sn({ hl: t, rows: rows(t), vec: p, res: q, formula: 'M·v = [' + f2(q[0]) + ', ' + f2(q[1]) + ', ' + f2(q[2]) + ']ᵀ' }));
      }
      push(st, [9], '完成：8 个顶点全部变换，立方体的 12 条棱按新顶点重画（画面中的金色实线）。' +
        '一次矩阵合成 + n 次矩阵—向量乘法，总代价 O(n)，这也是三维图形管线里模型变换的做法。',
        sn({ full: true, rows: rows(-1), formula: 'M = Rz·Ry·Rx·S = ' + ms(M) }));
      return st;
    },
    render: function (kr, s) {
      kr.html('__defs', S.arrowDefs() + extraDefs());
      if (!s) { kr.html('__e', S.text(500, 300, '点击「开始演示」查看 3D 旋转与缩放矩阵', 'vs')); kr.end(); return; }
      var o = { cx: 380, cy: 245, sc: 62, len: 2.6 }, i;
      kr.html('__t', S.text(500, 26, s.title, 'vt'));
      kr.html('__st', S.text(500, 48, s.sub, 'vs'));

      var g = axes3Str(o, 'stroke:#7f9c8a;stroke-width:2');
      // 原始立方体（灰虚线）
      g += cubeStr(s.src, o, 'stroke:#8aa896;stroke-width:1.6;stroke-dasharray:6 5;fill:none');
      // 变换后的立方体
      if (s.full) { g += cubeStr(s.out, o, 'stroke:#006633;stroke-width:2.4;fill:none'); }
      // 顶点
      for (i = 0; i < s.src.length; i++) {
        var a = proj3(s.src[i], o), q = s.out[i], b = null;
        if (i === s.hl) {
          g += S.circle(a[0], a[1], 6, '', ' style="fill:#ffcc33;stroke:#006633;stroke-width:2"');
          g += S.text(a[0] + 14, a[1] - 10, 'V' + i, 'ptr');
        }
        if (q) {
          b = proj3(q, o);
          g += S.line(a[0], a[1], b[0], b[1], '', ' style="stroke:#e6ad10;stroke-width:1.4;stroke-dasharray:4 3"');
          g += S.circle(b[0], b[1], 5, '', ' style="fill:' + (i === s.hl ? '#ffcc33' : '#e6ad10') + ';stroke:#006633;stroke-width:2"');
          g += S.text(b[0] + 14, b[1] - 10, "V′" + i, 'nd-label');
        }
      }
      kr.html('__plane', g);
      kr.html('__panel', panelStr(706, 84, 262, s.rows, '顶点变换：v′ = M·v'));
      if (s.formula) { kr.html('__f', S.text(500, 452, s.formula, 'vs')); }
      drawMat(kr, 'm0', s.mats[0], 70, 522, { cw: 48, ch: 30 });
      drawMat(kr, 'm1', s.mats[1], 260, 522, { cw: 48, ch: 30 });
      drawMat(kr, 'm2', s.mats[2], 450, 522, { cw: 48, ch: 30 });
      if (s.vec) { drawVec(kr, 'v0', '顶点 v', s.vec, 660, 522, { cw: 48, ch: 30 }); }
      if (s.res) { drawVec(kr, 'v1', '结果 v′', s.res, 740, 522, { cw: 48, ch: 30 }); }
      kr.html('__note', S.text(500, 670, '等轴测投影：x′ = cx + s·(x−z)·cos30°，y′ = cy + s·((x+z)·sin30° − 0.92·y)', 'tag'));
      kr.end();
    }
  });

})();
