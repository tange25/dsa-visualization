/* ============================================================
   动态规划 · 二项式系数（dp-binomial）
   自原 js/viz-dp.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.dp;
  var push = H.push, dpGrid = H.dpGrid;

  DSV.register({
    id: 'dp-binomial', name: '二项式系数', category: '动态规划',
    desc: '用帕斯卡三角形递推计算组合数 C(n,k)：C(i,j)=C(i-1,j-1)+C(i-1,j)，边界 C(i,0)=C(i,i)=1。时间/空间 O(n·k)。',
    code: [
      'C(0,0) = 1',
      'for i = 1 to n:',
      '  C(i,0) = C(i,i) = 1',
      '  for j = 1 to i-1:',
      '    C(i,j) = C(i-1,j-1) + C(i-1,j)',
      'return C(n,k)'
    ],
    viewBox: '0 0 1000 640',
    inputs: [{ key: 'n', label: 'n', def: '8', hint: '行数（≤15）' }, { key: 'k', label: 'k', def: '3', hint: '取几个（≤n）' }],
    samples: [
      { label: '示例：C(8,3)', values: { n: '8', k: '3' } },
      { label: '示例：C(10,5)', values: { n: '10', k: '5' } }
    ],
    random: function () { var n = DSV.ri(6, 12); return { n: String(n), k: String(DSV.ri(1, n)) }; },
    run: function (v) {
      var n = Math.max(0, Math.min(15, parseInt(v.n, 10) || 0));
      var k = Math.max(0, Math.min(n, parseInt(v.k, 10) || 0));
      if (n < 1) { return []; }
      var R = n + 1, C = k + 1;
      var tab = []; for (var r = 0; r < R; r++) { tab.push([]); for (var c = 0; c < C; c++) { tab[r].push({ v: '', cls: '' }); } }
      var val = []; for (var r2 = 0; r2 < R; r2++) { val.push([]); for (var c2 = 0; c2 < C; c2++) { val[r2].push(0); } }
      var steps = [];
      var headC = [], headR = [];
      for (var a = 0; a < R; a++) { headC.push('i=' + a); }
      for (var b = 0; b < C; b++) { headR.push('j=' + b); }
      function snap(extra) {
        var t = []; for (var i = 0; i < R; i++) { t.push(tab[i].map(function (x) { return { v: x.v, cls: x.cls }; })); }
        return { R: R, C: C, headC: headC, headR: headR, get: function (r, c) { return t[r][c]; }, title: '二项式系数 C(' + n + ',' + k + ')', sub: (extra && extra.sub) || '', markR: (extra && extra.markR), markC: (extra && extra.markC), note: (extra && extra.note) || '' };
      }
      val[0][0] = 1; tab[0][0] = { v: '1', cls: 'done' };
      push(steps, [0], '初始化：C(0,0) = 1', snap({ sub: '起始' }));
      for (var i = 1; i <= n; i++) {
        val[i][0] = 1; tab[i][0] = { v: '1', cls: 'done' };
        if (i <= k) { val[i][i] = 1; tab[i][i] = { v: '1', cls: 'done' }; }
        push(steps, [1, 2], '第 ' + i + ' 行：边界 C(' + i + ',0)=C(' + i + ',' + i + ')=1', snap({ sub: '计算第 ' + i + ' 行', markC: 0 }));
        for (var j = 1; j < i && j <= k; j++) {
          tab[i - 1][j - 1].cls = 'compare'; tab[i - 1][j].cls = 'compare'; tab[i][j].cls = 'active';
          push(steps, [4, 5], 'C(' + i + ',' + j + ') = C(' + (i - 1) + ',' + (j - 1) + ')+C(' + (i - 1) + ',' + j + ') = ' + val[i - 1][j - 1] + '+' + val[i - 1][j],
            snap({ sub: 'C(' + i + ',' + j + ')', markR: i, markC: j }));
          val[i][j] = val[i - 1][j - 1] + val[i - 1][j];
          tab[i][j] = { v: String(val[i][j]), cls: 'done' };
        }
      }
      push(steps, [6], '结果：C(' + n + ',' + k + ') = ' + val[n][k], snap({ sub: '完成', markR: n, markC: k, note: 'C(' + n + ',' + k + ') = ' + val[n][k] }));
      return steps;
    },
    render: function (kr, s) { if (!s) { kr.html('__t', S.text(500, 30, '二项式系数', 'vt')); kr.end(); return; } dpGrid(kr, s); }
  });

})();
