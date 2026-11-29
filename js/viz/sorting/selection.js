/* ============================================================
   排序 · 选择排序（selection）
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
    id: 'selection', name: '选择排序', category: '排序',
    desc: '每一轮在未排序区间里线性扫描找出最小值，再与区间首元素交换。不稳定排序，比较次数恒为 O(n²)，交换次数 O(n)。',
    code: [
      'selectionSort(A):',
      '  n = A.length',
      '  for i = 0 to n-2:',
      '    min = i',
      '    for j = i+1 to n-1:',
      '      if A[j] < A[min]: min = j',
      '    if min != i: swap(A[i], A[min])',
      '  return A'
    ],
    inputs: IN, samples: SAM, random: RND,
    run: function (v) {
      var a = DSV.nums(v.arr, 26), n = a.length;
      if (n < 2) { return []; }
      var st = [], c = zeros(n), done = [];
      for (var q = 0; q < n; q++) { done.push(false); }
      function cc() { var o = []; for (var i = 0; i < n; i++) { o[i] = done[i] ? 'done' : (c[i] || ''); } return o; }
      function sn(idx, sub) { return { a: a.slice(), c: cc(), idx: idx || [], title: '选择排序', sub: sub || '' }; }
      push(st, [0, 1], '开始选择排序：n = ' + n, sn());
      for (var i = 0; i < n - 1; i++) {
        var min = i;
        c[i] = 'active';
        push(st, [2, 3], '第 ' + (i + 1) + ' 轮：假设最小值在位置 i = ' + i + '（值 ' + a[i] + '）', sn([{ i: i, t: 'i' }, { i: min, t: 'min' }], '第 ' + (i + 1) + ' 轮'));
        for (var j = i + 1; j < n; j++) {
          if (c[min] === 'active') { c[min] = 'path'; }
          c[j] = 'compare';
          push(st, [5], '比较 A[' + j + ']=' + a[j] + ' 与当前最小值 A[' + min + ']=' + a[min] + '：' +
            (a[j] < a[min] ? '更小，更新 min = ' + j : '不小于当前最小值，min 不变'),
            sn([{ i: i, t: 'i' }, { i: j, t: 'j' }, { i: min, t: 'min' }], '第 ' + (i + 1) + ' 轮'));
          if (a[j] < a[min]) { c[min] = ''; min = j; c[min] = 'active'; }
          else { c[j] = ''; }
        }
        if (min !== i) {
          var t = a[i]; a[i] = a[min]; a[min] = t;
          c[i] = 'swap'; c[min] = 'swap';
          push(st, [6], '把最小值 A[' + min + '] 与 A[' + i + '] 交换，A[' + i + '] 归位',
            sn([{ i: i, t: 'i', c: 1 }, { i: min, t: 'min', c: 1 }], '第 ' + (i + 1) + ' 轮'));
        } else {
          push(st, [6], 'min == i，A[' + i + '] 本身就是最小值，无需交换', sn([{ i: i, t: 'i' }], '第 ' + (i + 1) + ' 轮'));
        }
        c = zeros(n); done[i] = true;
      }
      for (var m = 0; m < n; m++) { done[m] = true; }
      push(st, [7], '排序完成：' + a.join(', '), sn([], '全部就位'));
      return st;
    },
    render: function (kr, s) { if (s) { drawArr(kr, s); } }
  });

})();
