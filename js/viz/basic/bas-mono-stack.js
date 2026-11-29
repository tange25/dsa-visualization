/* ============================================================
   基础结构 · 单调栈（下一个更大元素）（bas-mono-stack）
   自原 js/viz-basics.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.basic;
  var push = H.push, zeros = H.zeros, ACT_RUN = H.ACT_RUN;

  DSV.register({
    id: 'bas-mono-stack', name: '单调栈（下一个更大元素）', category: '基础结构',
    desc: '求数组中每个元素右边第一个比它大的元素（NGE）：从左到右扫描，栈里保存尚未找到答案的下标，且栈内对应值自底向上严格递增。当前元素比栈顶大时栈顶找到答案就弹出。每个元素入栈、出栈各一次，时间 O(n)，空间 O(n)。',
    viewBox: '0 0 1000 620',
    code: [
      'nge(A):',                                   // 0
      '  stack = []  // 存下标，对应值单调递增',      // 1
      '  for i = 0 to n-1:',                        // 2
      '    while stack 非空 且 A[栈顶] < A[i]:',    // 3
      '      j = stack.pop(); result[j] = A[i]',    // 4
      '    stack.push(i)',                          // 5
      '  剩余栈中元素 result = -1',                  // 6
      '  return result'                             // 7
    ],
    inputs: [{ key: 'arr', label: '数组', def: '2,1,2,4,3', hint: '逗号分隔数字' }],
    actions: ACT_RUN,
    samples: [
      { label: '示例：2,1,2,4,3', values: { arr: '2,1,2,4,3' } },
      { label: '示例：递减（答案全 -1）', values: { arr: '5,4,3,2,1' } },
      { label: '示例：1,3,2,4,5', values: { arr: '1,3,2,4,5' } }
    ],
    random: function () { return { arr: DSV.randArr(DSV.ri(5, 8), 1, 9).join(',') }; },
    run: function (v) {
      var a = DSV.nums(v.arr, 12), n = a.length;
      var st = [];
      if (n < 1) {
        return [{ code: [0], desc: '数组为空',
          snap: { a: [], c: [], stack: [], result: [], msg: '空输入', warn: true } }];
      }
      var stack = [], result = [], c = zeros(n), i;
      for (i = 0; i < n; i++) { result.push(null); }

      function snap(msg, warn) {
        return {
          a: a.slice(), c: c.slice(),
          stack: stack.slice(), result: result.slice(),
          msg: msg || '', warn: !!warn
        };
      }

      push(st, [0, 1], '开始求下一个更大元素：A = [' + a.join(', ') + ']，栈空，result 全部为 null',
        snap('初始化'));

      for (i = 0; i < n; i++) {
        c = zeros(n); c[i] = 'active';
        push(st, [2], 'i = ' + i + '，A[i] = ' + a[i] + '，与栈顶比较',
          snap('扫描 A[' + i + ']=' + a[i]));

        var poppedAny = false;
        while (stack.length && a[stack[stack.length - 1]] < a[i]) {
          var j = stack.pop();
          result[j] = a[i];
          poppedAny = true;
          push(st, [3, 4], '栈顶 A[' + j + '] = ' + a[j] + ' < A[' + i + '] = ' + a[i] +
            '，弹出 j=' + j + '，result[' + j + '] = ' + a[i] + '（右边第一个更大元素找到了）',
            snap('弹出 j=' + j));
        }
        if (!poppedAny) {
          push(st, [3], stack.length ?
            '栈顶 A[' + stack[stack.length - 1] + '] = ' + a[stack[stack.length - 1]] +
            ' ≥ A[' + i + ']=' + a[i] + '，不弹出' : '栈为空，直接入栈', snap('比较'));
        }

        stack.push(i);
        c = zeros(n);
        for (var t = 0; t < stack.length; t++) { c[stack[t]] = 'compare'; }
        c[i] = 'active';
        push(st, [5], '把下标 i=' + i + ' 压栈。栈内对应值自底向上严格递增：' +
          stack.map(function (x) { return 'A[' + x + ']=' + a[x]; }).join(' < '),
          snap('压入 i=' + i));
      }

      for (i = 0; i < stack.length; i++) { result[stack[i]] = -1; }
      c = zeros(n);
      for (i = 0; i < n; i++) { c[i] = 'done'; }
      push(st, [6, 7], '扫描结束，栈里剩余的 ' + stack.length + ' 个元素（' +
        stack.map(function (x) { return 'A[' + x + ']=' + a[x]; }).join(', ') +
        '）右边没有更大元素，result 置 -1。最终 result = [' + result.join(', ') + ']',
        snap('完成'));
      return st;
    },
    render: function (kr, s) {
      if (!s) {
        kr.html('__t', S.text(500, 280, '单调栈：输入数组后点击「开始演示」', 'vt'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 26, '单调栈：求每个元素右边第一个更大元素（NGE）', 'vt'));
      kr.html('__t2', S.text(500, 50, '金色 = 当前扫描的 i · 蓝色 = 在栈中等待答案 · 红色 = 刚找到答案被弹出', 'vs'));

      var a = s.a, n = a.length, i;
      var lay = DSV.barLayout(n, { baseY: 260, topY: 90, cw: 44 });
      var max = 1;
      for (i = 0; i < n; i++) { if (Math.abs(a[i]) > max) { max = Math.abs(a[i]); } }
      var maxH = 260 - 90 - 30;
      for (i = 0; i < n; i++) {
        var h = 22 + (Math.abs(a[i]) / max) * maxH;
        kr.g('b' + i, 'translate(' + lay[i].cx + ',260)', 'k',
          '<rect class="bar ' + (s.c[i] || '') + '" x="' + (-lay[i].w / 2) + '" y="' + (-h) +
          '" width="' + lay[i].w + '" height="' + h + '" rx="3"/>' +
          S.text(0, -h - 12, a[i], 'bar-val') + S.text(0, 18, i, 'idx-txt'));
      }

      kr.html('__sh', S.text(200, 330, '栈（存下标，对应值单调递增）', 'vs'));
      var stk = s.stack || [];
      for (i = 0; i < stk.length; i++) {
        var isTop = (i === stk.length - 1);
        kr.g('sk' + i, 'translate(200,' + (360 + i * 40) + ')', 'k',
          '<rect class="cell ' + (isTop ? 'active' : 'compare') + '" x="-42" y="-16" width="84" height="32" rx="4"/>' +
          S.text(0, 0, 'A[' + stk[i] + ']=' + a[stk[i]], 'cell-txt'));
      }
      if (!stk.length) { kr.html('__se', S.text(200, 380, '（空栈）', 'vs')); }

      kr.html('__rh', S.text(650, 330, 'result[i]：右边第一个更大元素', 'vs'));
      var res = s.result || [];
      var rcw = 56, rx0 = (1000 - res.length * rcw) / 2;
      for (i = 0; i < res.length; i++) {
        kr.g('r' + i, 'translate(' + (rx0 + i * rcw + rcw / 2) + ',380)', 'k',
          '<rect class="cell ' + (res[i] == null ? '' : 'done') + '" x="' + (-rcw / 2 + 2) + '" y="-16" width="' + (rcw - 4) + '" height="32" rx="4"/>' +
          S.text(0, 0, res[i] == null ? '?' : res[i], 'cell-txt') +
          S.text(0, 26, 'i=' + i, 'idx-txt'));
      }

      if (s.msg) { kr.html('__m', S.text(500, 560, s.msg, s.warn ? 'vwarn' : 'vs')); }
      kr.end();
    }
  });

})();
