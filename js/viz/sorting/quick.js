/* ============================================================
   排序 · 快速排序（quick）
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
    id: 'quick', name: '快速排序', category: '排序',
    desc: '分治法：选一个基准 pivot，把小于它的放左边、大于它的放右边（划分），再递归处理两侧。不稳定，平均 O(n log n)，最坏 O(n²)。这里使用 Lomuto 划分（取末元素为 pivot）。',
    code: [
      'quickSort(A, lo, hi):',
      '  if lo >= hi: return',
      '  p = partition(A, lo, hi)',
      '  quickSort(A, lo, p-1)',
      '  quickSort(A, p+1, hi)',
      '',
      'partition(A, lo, hi):',
      '  pivot = A[hi]',
      '  i = lo',
      '  for j = lo to hi-1:',
      '    if A[j] <= pivot:',
      '      swap(A[i], A[j]); i = i + 1',
      '  swap(A[i], A[hi])',
      '  return i'
    ],
    inputs: IN, samples: SAM, random: RND,
    run: function (v) {
      var a = DSV.nums(v.arr, 22), n = a.length;
      if (n < 2) { return []; }
      var st = [], c = zeros(n), done = [];
      for (var q = 0; q < n; q++) { done.push(false); }
      function cc() { var o = []; for (var i = 0; i < n; i++) { o[i] = done[i] ? 'done' : (c[i] || ''); } return o; }
      function sn(idx, sub) { return { a: a.slice(), c: cc(), idx: idx || [], title: '快速排序', sub: sub || '' }; }

      function partition(lo, hi) {
        var pivot = a[hi];
        c = zeros(n);
        c[hi] = 'active';
        push(st, [7, 8], '划分 [' + lo + '…' + hi + ']：pivot = A[' + hi + '] = ' + pivot + '，i = ' + lo,
          sn([{ i: hi, t: 'pivot' }, { i: lo, t: 'i' }], '划分 [' + lo + '…' + hi + ']'));
        var i = lo;
        for (var j = lo; j < hi; j++) {
          c = zeros(n); c[hi] = 'active'; c[j] = 'compare'; if (i < n) { c[i] = 'path'; }
          push(st, [10], 'j = ' + j + '：比较 A[' + j + ']=' + a[j] + ' 与 pivot=' + pivot + '：' +
            (a[j] <= pivot ? '≤ pivot，属于左区' : '> pivot，暂不处理'),
            sn([{ i: j, t: 'j' }, { i: i, t: 'i' }, { i: hi, t: 'pivot' }], '划分 [' + lo + '…' + hi + ']'));
          if (a[j] <= pivot) {
            var t = a[i]; a[i] = a[j]; a[j] = t;
            c = zeros(n); c[hi] = 'active'; c[i] = 'swap'; c[j] = 'swap';
            push(st, [11], '交换 A[' + i + '] 与 A[' + j + ']，i 前进到 ' + (i + 1) + '（i 左侧都是 ≤ pivot 的元素）',
              sn([{ i: i, t: 'i', c: 1 }, { i: j, t: 'j', c: 1 }, { i: hi, t: 'pivot' }], '划分 [' + lo + '…' + hi + ']'));
            i++;
          }
        }
        var t2 = a[i]; a[i] = a[hi]; a[hi] = t2;
        c = zeros(n); c[i] = 'swap'; c[hi] = 'swap';
        push(st, [12], '把 pivot 换到 A[' + i + ']，此时左边全 ≤ ' + pivot + '，右边全 > ' + pivot,
          sn([{ i: i, t: 'pivot 就位', c: 1 }], '划分 [' + lo + '…' + hi + ']'));
        done[i] = true;
        c = zeros(n);
        push(st, [13], '返回划分点 p = ' + i, sn([{ i: i, t: 'p' }], 'p = ' + i));
        return i;
      }

      function qs(lo, hi) {
        c = zeros(n);
        for (var t = lo; t <= hi; t++) { if (!done[t]) { c[t] = 'active'; } }
        push(st, [0, 1], '进入 quickSort(' + lo + ', ' + hi + ')' + (lo >= hi ? '：区间长度 ≤ 1，直接返回' : ''),
          sn([{ i: lo, t: 'lo' }, { i: hi, t: 'hi' }], '递归区间 [' + lo + '…' + hi + ']'));
        if (lo >= hi) { if (lo === hi) { done[lo] = true; } return; }
        push(st, [2], '对 [' + lo + '…' + hi + '] 做划分', sn([{ i: lo, t: 'lo' }, { i: hi, t: 'hi' }], '划分前'));
        var p = partition(lo, hi);
        push(st, [3], '递归排序左半 [' + lo + '…' + (p - 1) + ']', sn([{ i: p, t: 'p' }], '递归左半'));
        qs(lo, p - 1);
        push(st, [4], '递归排序右半 [' + (p + 1) + '…' + hi + ']', sn([{ i: p, t: 'p' }], '递归右半'));
        qs(p + 1, hi);
      }

      push(st, [0], '开始快速排序：n = ' + n, sn());
      qs(0, n - 1);
      for (var m = 0; m < n; m++) { done[m] = true; }
      push(st, [4], '排序完成：' + a.join(', '), sn([], '全部就位'));
      return st;
    },
    render: function (kr, s) { if (s) { drawArr(kr, s); } }
  });

})();
