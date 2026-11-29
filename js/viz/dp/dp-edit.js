/* ============================================================
   动态规划 · 编辑距离（dp-edit）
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
    id: 'dp-edit', name: '编辑距离', category: '动态规划',
    desc: '将字符串 X 变为 Y 的最少单字符操作数（插入/删除/替换各代价 1）。dp[i][j] 由 dp[i-1][j]、dp[i][j-1]、dp[i-1][j-1] 取最小 +1（或字符相等时直接继承）。时间 O(|X|·|Y|)。',
    code: [
      'dp[i][0] = i；dp[0][j] = j',
      'for i = 1 to |X|:',
      '  for j = 1 to |Y|:',
      '    if X[i-1] == Y[j-1]:',
      '      dp[i][j] = dp[i-1][j-1]',
      '    else:',
      '      dp[i][j] = 1 + min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1])',
      'return dp[|X|][|Y|]'
    ],
    viewBox: '0 0 1000 660',
    inputs: [{ key: 'X', label: '字符串 X', def: 'sunday', hint: '源串' }, { key: 'Y', label: '字符串 Y', def: 'saturday', hint: '目标串' }],
    samples: [
      { label: '示例：sunday→saturday', values: { X: 'sunday', Y: 'saturday' } },
      { label: '示例：kitten→sitting', values: { X: 'kitten', Y: 'sitting' } }
    ],
    random: function () { var A = 'abcde'; var a = [], b = []; for (var i = 0; i < DSV.ri(5, 8); i++) { a.push(A[DSV.ri(0, 4)]); } for (var j = 0; j < DSV.ri(5, 8); j++) { b.push(A[DSV.ri(0, 4)]); } return { X: a.join(''), Y: b.join('') }; },
    run: function (v) {
      var X = String(v.X || '').replace(/\s/g, ''), Y = String(v.Y || '').replace(/\s/g, '');
      var m = Math.min(X.length, 14), n = Math.min(Y.length, 14);
      X = X.slice(0, m); Y = Y.slice(0, n);
      if (m < 1 || n < 1) { return []; }
      var dp = []; for (var i = 0; i <= m; i++) { dp.push([]); for (var j = 0; j <= n; j++) { dp[i].push(0); } }
      var tab = []; for (var r = 0; r <= m; r++) { tab.push([]); for (var c = 0; c <= n; c++) { tab[r].push({ v: '0', cls: '' }); } }
      var steps = [];
      var headC = ['∅']; for (var a = 0; a < m; a++) { headC.push(X[a]); }
      var headR = ['∅']; for (var b = 0; b < n; b++) { headR.push(Y[b]); }
      function snap(extra) {
        var t = []; for (var i = 0; i <= m; i++) { t.push(tab[i].map(function (x) { return { v: x.v, cls: x.cls }; })); }
        return { R: m + 1, C: n + 1, headC: headC, headR: headR, get: function (r, c) { return t[r][c]; }, title: '编辑距离（' + X + ' → ' + Y + '）', sub: (extra && extra.sub) || '', markR: (extra && extra.markR), markC: (extra && extra.markC), note: (extra && extra.note) || '' };
      }
      for (var i0 = 0; i0 <= m; i0++) { dp[i0][0] = i0; tab[i0][0] = { v: String(i0), cls: 'done' }; }
      for (var j0 = 0; j0 <= n; j0++) { dp[0][j0] = j0; tab[0][j0] = { v: String(j0), cls: 'done' }; }
      push(steps, [0], '边界：删光 X 需 i 次、插入成 Y 需 j 次', snap({ sub: '初始化' }));
      for (var i = 1; i <= m; i++) {
        for (var j = 1; j <= n; j++) {
          tab[i - 1][j].cls = 'compare'; tab[i][j - 1].cls = 'compare'; tab[i - 1][j - 1].cls = 'compare'; tab[i][j].cls = 'active';
          if (X[i - 1] === Y[j - 1]) {
            dp[i][j] = dp[i - 1][j - 1];
            push(steps, [4, 5], 'X[' + (i - 1) + ']=' + X[i - 1] + ' == Y[' + (j - 1) + ']=' + Y[j - 1] + '，无需操作，继承左上 → dp=' + dp[i][j],
              snap({ sub: '匹配', markR: j, markC: i }));
            tab[i][j] = { v: String(dp[i][j]), cls: 'swap' };
          } else {
            var mn = Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
            dp[i][j] = mn + 1;
            var op = (mn === dp[i - 1][j - 1]) ? '替换' : (mn === dp[i - 1][j] ? '删除' : '插入');
            push(steps, [6, 7], 'X[' + (i - 1) + ']≠Y[' + (j - 1) + ']，取 上/左/左上 最小(' + mn + ')+1，操作=' + op + ' → dp=' + dp[i][j],
              snap({ sub: op + '（' + X[i - 1] + '→' + Y[j - 1] + '）', markR: j, markC: i }));
            tab[i][j] = { v: String(dp[i][j]), cls: 'done' };
          }
        }
      }
      // 回溯
      var bi = m, bj = n, ops = [];
      while (bi > 0 && bj > 0) {
        if (X[bi - 1] === Y[bj - 1]) { bi--; bj--; }
        else if (dp[bi - 1][bj - 1] <= dp[bi - 1][bj] && dp[bi - 1][bj - 1] <= dp[bi][bj - 1]) { ops.push('替换 ' + X[bi - 1] + '→' + Y[bj - 1]); bi--; bj--; }
        else if (dp[bi - 1][bj] <= dp[bi][bj - 1]) { ops.push('删除 ' + X[bi - 1]); bi--; }
        else { ops.push('插入 ' + Y[bj - 1]); bj--; }
      }
      while (bi > 0) { ops.push('删除 ' + X[bi - 1]); bi--; }
      while (bj > 0) { ops.push('插入 ' + Y[bj - 1]); bj--; }
      ops.reverse();
      push(steps, [8], '编辑距离 = ' + dp[m][n] + '，一个最优操作序列：' + ops.join('，'),
        snap({ sub: '完成', markR: n, markC: m, note: '编辑距离 = ' + dp[m][n] }));
      return steps;
    },
    render: function (kr, s) { if (!s) { kr.html('__t', S.text(500, 30, '编辑距离', 'vt')); kr.end(); return; } dpGrid(kr, s); }
  });

})();
