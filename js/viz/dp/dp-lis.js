/* ============================================================
   动态规划 · 最长递增子序列（dp-lis）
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
    id: 'dp-lis', name: '最长递增子序列', category: '动态规划',
    desc: 'dp[i] = 以 a[i] 结尾的最长递增子序列长度：dp[i] = 1 + max{dp[j] | j<i 且 a[j]<a[i]}，并用 prev[i] 记录转移来源。时间 O(n²)，空间 O(n)，再沿 prev 回溯出一条 LIS。',
    code: [
      'dp[i] = 1',
      'for i = 0 to n-1:',
      '  for j = 0 to i-1:',
      '    if a[j] < a[i] 且 dp[j]+1 > dp[i]:',
      '      dp[i] = dp[j] + 1; prev[i] = j',
      'answer = max(dp[i])',
      '沿 prev 回溯出一条 LIS'
    ],
    viewBox: '0 0 1000 420',
    inputs: [{ key: 'arr', label: '序列', def: '3,1,4,1,5,9,2,6', hint: '逗号分隔' }],
    samples: [
      { label: '示例：经典序列', values: { arr: '3,1,4,1,5,9,2,6' } },
      { label: '示例：递减序列', values: { arr: '9,8,7,6,5,4' } }
    ],
    random: function () {
      var n = DSV.ri(6, 9), a = [];
      for (var i = 0; i < n; i++) { a.push(DSV.ri(1, 9)); }
      return { arr: a.join(',') };
    },
    run: function (v) {
      var a = DSV.nums(v.arr, 12);
      var n = a.length;
      var steps = [];
      if (n < 2) {
        return [{ code: [1], desc: '输入无效：序列至少 2 个数。', snap: { msg: '序列至少 2 个数', warn: true } }];
      }
      var dp = [], prev = [], tab = [];
      for (var i = 0; i < n; i++) { dp.push(1); prev.push(-1); tab.push([{ v: String(a[i]), cls: '' }, { v: '1', cls: '' }]); }
      var headC = ['a[i]', 'dp[i]'], headR = [];
      for (var c = 0; c < n; c++) { headR.push(String(c)); }
      function snapT(extra) {
        extra = extra || {};
        var t = [];
        for (var r = 0; r < 2; r++) { t.push([]); for (var c = 0; c < n; c++) { t[r].push({ v: tab[c][r].v, cls: tab[c][r].cls }); } }
        return { R: 2, C: n, headR: headR, headC: headC, get: function (r, c) { return t[r][c]; },
          title: '最长递增子序列 LIS', sub: extra.sub || '', markR: extra.markR, markC: extra.markC, note: extra.note || '' };
      }
      push(steps, [0], '初始化：每个元素自身构成长度为 1 的递增子序列，dp[i] = 1。', snapT({ sub: '初始化' }));
      for (i = 0; i < n; i++) {
        for (var j = 0; j < i; j++) {
          tab[j][0].cls = 'compare'; tab[i][0].cls = 'compare';
          if (a[j] < a[i] && dp[j] + 1 > dp[i]) {
            push(steps, [3, 4], '比较 a[' + j + ']=' + a[j] + ' 与 a[' + i + ']=' + a[i] + '：前者更小 → 可以接在它后面，dp[' + j + ']+1=' + (dp[j] + 1) + ' > 当前 dp[' + i + ']=' + dp[i] + '，更新！',
              snapT({ sub: 'i=' + i + ' 与 j=' + j, markC: i }));
            dp[i] = dp[j] + 1; prev[i] = j;
            tab[i][1] = { v: String(dp[i]), cls: 'swap' };
          } else {
            push(steps, [3, 4], '比较 a[' + j + ']=' + a[j] + ' 与 a[' + i + ']=' + a[i] + '：' +
              (a[j] < a[i] ? '前者更小但 dp[' + j + ']+1=' + (dp[j] + 1) + ' 不优于 dp[' + i + ']=' + dp[i] : '前者不更小，跳过'),
              snapT({ sub: 'i=' + i + ' 与 j=' + j, markC: i }));
          }
        }
        tab[i][1] = { v: String(dp[i]), cls: 'done' };
        push(steps, [5], 'dp[' + i + '] = ' + dp[i] + (prev[i] >= 0 ? '（前驱 = a[' + prev[i] + ']=' + a[prev[i]] + '）' : '，无前驱'),
          snapT({ sub: '确定 dp[' + i + ']', markC: i }));
      }
      var best = 0, bi = 0;
      for (i = 0; i < n; i++) { if (dp[i] > best) { best = dp[i]; bi = i; } }
      var lis = [], k = bi;
      while (k >= 0) { lis.push(k); k = prev[k]; }
      lis.reverse();
      lis.forEach(function (idx, q) {
        tab[idx][0].cls = 'path'; tab[idx][1].cls = 'path';
        var cur = lis.slice(0, q + 1).map(function (x) { return a[x]; });
        push(steps, [6], '回溯：沿前驱指针走到 a[' + idx + ']=' + a[idx] + '（第 ' + (q + 1) + ' 个 LIS 元素）。',
          snapT({ sub: '回溯 LIS（' + (q + 1) + '/' + lis.length + '）', markC: idx, note: '当前 LIS = [' + cur.join(', ') + ']' }));
      });
      var lisTxt = lis.map(function (x) { return a[x]; }).join(', ');
      push(steps, [6], 'LIS 长度 = ' + best + '，一条最长递增子序列为：[' + lisTxt + ']。时间 O(n²)。',
        snapT({ sub: '完成', markC: bi, note: 'LIS = [' + lisTxt + ']，长度 ' + best }));
      return steps;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__t', S.text(500, 30, 'LIS', 'vt')); kr.end(); return; }
      if (s.warn) { kr.html('__e', S.text(500, 280, s.msg || '', 'vs')); kr.end(); return; }
      dpGrid(kr, s);
    }
  });

})();
