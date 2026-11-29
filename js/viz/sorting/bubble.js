/* ============================================================
   排序 · 冒泡排序（bubble）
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
    id: 'bubble', name: '冒泡排序', category: '排序',
    desc: '反复扫描数组，比较相邻元素，逆序就交换，使最大元素像气泡一样浮到末尾。稳定排序，最坏/平均 O(n²)，最好 O(n)。',
    code: [
      'bubbleSort(A):',
      '  n = A.length',
      '  for i = 0 to n-2:',
      '    swapped = false',
      '    for j = 0 to n-i-2:',
      '      if A[j] > A[j+1]:',
      '        swap(A[j], A[j+1])',
      '        swapped = true',
      '    if not swapped: break',
      '  return A'
    ],
    inputs: IN, samples: SAM, random: RND,
    run: function (v) {
      var a = DSV.nums(v.arr, 26), n = a.length;
      if (n < 2) { return []; }
      var st = [], c = zeros(n), done = [];
      for (var q = 0; q < n; q++) { done.push(false); }
      function cc() { var o = []; for (var i = 0; i < n; i++) { o[i] = done[i] ? 'done' : (c[i] || ''); } return o; }
      function sn(extra) {
        return { a: a.slice(), c: cc(), idx: (extra && extra.idx) || [], title: '冒泡排序', sub: (extra && extra.sub) || '' };
      }
      push(st, [0, 1], '开始冒泡排序：n = ' + n, sn());
      for (var i = 0; i < n - 1; i++) {
        push(st, [2, 3], '第 ' + (i + 1) + ' 轮：swapped = false，比较范围 0 … ' + (n - i - 1), sn({ sub: '第 ' + (i + 1) + ' 轮' }));
        var swapped = false;
        for (var j = 0; j < n - i - 1; j++) {
          c[j] = 'compare'; c[j + 1] = 'compare';
          push(st, [5], '比较 A[' + j + ']=' + a[j] + ' 与 A[' + (j + 1) + ']=' + a[j + 1] + '：' + a[j] +
            (a[j] > a[j + 1] ? ' > ' : ' ≤ ') + a[j + 1] + (a[j] > a[j + 1] ? '，逆序需要交换' : '，保持不动'),
            sn({ idx: [{ i: j, t: 'j' }, { i: j + 1, t: 'j+1' }], sub: '第 ' + (i + 1) + ' 轮' }));
          if (a[j] > a[j + 1]) {
            var t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; swapped = true;
            c[j] = 'swap'; c[j + 1] = 'swap';
            push(st, [6, 7], '交换 A[' + j + '] 与 A[' + (j + 1) + ']，swapped = true',
              sn({ idx: [{ i: j, t: 'j', c: 1 }, { i: j + 1, t: 'j+1', c: 1 }], sub: '第 ' + (i + 1) + ' 轮' }));
          }
          c[j] = ''; c[j + 1] = '';
        }
        done[n - 1 - i] = true;
        push(st, [8], '第 ' + (i + 1) + ' 轮结束：A[' + (n - 1 - i) + ']=' + a[n - 1 - i] + ' 已沉到末尾' +
          (swapped ? '' : '；本轮没有交换，数组已有序，提前结束'), sn({ sub: '第 ' + (i + 1) + ' 轮' }));
        if (!swapped) { for (var k = 0; k < n; k++) { done[k] = true; } break; }
      }
      for (var m = 0; m < n; m++) { done[m] = true; }
      push(st, [9], '排序完成：' + a.join(', '), sn({ sub: '全部就位' }));
      return st;
    },
    render: function (kr, s) { if (s) { drawArr(kr, s); } }
  });

})();
