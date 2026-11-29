/* ============================================================
   递归 · 斐波那契（递归）（rec-fib）
   自原 js/viz-recursion.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.recursion;
  var push = H.push, ACT_RUN = H.ACT_RUN;

  DSV.register({
    id: 'rec-fib', name: '斐波那契（递归）', category: '递归',
    desc: 'fib(n) = fib(n-1) + fib(n-2)，基线 fib(0)=0, fib(1)=1。朴素递归会重复计算大量相同子问题：fib(5) 共触发 15 次调用，而真正不同的子问题只有 6 个。时间复杂度 O(2^n)，空间 O(n)；若加记忆化（memo）可降到 O(n)。',
    viewBox: '0 0 1000 660',
    code: [
      'fib(n):',                                   // 0
      '  if n <= 1: return n      // 基线',       // 1
      '  return fib(n-1) + fib(n-2)'               // 2
    ],
    inputs: [{ key: 'n', label: 'n', def: '5', hint: '2-6' }],
    actions: ACT_RUN,
    samples: [
      { label: '示例：n = 5（fib(5)=5）', values: { n: '5' } },
      { label: '示例：n = 6（重复子问题更多）', values: { n: '6' } }
    ],
    random: function () { return { n: String(DSV.ri(3, 6)) }; },
    run: function (v) {
      var n = parseInt(v.n, 10);
      if (!isFinite(n) || n < 0) { n = 5; }
      n = Math.max(2, Math.min(6, n));
      var st = [], i;
      var memo = []; for (i = 0; i <= n; i++) { memo.push(null); }
      var visits = {};
      var treeId = 0;

      function buildTree(k) {
        var node = { id: 'f' + (treeId++), k: k, left: null, right: null };
        if (k > 1) {
          node.left = buildTree(k - 1);
          node.right = buildTree(k - 2);
        }
        return node;
      }
      var tree = buildTree(n);

      function snap(activeId, clsMap, msg) {
        return {
          n: n,
          tree: DSV.clone(tree),
          activeId: activeId,
          clsMap: DSV.clone(clsMap || {}),
          memo: memo.slice(),
          visits: DSV.clone(visits),
          msg: msg || ''
        };
      }

      push(st, [0], '开始 fib(' + n + ')：朴素递归 fib(n)=fib(n-1)+fib(n-2)。注意观察同一子问题 f(k) 被反复进入的情况（灰色结点）',
        snap(null, {}, '调用 fib(' + n + ')'));

      var clsMap = {};
      function walk(node) {
        var k = node.k;
        visits[k] = (visits[k] || 0) + 1;
        var repeated = visits[k] > 1;
        clsMap[node.id] = 'active';

        if (k <= 1) {
          push(st, [1], '进入 fib(' + k + ')：命中基线条件，fib(' + k + ') = ' + k +
            (repeated ? '（⚠ 这是第 ' + visits[k] + ' 次计算 fib(' + k + ')！朴素递归没有记忆化，重复计算了）' : ''),
            snap(node.id, clsMap, 'fib(' + k + ') = ' + k));
          memo[k] = k;
          clsMap[node.id] = 'done';
          push(st, [1], '写入 memo[' + k + '] = ' + k, snap(node.id, clsMap, ''));
          return k;
        }

        push(st, [0], '进入 fib(' + k + ')' +
          (repeated ? '：⚠ 这是第 ' + visits[k] + ' 次计算 fib(' + k + ')，朴素递归会把整棵子树重算一遍！' : ''),
          snap(node.id, clsMap, '调用 fib(' + k + ')'));

        var a = walk(node.left);
        clsMap[node.id] = 'active';
        var b = walk(node.right);
        clsMap[node.id] = 'active';

        memo[k] = a + b;
        clsMap[node.id] = 'done';
        push(st, [2], '合并结果：fib(' + k + ') = fib(' + (k - 1) + ') + fib(' + (k - 2) + ') = ' + a + ' + ' + b + ' = ' + (a + b),
          snap(node.id, clsMap, 'fib(' + k + ') = ' + (a + b)));
        return a + b;
      }
      var result = walk(tree);

      var totalCalls = 0;
      for (var key in visits) { if (visits.hasOwnProperty(key)) { totalCalls += visits[key]; } }
      var distinct = 0;
      for (var key2 in visits) { if (visits.hasOwnProperty(key2)) { distinct++; } }
      push(st, [], '递归结束：fib(' + n + ') = ' + result + '。共触发 ' + totalCalls + ' 次函数调用，而不同的子问题只有 ' + distinct +
        ' 个——这就是朴素递归 O(2^n) 的根源；如果每个 f(k) 只算一次（记忆化），只要 ' + distinct + ' 次，即 O(n)',
        snap(null, clsMap, '完成'));
      return st;
    },
    render: function (kr, s) {
      if (!s) {
        kr.html('__t', S.text(500, 280, '斐波那契（递归）：输入 n（2-6）后点击「开始演示」', 'vt'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 24, '斐波那契朴素递归：f(n) = f(n-1) + f(n-2)，基线 f(0)=0, f(1)=1', 'vt'));
      kr.html('__t2', S.text(500, 48, '金色 = 当前调用 · 灰色 = 重复子问题（第 2 次及以后进入）· 绿色 = 已算出值', 'vs'));

      DSV.drawTree(kr, s.tree, {
        top: 80, dy: 64, dx: 40,
        node: function (nd) {
          var cls = (s.clsMap && s.clsMap[nd.id]) || '';
          if (cls === '' && s.visits && s.visits[nd.k] > 1) { cls = 'dead'; }
          var v = s.memo[nd.k];
          return {
            inner: S.circle(0, 0, 19) + S.text(0, -3, 'f(' + nd.k + ')') + S.text(0, 14, v == null ? '?' : String(v), 'tag'),
            cls: cls
          };
        },
        edge: function (pa, ch) { return 'tree'; }
      });

      var y0 = 500;
      kr.html('__mh', S.text(500, y0 - 22, '记忆化表 memo（若加记忆化，每个子问题只算一次，O(n)）', 'vs'));
      var cw = 58, x0 = (1000 - (s.n + 1) * cw) / 2;
      for (var i = 0; i <= s.n; i++) {
        var v = s.memo[i];
        kr.g('m' + i, 'translate(' + (x0 + i * cw + cw / 2) + ',' + y0 + ')', 'k',
          '<rect class="cell ' + (v == null ? '' : 'done') + '" x="' + (-cw / 2 + 2) + '" y="-16" width="' + (cw - 4) + '" height="32" rx="4"/>' +
          S.text(0, 0, v == null ? '?' : v, 'cell-txt') +
          S.text(0, 26, 'f(' + i + ')', 'idx-txt'));
      }
      if (s.msg) { kr.html('__m', S.text(500, 600, s.msg, 'vs')); }
      kr.end();
    }
  });

})();
