/* ============================================================
   排序 · 归并排序（merge）
   自原 js/viz-sorting.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.sorting;
  var push = H.push, zeros = H.zeros, drawArr = H.drawArr, drawRow = H.drawRow, IN = H.IN,
      SAM = H.SAM, RND = H.RND;

  DSV.register({
    id: 'merge', name: '归并排序', category: '排序',
    desc: '分治法：把数组递归地一分为二分别排序，再把两个有序段合并。稳定排序，时间 O(n log n)，需要 O(n) 辅助空间。',
    code: [
      'mergeSort(A, lo, hi):',
      '  if lo >= hi: return',
      '  mid = (lo + hi) / 2',
      '  mergeSort(A, lo, mid)',
      '  mergeSort(A, mid+1, hi)',
      '  merge(A, lo, mid, hi)',
      '',
      'merge(A, lo, mid, hi):',
      '  L = A[lo..mid]; R = A[mid+1..hi]',
      '  i = 0; j = 0; k = lo',
      '  while i < |L| and j < |R|:',
      '    if L[i] <= R[j]: A[k++] = L[i++]',
      '    else:            A[k++] = R[j++]',
      '  剩余元素直接拷回 A'
    ],
    viewBox: '0 0 1000 620',
    inputs: IN, samples: SAM, random: RND,
    run: function (v) {
      var a = DSV.nums(v.arr, 22), n = a.length;
      if (n < 2) { return []; }
      var st = [], c = zeros(n);
      function sn(idx, sub, seg, out) {
        return { a: a.slice(), c: c.slice(), idx: idx || [], title: '归并排序', sub: sub || '', seg: seg, out: out };
      }

      function merge(lo, mid, hi) {
        var L = a.slice(lo, mid + 1), R = a.slice(mid + 1, hi + 1);
        c = zeros(n);
        for (var t = lo; t <= mid; t++) { c[t] = 'compare'; }
        for (var t2 = mid + 1; t2 <= hi; t2++) { c[t2] = 'active'; }
        push(st, [8, 9], '合并区间 [' + lo + '…' + hi + ']：左段 ' + L.join(',') + '，右段 ' + R.join(',') + '，i=0, j=0, k=' + lo,
          sn([{ i: lo, t: 'lo' }, { i: mid, t: 'mid' }, { i: hi, t: 'hi' }], '合并 [' + lo + '…' + hi + ']', { lo: lo, mid: mid, hi: hi },
            { L: L.map(function (x) { return { v: x, cls: 'compare' }; }), R: R.map(function (x) { return { v: x, cls: 'active' }; }), k: -1 }));
        var i = 0, j = 0, k = lo;
        var out = zeros(hi - lo + 1);
        while (i < L.length && j < R.length) {
          c = zeros(n);
          for (var t3 = lo; t3 <= hi; t3++) { c[t3] = (t3 <= mid) ? 'compare' : 'active'; }
          if (lo + i <= mid) { c[lo + i] = 'path'; }
          if (mid + 1 + j <= hi) { c[mid + 1 + j] = 'path'; }
          c[k] = 'swap';
          push(st, [11], '比较 L[' + i + ']=' + L[i] + ' 与 R[' + j + ']=' + R[j] + '：' + (L[i] <= R[j] ? 'L 更小（相等取左，保证稳定）' : 'R 更小'),
            sn([{ i: Math.min(n - 1, lo + i), t: 'i' }, { i: Math.min(n - 1, mid + 1 + j), t: 'j' }, { i: k, t: 'k', c: 1 }],
              '合并 [' + lo + '…' + hi + ']', { lo: lo, mid: mid, hi: hi },
              { L: L.map(function (x, q) { return { v: x, cls: q === i ? 'path' : 'compare' }; }), R: R.map(function (x, q) { return { v: x, cls: q === j ? 'path' : 'active' }; }), k: k - lo }));
          if (L[i] <= R[j]) { a[k] = L[i]; out[k - lo] = L[i]; i++; }
          else { a[k] = R[j]; out[k - lo] = R[j]; j++; }
          k++;
          c = zeros(n);
          for (var t4 = lo; t4 < k; t4++) { c[t4] = 'done'; }
          c[k - 1] = 'swap';
          push(st, [12], '写入 A[' + (k - 1) + '] = ' + a[k - 1] + '，k 前进到 ' + k,
            sn([{ i: k - 1, t: 'k', c: 1 }], '合并 [' + lo + '…' + hi + ']', { lo: lo, mid: mid, hi: hi },
              { L: L.map(function (x, q) { return { v: x, cls: q < i ? 'done' : 'compare' }; }), R: R.map(function (x, q) { return { v: x, cls: q < j ? 'done' : 'active' }; }), k: k - 1 - lo }));
        }
        while (i < L.length) {
          a[k] = L[i]; out[k - lo] = L[i];
          push(st, [13], '右段已用完，把左段剩余 L[' + i + ']=' + L[i] + ' 拷入 A[' + k + ']',
            sn([{ i: k, t: 'k', c: 1 }], '合并 [' + lo + '…' + hi + ']', { lo: lo, mid: mid, hi: hi },
              { L: L.map(function (x, q) { return { v: x, cls: q <= i ? 'done' : 'compare' }; }), R: R.map(function (x, q) { return { v: x, cls: q < j ? 'done' : 'active' }; }), k: k - lo }));
          i++; k++;
        }
        while (j < R.length) {
          a[k] = R[j]; out[k - lo] = R[j];
          push(st, [13], '左段已用完，把右段剩余 R[' + j + ']=' + R[j] + ' 拷入 A[' + k + ']',
            sn([{ i: k, t: 'k', c: 1 }], '合并 [' + lo + '…' + hi + ']', { lo: lo, mid: mid, hi: hi },
              { L: L.map(function (x, q) { return { v: x, cls: q < i ? 'done' : 'compare' }; }), R: R.map(function (x, q) { return { v: x, cls: q <= j ? 'done' : 'active' }; }), k: k - lo }));
          j++; k++;
        }
        c = zeros(n);
        for (var t5 = lo; t5 <= hi; t5++) { c[t5] = 'done'; }
        push(st, [13], '区间 [' + lo + '…' + hi + '] 合并完成 → ' + a.slice(lo, hi + 1).join(','),
          sn([], '[' + lo + '…' + hi + '] 有序', { lo: lo, mid: mid, hi: hi },
            { L: L.map(function (x) { return { v: x, cls: 'done' }; }), R: R.map(function (x) { return { v: x, cls: 'done' }; }), k: -1 }));
      }

      function ms(lo, hi) {
        c = zeros(n);
        for (var t = lo; t <= hi; t++) { c[t] = 'active'; }
        push(st, [0, 1], '进入 mergeSort(' + lo + ', ' + hi + ')' + (lo >= hi ? '：区间长度 ≤ 1，直接返回' : ''),
          sn([{ i: lo, t: 'lo' }, { i: hi, t: 'hi' }], '分解 [' + lo + '…' + hi + ']'));
        if (lo >= hi) { c = zeros(n); return; }
        var mid = Math.floor((lo + hi) / 2);
        push(st, [2], 'mid = ' + mid + '，把区间分为 [' + lo + '…' + mid + '] 与 [' + (mid + 1) + '…' + hi + ']',
          sn([{ i: lo, t: 'lo' }, { i: mid, t: 'mid' }, { i: hi, t: 'hi' }], '分解 [' + lo + '…' + hi + ']'));
        push(st, [3], '递归排序左半段 [' + lo + '…' + mid + ']', sn([{ i: lo, t: 'lo' }, { i: mid, t: 'mid' }], '递归左半'));
        ms(lo, mid);
        push(st, [4], '递归排序右半段 [' + (mid + 1) + '…' + hi + ']', sn([{ i: mid + 1, t: 'mid+1' }, { i: hi, t: 'hi' }], '递归右半'));
        ms(mid + 1, hi);
        push(st, [5], '左右两段都已有序，开始合并', sn([], '准备合并'));
        merge(lo, mid, hi);
      }

      push(st, [0], '开始归并排序：n = ' + n, sn());
      ms(0, n - 1);
      var d = zeros(n); for (var m = 0; m < n; m++) { d[m] = 'done'; }
      push(st, [5], '排序完成：' + a.join(', '), { a: a.slice(), c: d, title: '归并排序', sub: '全部就位' });
      return st;
    },
    render: function (kr, s) {
      if (!s) { return; }
      drawArr(kr, { a: s.a, c: s.c, idx: s.idx, title: s.title, sub: s.sub }, { baseY: 380, topY: 80, cw: 44 });
      if (s.out) {
        drawRow(kr, '__L', '左段 L', s.out.L, 470);
        drawRow(kr, '__R', '右段 R', s.out.R, 530);
        var cells = [];
        for (var i = 0; i < (s.out.L.length + s.out.R.length); i++) {
          var done = false;
          cells.push({ v: '·', cls: i === s.out.k ? 'swap' : '' });
        }
        drawRow(kr, '__O', '合并输出（k 指向当前写入位置）', cells, 590);
      }
    }
  });

})();
