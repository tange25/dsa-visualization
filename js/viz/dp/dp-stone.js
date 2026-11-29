/* ============================================================
   动态规划 · 石子合并（区间 DP）（dp-stone）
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
    id: 'dp-stone', name: '石子合并（区间 DP）', category: '动态规划',
    desc: 'n 堆石子排成一行，每次只能合并相邻两堆，代价 = 合并后新堆的石子数。dp[i][j]=min_k (dp[i][k]+dp[k+1][j]+sum(i..j))，求合成一堆的最小代价。时间 O(n³)，空间 O(n²)。',
    code: [
      'dp[i][i] = 0',
      'for len = 2 to n:',
      '  for i = 1 to n-len+1:',
      '    j = i+len-1; dp[i][j] = ∞',
      '    for k = i to j-1:',
      '      q = dp[i][k] + dp[k+1][j] + sum(i..j)',
      '      if q < dp[i][j]: dp[i][j] = q; s[i][j] = k',
      'return dp[1][n]'
    ],
    viewBox: '0 0 1000 620',
    inputs: [{ key: 'stones', label: '各堆石子数', def: '4,5,6,7', hint: '逗号分隔' }],
    samples: [
      { label: '示例：4 堆', values: { stones: '4,5,6,7' } },
      { label: '示例：5 堆', values: { stones: '1,2,3,4,5' } }
    ],
    random: function () {
      var n = DSV.ri(3, 5), a = [];
      for (var i = 0; i < n; i++) { a.push(DSV.ri(2, 9)); }
      return { stones: a.join(',') };
    },
    run: function (v) {
      var a = DSV.nums(v.stones, 7);
      var n = a.length;
      var steps = [];
      if (n < 2) {
        return [{ code: [1], desc: '输入无效：至少 2 堆石子。', snap: { msg: '石子堆至少 2 堆', warn: true } }];
      }
      var pre = [0];
      for (var p = 0; p < n; p++) { pre.push(pre[p] + a[p]); }
      function sum(i, j) { return pre[j + 1] - pre[i]; }
      var dp = [], s = [], tab = [];
      for (var r = 0; r < n; r++) { dp.push([]); s.push([]); tab.push([]); for (var c = 0; c < n; c++) { dp[r].push(0); s[r].push(-1); tab[r].push({ v: '', cls: '' }); } }
      var headR = [], headC = [];
      for (var c = 0; c < n; c++) { headR.push('堆' + (c + 1)); headC.push(String(c + 1)); }
      function snapT(extra) {
        extra = extra || {};
        var t = [];
        for (var r = 0; r < n; r++) { t.push([]); for (var c = 0; c < n; c++) { t[r].push({ v: tab[r][c].v, cls: tab[r][c].cls }); } }
        return { R: n, C: n, headR: headR, headC: headC, get: function (r, c) { return t[r][c]; },
          title: '石子合并（区间 DP）', sub: extra.sub || '', markR: extra.markR, markC: extra.markC, note: extra.note || '' };
      }
      for (var i = 0; i < n; i++) { tab[i][i] = { v: '0', cls: 'done' }; }
      push(steps, [1], '边界：单独一堆不用合并，dp[i][i]=0。石子堆 = [' + a.join(', ') + ']，共 ' + n + ' 堆；区间和 sum(i..j) 用前缀和 O(1) 取出。',
        snapT({ sub: '初始化' }));
      for (var len = 2; len <= n; len++) {
        for (i = 0; i <= n - len; i++) {
          var j = i + len - 1;
          var best = Infinity, bestK = -1;
          for (var k = i; k < j; k++) {
            var q = dp[i][k] + dp[k + 1][j] + sum(i, j);
            var better = q < best;
            tab[i][k].cls = 'compare'; tab[k + 1][j].cls = 'compare'; tab[i][j].cls = 'active';
            push(steps, [4, 5], '合并区间 堆' + (i + 1) + '…堆' + (j + 1) + '：枚举分割 k=' + (k + 1) + ' → dp[' + (i + 1) + ',' + (k + 1) + ']+dp[' + (k + 2) + ',' + (j + 1) + ']+本区间和 sum=' + sum(i, j) + '，共 ' + q + (better ? '（目前最优）' : ''),
              snapT({ sub: '区间 堆' + (i + 1) + '…' + (j + 1) + ' · k=' + (k + 1), markR: j, markC: i }));
            if (better) { best = q; bestK = k; }
          }
          dp[i][j] = best; s[i][j] = bestK;
          tab[i][j] = { v: String(best), cls: 'done' };
          push(steps, [6], '区间 堆' + (i + 1) + '…堆' + (j + 1) + ' 的最小合并代价 dp = ' + best + '（最优分割点 k=' + (bestK + 1) + '，最后一次合并的代价 = sum=' + sum(i, j) + '）。',
            snapT({ sub: '确定 dp[' + (i + 1) + ',' + (j + 1) + ']', markR: j, markC: i, note: 's[' + (i + 1) + ',' + (j + 1) + ']=' + (bestK + 1) }));
        }
      }
      push(steps, [7], '全部合并成一堆的最小代价 = ' + dp[0][n - 1] + '。',
        snapT({ sub: '完成', markR: n - 1, markC: 0, note: '最小代价 = ' + dp[0][n - 1] }));
      return steps;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__t', S.text(500, 30, '石子合并', 'vt')); kr.end(); return; }
      if (s.warn) { kr.html('__e', S.text(500, 280, s.msg || '', 'vs')); kr.end(); return; }
      dpGrid(kr, s);
    }
  });

})();
