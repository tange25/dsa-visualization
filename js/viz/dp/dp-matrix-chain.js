/* ============================================================
   动态规划 · 矩阵连乘（区间 DP）（dp-matrix-chain）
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
    id: 'dp-matrix-chain', name: '矩阵连乘（区间 DP）', category: '动态规划',
    desc: 'n 个矩阵连乘的乘法次数与结合顺序有关。m[i][j]=min_k (m[i][k]+m[k+1][j]+d[i-1]·d[k]·d[j])，枚举分割点 k，再由 s 表回溯出最优括号化。时间 O(n³)，空间 O(n²)。',
    code: [
      'm[i][i] = 0',
      'for len = 2 to n:                  // 区间长度',
      '  for i = 1 to n-len+1:',
      '    j = i + len - 1',
      '    m[i][j] = ∞',
      '    for k = i to j-1:               // 枚举分割点',
      '      q = m[i][k] + m[k+1][j] + d[i-1]*d[k]*d[j]',
      '      if q < m[i][j]: m[i][j] = q; s[i][j] = k',
      'return m[1][n]'
    ],
    viewBox: '0 0 1000 620',
    inputs: [{ key: 'dims', label: '维度序列 d', def: '10,30,5,60', hint: 'n 个矩阵对应 n+1 个维度值' }],
    samples: [
      { label: '示例：3 个矩阵', values: { dims: '10,30,5,60' } },
      { label: '示例：4 个矩阵', values: { dims: '30,35,15,5,10' } }
    ],
    random: function () {
      var n = DSV.ri(3, 4), d = [];
      for (var i = 0; i <= n; i++) { d.push(DSV.ri(5, 50)); }
      return { dims: d.join(',') };
    },
    run: function (v) {
      var d = DSV.nums(v.dims, 8);
      var n = d.length - 1;
      var steps = [];
      if (n < 2) {
        return [{ code: [1], desc: '输入无效：维度序列至少 3 个数（对应 2 个矩阵），例如 10,30,5,60。',
          snap: { msg: '请输入至少 3 个维度值', warn: true } }];
      }
      var m = [], s = [], tab = [];
      for (var r = 0; r <= n; r++) { m.push([]); s.push([]); tab.push([]); for (var c = 0; c <= n; c++) { m[r].push(0); s[r].push(0); tab[r].push({ v: '', cls: '' }); } }
      var headR = [], headC = [];
      for (var a = 1; a <= n; a++) { headR.push('A' + a); headC.push('A' + a); }
      function snapT(extra) {
        extra = extra || {};
        var t = [];
        for (var i = 1; i <= n; i++) { t.push([]); for (var j = 1; j <= n; j++) { t[i - 1].push({ v: tab[i][j].v, cls: tab[i][j].cls }); } }
        return { R: n, C: n, headR: headR, headC: headC, get: function (r, c) { return t[r][c]; },
          title: '矩阵连乘：m[i][j] = A_i…A_j 的最少乘法次数', sub: extra.sub || '', markR: extra.markR, markC: extra.markC, note: extra.note || '' };
      }
      for (var i = 1; i <= n; i++) { tab[i][i] = { v: '0', cls: 'done' }; }
      push(steps, [1], '边界：单个矩阵无需相乘，m[i][i] = 0（对角线填 0）。维度序列 d = [' + d.join(', ') + ']，共 ' + n + ' 个矩阵。',
        snapT({ sub: '初始化对角线' }));
      for (var len = 2; len <= n; len++) {
        for (i = 1; i <= n - len + 1; i++) {
          var j = i + len - 1;
          var best = Infinity, bestK = -1;
          for (var k = i; k < j; k++) {
            var q = m[i][k] + m[k + 1][j] + d[i - 1] * d[k] * d[j];
            var better = q < best;
            tab[i][k].cls = 'compare'; tab[k + 1][j].cls = 'compare'; tab[i][j].cls = 'active';
            push(steps, [5, 6, 7], '区间 A' + i + '…A' + j + '：尝试分割点 k=' + k + ' → m[' + i + ',' + k + ']=' + m[i][k] + ' + m[' + (k + 1) + ',' + j + ']=' + m[k + 1][j] + ' + 标量乘 ' + d[i - 1] + '×' + d[k] + '×' + d[j] + '=' + (d[i - 1] * d[k] * d[j]) + '，共 ' + q + ' 次乘法' + (better ? '（目前最优）' : ''),
              snapT({ sub: '区间 A' + i + '…A' + j + ' · k=' + k, markR: j - 1, markC: i - 1 }));
            if (better) { best = q; bestK = k; }
          }
          m[i][j] = best; s[i][j] = bestK;
          tab[i][j] = { v: String(best), cls: 'done' };
          push(steps, [7, 8], '区间 A' + i + '…A' + j + ' 的最优分割点 k=' + bestK + '，最少乘法次数 m[' + i + ',' + j + '] = ' + best + '。',
            snapT({ sub: '确定 m[' + i + ',' + j + ']', markR: j - 1, markC: i - 1, note: 's[' + i + ',' + j + '] = ' + bestK }));
        }
      }
      function paren(i, j) { return i === j ? 'A' + i : '(' + paren(i, s[i][j]) + '×' + paren(s[i][j] + 1, j) + ')'; }
      push(steps, [8], '回溯 s 表得到最优括号化：' + paren(1, n) + '，最少乘法次数 = ' + m[1][n] + '。',
        snapT({ sub: '完成', markR: n - 1, markC: 0, note: '最优 = ' + m[1][n] + ' 次乘法' }));
      return steps;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__t', S.text(500, 30, '矩阵连乘', 'vt')); kr.end(); return; }
      if (s.warn) { kr.html('__e', S.text(500, 280, s.msg || '', 'vs')); kr.end(); return; }
      dpGrid(kr, s);
    }
  });

})();
