/* ============================================================
   排序 · 鸡尾酒排序（srt-cocktail）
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
    id: 'srt-cocktail', name: '鸡尾酒排序', category: '排序',
    desc: '冒泡排序的双向版本：先从左到右把最大值推到右端，再从右到左把最小值推到左端，收缩两端边界直到某轮没有交换。对基本有序但两端有小元素的序列比冒泡快，稳定排序，平均/最坏 O(n²)，最好 O(n)。',
    code: [
      'cocktailSort(A):',                              // 0
      '  lo = 0; hi = n-1',                            // 1
      '  while lo < hi:',                               // 2
      '    swapped = false',                            // 3
      '    for i = lo to hi-1:',                       // 4
      '      if A[i] > A[i+1]: swap; swapped = true',   // 5
      '    hi = hi - 1',                                // 6
      '    for i = hi downto lo+1:',                   // 7
      '      if A[i-1] > A[i]: swap; swapped = true',  // 8
      '    lo = lo + 1',                                // 9
      '    if not swapped: break',                      // 10
      '  return A'                                      // 11
    ],
    inputs: IN, samples: SAM, random: RND,
    run: function (v) {
      var a = DSV.nums(v.arr, 16), n = a.length;
      if (n < 2) { return []; }
      var st = [], c = zeros(n), done = [];
      for (var q = 0; q < n; q++) { done.push(false); }
      function cc() { var o = []; for (var i = 0; i < n; i++) { o[i] = done[i] ? 'done' : (c[i] || ''); } return o; }
      function sn(idx, sub) { return { a: a.slice(), c: cc(), idx: idx || [], title: '鸡尾酒排序', sub: sub || '' }; }

      push(st, [0, 1], '开始鸡尾酒排序：lo = 0，hi = ' + (n - 1), sn());
      var lo = 0, hi = n - 1;
      while (lo < hi) {
        var swapped = false;
        c = zeros(n);
        push(st, [3, 4], '从左到右扫描 [' + lo + '…' + hi + ']：把最大值向右推',
          sn([{ i: lo, t: 'lo' }, { i: hi, t: 'hi' }], '左→右扫描'));
        for (var j = lo; j < hi; j++) {
          c = zeros(n); c[j] = 'compare'; c[j + 1] = 'compare';
          push(st, [5], '比较 A[' + j + ']=' + a[j] + ' 与 A[' + (j + 1) + ']=' + a[j + 1] + '：' +
            (a[j] > a[j + 1] ? a[j] + ' > ' + a[j + 1] + '，逆序交换' : '不交换'),
            sn([{ i: j, t: 'j' }, { i: j + 1, t: 'j+1' }], '左→右扫描'));
          if (a[j] > a[j + 1]) {
            var t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;
            swapped = true;
            c = zeros(n); c[j] = 'swap'; c[j + 1] = 'swap';
            push(st, [5], '交换后：[' + a.join(', ') + ']',
              sn([{ i: j, t: 'j', c: 1 }, { i: j + 1, t: 'j+1', c: 1 }], '左→右扫描'));
          }
        }
        done[hi] = true;
        hi--;
        push(st, [6], '左→右轮结束：A[' + (hi + 1) + '] 已就位（本轮最大值），hi 收缩为 ' + hi,
          sn([{ i: hi + 1, t: '就位' }], '右边界收缩'));
        if (!swapped || lo >= hi) { break; }

        swapped = false;
        c = zeros(n);
        push(st, [7, 8], '从右到左扫描 [' + lo + '…' + hi + ']：把最小值向左推',
          sn([{ i: lo, t: 'lo' }, { i: hi, t: 'hi' }], '右→左扫描'));
        for (var j2 = hi; j2 > lo; j2--) {
          c = zeros(n); c[j2 - 1] = 'compare'; c[j2] = 'compare';
          push(st, [8], '比较 A[' + (j2 - 1) + ']=' + a[j2 - 1] + ' 与 A[' + j2 + ']=' + a[j2] + '：' +
            (a[j2 - 1] > a[j2] ? a[j2 - 1] + ' > ' + a[j2] + '，逆序交换' : '不交换'),
            sn([{ i: j2 - 1, t: 'j-1' }, { i: j2, t: 'j' }], '右→左扫描'));
          if (a[j2 - 1] > a[j2]) {
            var t2 = a[j2 - 1]; a[j2 - 1] = a[j2]; a[j2] = t2;
            swapped = true;
            c = zeros(n); c[j2 - 1] = 'swap'; c[j2] = 'swap';
            push(st, [8], '交换后：[' + a.join(', ') + ']',
              sn([{ i: j2 - 1, t: 'j-1', c: 1 }, { i: j2, t: 'j', c: 1 }], '右→左扫描'));
          }
        }
        done[lo] = true;
        lo++;
        push(st, [9], '右→左轮结束：A[' + (lo - 1) + '] 已就位（本轮最小值），lo 收缩为 ' + lo,
          sn([{ i: lo - 1, t: '就位' }], '左边界收缩'));
        if (!swapped) { break; }
      }
      for (var m = 0; m < n; m++) { done[m] = true; }
      push(st, [10, 11], '排序完成：' + a.join(', '), sn([], '全部就位'));
      return st;
    },
    render: function (kr, s) { if (s) { drawArr(kr, s); } }
  });

})();
