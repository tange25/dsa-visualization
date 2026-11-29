/* ============================================================
   动态规划 · 0-1 背包（dp-knapsack）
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
    id: 'dp-knapsack', name: '0-1 背包', category: '动态规划',
    desc: 'n 件物品（重量 w、价值 v），容量 W，每件至多选一次，求最大价值。dp[i][j]=max(dp[i-1][j], dp[i-1][j-w_i]+v_i)。时间/空间 O(n·W)。',
    code: [
      'for j = 0 to W: dp[0][j] = 0',
      'for i = 1 to n:',
      '  for j = 0 to W:',
      '    dp[i][j] = dp[i-1][j]',
      '    if w[i] <= j:',
      '      dp[i][j] = max(dp[i][j], dp[i-1][j-w[i]] + v[i])',
      'return dp[n][W]'
    ],
    viewBox: '0 0 1000 700',
    inputs: [
      { key: 'w', label: '重量 w', def: '2,3,4,5', hint: '逗号分隔' },
      { key: 'v', label: '价值 v', def: '3,4,5,6', hint: '逗号分隔' },
      { key: 'W', label: '容量 W', def: '10', hint: '≤24' }
    ],
    samples: [
      { label: '示例：w=2,3,4,5 v=3,4,5,6 W=10', values: { w: '2,3,4,5', v: '3,4,5,6', W: '10' } },
      { label: '示例：w=1,3,4,5 v=1,4,5,7 W=8', values: { w: '1,3,4,5', v: '1,4,5,7', W: '8' } }
    ],
    random: function () {
      var n = DSV.ri(4, 7); var w = [], v = [];
      for (var i = 0; i < n; i++) { w.push(DSV.ri(1, 6)); v.push(DSV.ri(1, 9)); }
      return { w: w.join(','), v: v.join(','), W: String(DSV.ri(8, 16)) };
    },
    run: function (v) {
      var w = DSV.nums(v.w, 12), val = DSV.nums(v.v, 12);
      var n = Math.min(w.length, val.length, 9);
      if (n < 1) { return []; }
      w = w.slice(0, n); val = val.slice(0, n);
      var W = Math.max(0, Math.min(24, parseInt(v.W, 10) || 0));
      var dp = []; for (var i = 0; i <= n; i++) { dp.push([]); for (var j = 0; j <= W; j++) { dp[i].push(0); } }
      var tab = []; for (var r = 0; r <= n; r++) { tab.push([]); for (var c = 0; c <= W; c++) { tab[r].push({ v: '0', cls: '' }); } }
      var steps = [];
      var headC = ['∅']; for (var ii = 1; ii <= n; ii++) { headC.push('物品' + ii + '(w' + w[ii - 1] + ',v' + val[ii - 1] + ')'); }
      var headR = []; for (var j = 0; j <= W; j++) { headR.push(String(j)); }
      function snap(extra) {
        var t = []; for (var i = 0; i <= n; i++) { t.push(tab[i].map(function (x) { return { v: x.v, cls: x.cls }; })); }
        return { R: n + 1, C: W + 1, headC: headC, headR: headR, get: function (r, c) { return t[r][c]; }, title: '0-1 背包（容量 ' + W + '）', sub: (extra && extra.sub) || '', markR: (extra && extra.markR), markC: (extra && extra.markC), note: (extra && extra.note) || '' };
      }
      for (var j0 = 0; j0 <= W; j0++) { tab[0][j0] = { v: '0', cls: 'done' }; }
      push(steps, [0], '第 0 行（不选任何物品）：所有容量下价值均为 0', snap({ sub: '初始化' }));
      for (var i = 1; i <= n; i++) {
        push(steps, [1, 2], '考虑第 ' + i + ' 件物品：重量 ' + w[i - 1] + '，价值 ' + val[i - 1], snap({ sub: '物品 ' + i, markR: i }));
        for (var j = 0; j <= W; j++) {
          var notake = dp[i - 1][j];
          var take = (w[i - 1] <= j) ? dp[i - 1][j - w[i - 1]] + val[i - 1] : -Infinity;
          tab[i - 1][j].cls = 'compare';
          if (w[i - 1] <= j) { tab[i - 1][j - w[i - 1]].cls = 'compare'; }
          tab[i][j].cls = 'active';
          var chose = (take > notake) ? '取（+v）' : '不取';
          push(steps, [3, 4, 5, 6], '容量 ' + j + '：不取=' + notake + '，取=' + (take === -Infinity ? '不可取' : take) + ' → ' + chose,
            snap({ sub: '物品' + i + ' · 容量 ' + j, markR: i, markC: j }));
          dp[i][j] = Math.max(notake, take);
          tab[i][j] = { v: String(dp[i][j]), cls: (take > notake && w[i - 1] <= j) ? 'swap' : 'done' };
        }
      }
      push(steps, [7], '最大价值 = ' + dp[n][W], snap({ sub: '完成', markR: n, markC: W, note: '最大价值 = ' + dp[n][W] }));
      return steps;
    },
    render: function (kr, s) { if (!s) { kr.html('__t', S.text(500, 30, '0-1 背包', 'vt')); kr.end(); return; } s.ox = 160; s.rowLabelL = 12; dpGrid(kr, s); }
  });

})();
