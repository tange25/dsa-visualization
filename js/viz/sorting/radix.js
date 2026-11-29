/* ============================================================
   排序 · 基数排序（radix）
   自原 js/viz-sorting.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.sorting;
  var push = H.push, drawArr = H.drawArr, drawBuckets = H.drawBuckets;

  DSV.register({
    id: 'radix', name: '基数排序', category: '排序',
    desc: '非比较排序：从最低位到最高位，每一轮按当前位（0-9）把元素稳定地分配到 10 个队列中再依次收集。时间 O(d·(n+10))，d 为位数。',
    code: [
      'radixSort(A, d):',
      '  for p = 1, 10, 100, ... (每一位):',
      '    建 10 个空队列 Q[0..9]',
      '    for x in A (保持原顺序):',
      '      digit = (x / p) mod 10',
      '      Q[digit].enqueue(x)',
      '    按 Q[0]..Q[9] 的顺序把元素依次取回 A',
      '  return A'
    ],
    viewBox: '0 0 1000 720',
    inputs: [{ key: 'arr', label: '数组（非负整数）', def: '170,45,75,90,802,24,2,66', hint: '非负整数' }],
    samples: [
      { label: '示例：经典数据', values: { arr: '170,45,75,90,802,24,2,66' } },
      { label: '示例：位数相同', values: { arr: '321,145,678,910,234,567' } }
    ],
    random: function () {
      var n = DSV.ri(8, 12), o = [];
      for (var i = 0; i < n; i++) { o.push(DSV.ri(1, 999)); }
      return { arr: o.join(',') };
    },
    run: function (v) {
      var a = DSV.nums(v.arr, 20), n = a.length;
      if (!n) { return []; }
      var st = [], i;
      var max = Math.max.apply(null, a.concat([1]));
      var digits = String(max).length;
      var Q = [];
      for (i = 0; i < 10; i++) { Q.push([]); }
      function sn(sub, hi, hq) {
        return {
          a: a.slice(), c: (function () { var o = []; for (var t = 0; t < n; t++) { o[t] = (hi != null && hi === t) ? 'active' : ''; } return o; })(),
          idx: (hi != null) ? [{ i: hi, t: 'x' }] : [], title: '基数排序（共 ' + digits + ' 位）', sub: sub || '',
          Q: Q.map(function (q, qi) { return q.map(function (x) { return { v: x, cls: (hq != null && hq === qi) ? 'active' : '' }; }); })
        };
      }
      push(st, [0], '开始基数排序：最大数 ' + max + '，共 ' + digits + ' 位，从个位开始', sn('初始化', null, null));
      for (var p = 1, pass = 1; p <= Math.pow(10, digits - 1); p *= 10, pass++) {
        for (i = 0; i < 10; i++) { Q[i] = []; }
        push(st, [1, 2], '第 ' + pass + ' 轮：按第 ' + pass + ' 位（位权 ' + p + '）分配，清空 10 个队列', sn('第 ' + pass + ' 轮 · 分配'));
        for (i = 0; i < n; i++) {
          var d = Math.floor(a[i] / p) % 10;
          Q[d].push(a[i]);
          push(st, [4, 5], 'A[' + i + ']=' + a[i] + '，第 ' + pass + ' 位是 ' + d + '，入队 Q[' + d + ']', sn('第 ' + pass + ' 轮 · 分配', i, d));
        }
        push(st, [6], '分配完成，按 Q0→Q9 顺序收集：' + (function () { var o = []; for (var t = 0; t < 10; t++) { o = o.concat(Q[t]); } return o.join(', '); })(), sn('第 ' + pass + ' 轮 · 准备收集'));
        var idx = 0;
        for (var q = 0; q < 10; q++) {
          for (var k = 0; k < Q[q].length; k++) {
            a[idx] = Q[q][k];
            push(st, [6], '从 Q[' + q + '] 取出 ' + Q[q][k] + '，写回 A[' + idx + ']', sn('第 ' + pass + ' 轮 · 收集', idx, q));
            idx++;
          }
        }
        push(st, [6], '第 ' + pass + ' 轮结束：' + a.join(', '), sn('第 ' + pass + ' 轮完成'));
      }
      var done = []; for (i = 0; i < n; i++) { done.push('done'); }
      push(st, [7], '排序完成：' + a.join(', '), { a: a.slice(), c: done, title: '基数排序', sub: '全部就位', Q: Q.map(function (q) { return []; }) });
      return st;
    },
    render: function (kr, s) {
      if (!s) { return; }
      drawArr(kr, { a: s.a, c: s.c, idx: s.idx, title: s.title, sub: s.sub }, { baseY: 180, topY: 60, cw: 44 });
      drawBuckets(kr, s.Q, 310, { h: 330, title: '队列 Q0 … Q9（自底向上入队）' });
    }
  });

})();
