/* ============================================================
   排序 · 梳排序（srt-comb）
   自原 js/viz-sorting.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.sorting;
  var push = H.push, zeros = H.zeros, drawArr = H.drawArr, IN = H.IN, SAM = H.SAM, RND = H.RND;

  DSV.register({
    id: 'srt-comb', name: '梳排序', category: '排序',
    desc: '冒泡排序的改进：比较间隔 gap 从 n 开始，每轮按 1.3 缩小（gap = floor(gap/1.3)），直到 gap=1 退化为相邻冒泡。大间隔时元素可以一次跳很远，比冒泡少很多次相邻交换。不稳定，平均约 O(n log n)，最坏 O(n²)。',
    code: [
      'combSort(A):',                                  // 0
      '  n = A.length',                                // 1
      '  gap = n',                                     // 2
      '  while gap > 1 or swapped:',                   // 3
      '    swapped = false',                           // 4
      '    gap = max(1, floor(gap / 1.3))',            // 5
      '    for i = 0 to n-gap-1:',                     // 6
      '      if A[i] > A[i+gap]: swap; swapped = true', // 7
      '  return A'                                     // 8
    ],
    inputs: IN, samples: SAM, random: RND,
    run: function (v) {
      var a = DSV.nums(v.arr, 16), n = a.length;
      if (n < 2) { return []; }
      var st = [], c = zeros(n);
      function sn(idx, sub) { return { a: a.slice(), c: c.slice(), idx: idx || [], title: '梳排序', sub: sub || '' }; }

      push(st, [0, 1, 2], '开始梳排序：n = ' + n + '，初始间隔 gap = ' + n, sn());
      var gap = n;
      var swapped = true;
      while (gap > 1 || swapped) {
        swapped = false;
        gap = Math.max(1, Math.floor(gap / 1.3));
        c = zeros(n);
        push(st, [5, 6], '新一轮：gap = floor(上轮 gap / 1.3) = ' + gap +
          (gap === 1 ? '（gap=1，退化为相邻比较，即冒泡）' : ''),
          sn([], 'gap = ' + gap));
        for (var i = 0; i < n - gap; i++) {
          c = zeros(n); c[i] = 'compare'; c[i + gap] = 'compare';
          push(st, [7], '比较 A[' + i + ']=' + a[i] + ' 与 A[' + (i + gap) + ']=' + a[i + gap] +
            '（相隔 ' + gap + '）：' + (a[i] > a[i + gap] ? '逆序，交换' : '不交换'),
            sn([{ i: i, t: 'i' }, { i: i + gap, t: 'i+' + gap }], 'gap = ' + gap));
          if (a[i] > a[i + gap]) {
            var t = a[i]; a[i] = a[i + gap]; a[i + gap] = t;
            swapped = true;
            c = zeros(n); c[i] = 'swap'; c[i + gap] = 'swap';
            push(st, [7], '交换后：[' + a.join(', ') + ']',
              sn([{ i: i, t: 'i', c: 1 }, { i: i + gap, t: 'i+' + gap, c: 1 }], 'gap = ' + gap));
          }
        }
        if (!swapped && gap === 1) { break; }
      }
      var d = zeros(n); for (var m = 0; m < n; m++) { d[m] = 'done'; }
      push(st, [8], '排序完成：' + a.join(', '), { a: a.slice(), c: d, title: '梳排序', sub: '全部就位' });
      return st;
    },
    render: function (kr, s) { if (s) { drawArr(kr, s); } }
  });

})();
