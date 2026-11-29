/* ============================================================
   排序 · 希尔排序（shell）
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
    id: 'shell', name: '希尔排序', category: '排序',
    desc: '按逐渐缩小的间隔 gap 对「分组子数组」做插入排序，最后 gap=1 时退化为普通插入排序。不稳定，时间复杂度约 O(n^1.3)~O(n²)。',
    code: [
      'shellSort(A):',
      '  n = A.length',
      '  for gap = n/2; gap > 0; gap = gap/2:',
      '    for i = gap to n-1:',
      '      key = A[i]; j = i',
      '      while j >= gap and A[j-gap] > key:',
      '        A[j] = A[j-gap]',
      '        j = j - gap',
      '      A[j] = key',
      '  return A'
    ],
    inputs: IN, samples: SAM, random: RND,
    run: function (v) {
      var a = DSV.nums(v.arr, 26), n = a.length;
      if (n < 2) { return []; }
      var st = [], c = zeros(n);
      function sn(idx, sub) { return { a: a.slice(), c: c.slice(), idx: idx || [], title: '希尔排序', sub: sub || '' }; }
      push(st, [0, 1], '开始希尔排序：n = ' + n, sn());
      for (var gap = Math.floor(n / 2); gap > 0; gap = Math.floor(gap / 2)) {
        c = zeros(n);
        push(st, [2], '取间隔 gap = ' + gap + '，把下标同余的元素分为一组，共 ' + gap + ' 组', sn([], 'gap = ' + gap));
        for (var i = gap; i < n; i++) {
          var key = a[i], j = i;
          c[i] = 'active';
          push(st, [3, 4], 'i = ' + i + '，key = A[' + i + '] = ' + key + '，同组前一个元素是 A[' + (i - gap) + ']',
            sn([{ i: i, t: 'i' }, { i: i - gap, t: 'i-gap' }], 'gap = ' + gap));
          while (j >= gap && a[j - gap] > key) {
            c[j - gap] = 'compare';
            push(st, [5], 'A[' + (j - gap) + ']=' + a[j - gap] + ' > key=' + key + '，需要后移',
              sn([{ i: j - gap, t: '比较' }, { i: j, t: 'j' }], 'gap = ' + gap));
            a[j] = a[j - gap];
            c[j] = 'swap'; c[j - gap] = 'done';
            push(st, [6, 7], 'A[' + (j - gap) + '] 移到 A[' + j + ']，j = ' + (j - gap),
              sn([{ i: j, t: 'j', c: 1 }], 'gap = ' + gap));
            j -= gap;
          }
          a[j] = key;
          c = zeros(n); c[j] = 'swap';
          push(st, [8], '把 key=' + key + ' 放入 A[' + j + ']',
            sn([{ i: j, t: '放入', c: 1 }], 'gap = ' + gap));
          c = zeros(n);
        }
        c = zeros(n);
        push(st, [2], 'gap = ' + gap + ' 的分组插入排序完成：' + a.join(', '), sn([], 'gap = ' + gap + ' 完成'));
      }
      var d = zeros(n); for (var m = 0; m < n; m++) { d[m] = 'done'; }
      push(st, [9], '排序完成（最后 gap=1 相当于一次插入排序）：' + a.join(', '), { a: a.slice(), c: d, title: '希尔排序', sub: '全部就位' });
      return st;
    },
    render: function (kr, s) { if (s) { drawArr(kr, s); } }
  });

})();
