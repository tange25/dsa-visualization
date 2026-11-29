/* ============================================================
   排序 · 桶排序（bucket）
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
    id: 'bucket', name: '桶排序', category: '排序',
    desc: '把元素按值域均匀分配到若干个桶里，每个桶内单独排序（这里用插入排序），再按桶序依次取出。数据均匀时可达 O(n+k)。',
    code: [
      'bucketSort(A, k):',
      '  n = A.length',
      '  建 k 个空桶 B[0..k-1]',
      '  for x in A:',
      '    B[ floor(x * k / (max+1)) ].add(x)',
      '  for b = 0 to k-1:',
      '    insertionSort(B[b])',
      '  按桶序把各桶元素依次写回 A',
      '  return A'
    ],
    viewBox: '0 0 1000 700',
    inputs: [{ key: 'arr', label: '数组（0-99）', def: '42,32,33,52,37,47,51,8,16,21', hint: '0-99 的整数' },
    { key: 'k', label: '桶数', def: '5', hint: '2-10' }],
    samples: [
      { label: '示例：均匀分布', values: { arr: '42,32,33,52,37,47,51,8,16,21', k: '5' } },
      { label: '示例：集中在低段', values: { arr: '3,7,12,9,18,2,15,11,6,20', k: '4' } }
    ],
    random: function () { return { arr: DSV.randArr(DSV.ri(10, 16), 0, 99).join(','), k: String(DSV.ri(4, 7)) }; },
    run: function (v) {
      var a = DSV.nums(v.arr, 24), n = a.length;
      if (!n) { return []; }
      var k = Math.max(1, Math.min(10, parseInt(v.k, 10) || 5));
      var st = [], buckets = [], i;
      for (i = 0; i < k; i++) { buckets.push([]); }
      var max = Math.max.apply(null, a.concat([1]));
      function sn(idx, sub, hi) {
        hi = hi || {};
        return {
          a: a.slice(), c: (function () { var o = []; for (var t = 0; t < n; t++) { o[t] = (hi.i === t) ? 'active' : ''; } return o; })(),
          idx: idx || [], title: '桶排序（k = ' + k + ' 个桶）', sub: sub || '',
          bks: buckets.map(function (b, bi) { return b.map(function (x) { return { v: x, cls: (hi.b === bi) ? 'active' : '' }; }); })
        };
      }
      push(st, [0, 1], '开始桶排序：n = ' + n + '，max = ' + max + '，桶数 k = ' + k, sn());
      for (i = 0; i < n; i++) {
        var b = Math.floor(a[i] * k / (max + 1));
        buckets[b].push(a[i]);
        push(st, [3, 4], '元素 ' + a[i] + ' 落入桶 B[' + b + ']（floor(' + a[i] + '×' + k + '/' + (max + 1) + ') = ' + b + '）',
          sn([{ i: i, t: 'x' }], '分配元素 ' + a[i], { i: i, b: b }));
      }
      push(st, [3, 4], '分配完成，各桶内容：' + buckets.map(function (b2, bi) { return 'B' + bi + '=[' + b2.join(',') + ']'; }).join(' '), sn());
      for (var bi = 0; bi < k; bi++) {
        push(st, [6], '对桶 B[' + bi + '] 做插入排序', sn([], '排序桶 B' + bi, { b: bi }));
        var arr = buckets[bi];
        for (var p = 1; p < arr.length; p++) {
          var key = arr[p], j = p - 1;
          while (j >= 0 && arr[j] > key) { arr[j + 1] = arr[j]; j--; }
          arr[j + 1] = key;
          push(st, [7], '桶 B[' + bi + '] 内插入 ' + key + ' → [' + arr.join(',') + ']', sn([], '排序桶 B' + bi, { b: bi }));
        }
      }
      var out = [];
      for (var q = 0; q < k; q++) { out = out.concat(buckets[q]); }
      push(st, [8], '按桶序拼接：' + out.join(', '), sn([], '拼接结果'));
      for (i = 0; i < n; i++) { a[i] = out[i]; }
      push(st, [9], '排序完成：' + a.join(', '), sn([], '全部就位'));
      return st;
    },
    render: function (kr, s) {
      if (!s) { return; }
      drawArr(kr, { a: s.a, c: s.c, idx: s.idx, title: s.title, sub: s.sub }, { baseY: 250, topY: 70, cw: 40 });
      drawBuckets(kr, s.bks, 360, { h: 300, title: '桶（自底向上入桶）' });
    }
  });

})();
