/* ============================================================
   动态规划 · 最长公共子序列（dp-lcs）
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
    id: 'dp-lcs', name: '最长公共子序列', category: '动态规划',
    desc: '求两字符串 X、Y 的最长公共子序列（不要求连续）。dp[i][j]=dp[i-1][j-1]+1（字符相等）或 max(dp[i-1][j],dp[i][j-1])。时间 O(|X|·|Y|)。',
    code: [
      'dp[0][*] = dp[*][0] = 0',
      'for i = 1 to |X|:',
      '  for j = 1 to |Y|:',
      '    if X[i-1] == Y[j-1]:',
      '      dp[i][j] = dp[i-1][j-1] + 1',
      '    else:',
      '      dp[i][j] = max(dp[i-1][j], dp[i][j-1])',
      'return dp[|X|][|Y|]'
    ],
    viewBox: '0 0 1000 660',
    inputs: [{ key: 'X', label: '字符串 X', def: 'ABCBDAB', hint: '字符序列' }, { key: 'Y', label: '字符串 Y', def: 'BDCABA', hint: '字符序列' }],
    samples: [
      { label: '示例：X=ABCBDAB Y=BDCABA', values: { X: 'ABCBDAB', Y: 'BDCABA' } },
      { label: '示例：X=AGGTAB Y=GXTXAYB', values: { X: 'AGGTAB', Y: 'GXTXAYB' } }
    ],
    random: function () { var A = 'ABCD'; var a = [], b = []; for (var i = 0; i < DSV.ri(5, 8); i++) { a.push(A[DSV.ri(0, 3)]); } for (var j = 0; j < DSV.ri(5, 8); j++) { b.push(A[DSV.ri(0, 3)]); } return { X: a.join(''), Y: b.join('') }; },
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
        return { R: m + 1, C: n + 1, headC: headC, headR: headR, get: function (r, c) { return t[r][c]; }, title: '最长公共子序列 LCS', sub: (extra && extra.sub) || '', markR: (extra && extra.markR), markC: (extra && extra.markC), note: (extra && extra.note) || '' };
      }
      for (var q = 0; q <= n; q++) { tab[0][q] = { v: '0', cls: 'done' }; }
      for (var q2 = 0; q2 <= m; q2++) { tab[q2][0] = { v: '0', cls: 'done' }; }
      push(steps, [0], '空串与任何串的 LCS 长度均为 0（首行首列为 0）', snap({ sub: '初始化' }));
      for (var i = 1; i <= m; i++) {
        for (var j = 1; j <= n; j++) {
          tab[i - 1][j - 1].cls = 'compare'; tab[i - 1][j].cls = 'compare'; tab[i][j - 1].cls = 'compare'; tab[i][j].cls = 'active';
          if (X[i - 1] === Y[j - 1]) {
            dp[i][j] = dp[i - 1][j - 1] + 1;
            push(steps, [4, 5], 'X[' + (i - 1) + ']=' + X[i - 1] + ' == Y[' + (j - 1) + ']=' + Y[j - 1] + '，沿左上对角 +1 → dp=' + dp[i][j],
              snap({ sub: 'X=' + X[i - 1] + ' · Y=' + Y[j - 1] + ' 匹配', markR: j, markC: i }));
            tab[i][j] = { v: String(dp[i][j]), cls: 'swap' };
          } else {
            dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
            push(steps, [6, 7], 'X[' + (i - 1) + ']=' + X[i - 1] + ' ≠ Y[' + (j - 1) + ']=' + Y[j - 1] + '，取上/左较大者 → dp=' + dp[i][j],
              snap({ sub: 'X=' + X[i - 1] + ' · Y=' + Y[j - 1] + ' 不等', markR: j, markC: i }));
            tab[i][j] = { v: String(dp[i][j]), cls: 'done' };
          }
        }
      }
      // 回溯
      var lcs = '', bi = m, bj = n, path = [];
      while (bi > 0 && bj > 0) {
        if (X[bi - 1] === Y[bj - 1]) { lcs = X[bi - 1] + lcs; path.push([bi, bj]); bi--; bj--; }
        else if (dp[bi - 1][bj] >= dp[bi][bj - 1]) { bi--; }
        else { bj--; }
      }
      path.reverse().forEach(function (p, k) {
        tab[p[0]][p[1]].cls = 'path';
        push(steps, [8], '回溯：字符 ' + X[p[0] - 1] + ' 属于 LCS（沿对角前进一步）', snap({ sub: '回溯 LCS（' + (k + 1) + '/' + path.length + '）', markR: p[1], markC: p[0], note: '当前 LCS = ' + lcs }));
      });
      push(steps, [8], 'LCS 长度 = ' + dp[m][n] + '，子序列为 “' + lcs + '”', snap({ sub: '完成', markR: n, markC: m, note: 'LCS = “' + lcs + '”，长度 ' + dp[m][n] }));
      return steps;
    },
    render: function (kr, s) { if (!s) { kr.html('__t', S.text(500, 30, '最长公共子序列', 'vt')); kr.end(); return; } dpGrid(kr, s); }
  });

})();
