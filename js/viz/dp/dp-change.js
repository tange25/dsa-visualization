/* ============================================================
   动态规划 · 找零问题（dp-change）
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
    id: 'dp-change', name: '找零问题', category: '动态规划',
    desc: '给定面值 coins 与目标金额 A，求凑出 A 的最少硬币数。dp[i]=min(dp[i], dp[i-c]+1)，dp[0]=0，其余初为 ∞。时间 O(A·|coins|)。',
    code: [
      'dp[0] = 0；其余 dp = ∞',
      'for i = 1 to A:',
      '  for c in coins:',
      '    if c <= i: dp[i] = min(dp[i], dp[i-c] + 1)',
      'return dp[A]'
    ],
    viewBox: '0 0 1000 420',
    inputs: [{ key: 'coins', label: '硬币面值', def: '1,3,4', hint: '逗号分隔' }, { key: 'amount', label: '目标金额', def: '10', hint: '≤40' }],
    samples: [
      { label: '示例：面值 1,3,4 凑 10', values: { coins: '1,3,4', amount: '10' } },
      { label: '示例：面值 1,5,10 凑 18', values: { coins: '1,5,10', amount: '18' } }
    ],
    random: function () { return { coins: DSV.shuffle([1, 2, 3, 4, 5]).slice(0, 3).sort(function (a, b) { return a - b; }).join(','), amount: String(DSV.ri(8, 20)) }; },
    run: function (v) {
      var coins = DSV.nums(v.coins, 12).filter(function (x) { return x > 0; });
      var A = Math.max(0, Math.min(40, parseInt(v.amount, 10) || 0));
      if (!coins.length || A < 1) { return []; }
      var dp = []; for (var i = 0; i <= A; i++) { dp.push(Infinity); }
      dp[0] = 0;
      var steps = [];
      var headR = []; for (var c = 0; c <= A; c++) { headR.push(String(c)); }
      function snap(extra) {
        return {
          R: 1, C: A + 1, headR: headR, headC: ['金额'],
          get: function (r, c) { return { v: dp[c] === Infinity ? '∞' : String(dp[c]), cls: (extra && extra.cls && extra.cls[c]) || '' }; },
          title: '找零问题：凑出 ' + A + ' 的最少硬币数', sub: (extra && extra.sub) || '',
          markR: 0, markC: (extra && extra.markC), note: (extra && extra.note) || ''
        };
      }
      push(steps, [0], '初始化：dp[0]=0，其余为 ∞（表示暂不可达）', snap({ sub: '起始' }));
      for (var i = 1; i <= A; i++) {
        var best = Infinity, bestC = -1;
        for (var ci = 0; ci < coins.length; ci++) {
          var c = coins[ci];
          if (c <= i) {
            var cand = dp[i - c] + 1;
            push(steps, [2, 3], '金额 ' + i + '：尝试面值 ' + c + '，dp[' + (i - c) + ']=' + (dp[i - c] === Infinity ? '∞' : dp[i - c]) + '，得 ' + cand + ' 枚硬币',
              snap({ sub: '金额 ' + i + ' · 面值 ' + c, markC: i, cls: mkCls(A, i, i - c, c) }));
            if (cand < best) { best = cand; bestC = c; }
          }
        }
        dp[i] = best;
        var cls = {}; cls[i] = 'done';
        push(steps, [4], 'dp[' + i + '] = ' + (best === Infinity ? '∞（无法凑出）' : best + '（用面值 ' + bestC + '）'),
          snap({ sub: 'dp[' + i + '] 确定', markC: i, cls: cls, note: (best === Infinity ? '金额 ' + i + ' 无法用给定面值凑出' : '') }));
      }
      function mkCls(A, i, from, c) {
        var o = {}; o[i] = 'active'; o[from] = 'compare'; return o;
      }
      push(steps, [5], '最少硬币数 = ' + (dp[A] === Infinity ? '∞（无法凑出）' : dp[A]), snap({ sub: '完成', markC: A, cls: (function () { var o = {}; o[A] = 'done'; return o; })() }));
      return steps;
    },
    render: function (kr, s) { if (!s) { kr.html('__t', S.text(500, 30, '找零问题', 'vt')); kr.end(); return; } dpGrid(kr, s); }
  });

})();
