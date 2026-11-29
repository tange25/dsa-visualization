/* ============================================================
   排序 · 插入排序（insertion）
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
    id: 'insertion', name: '插入排序', category: '排序',
    desc: '把数组看成「已排序前缀 + 未排序后缀」，逐个把新元素插入到前缀中的合适位置。稳定排序，最好 O(n)，最坏 O(n²)。',
    code: [
      'insertionSort(A):',
      '  for i = 1 to n-1:',
      '    key = A[i]',
      '    j = i - 1',
      '    while j >= 0 and A[j] > key:',
      '      A[j+1] = A[j]',
      '      j = j - 1',
      '    A[j+1] = key',
      '  return A'
    ],
    inputs: IN, samples: SAM, random: RND,
    run: function (v) {
      var a = DSV.nums(v.arr, 26), n = a.length;
      if (n < 2) { return []; }
      var st = [], c = zeros(n), done = [];
      for (var q = 0; q < n; q++) { done.push(false); }
      done[0] = true;
      function cc() { var o = []; for (var i = 0; i < n; i++) { o[i] = done[i] ? 'done' : (c[i] || ''); } return o; }
      function sn(idx, sub, key) { return { a: a.slice(), c: cc(), idx: idx || [], title: '插入排序' + (key ? '（key = ' + key + '）' : ''), sub: sub || '' }; }
      push(st, [0], '开始插入排序：A[0] 视为长度 1 的已排序区间', sn([{ i: 0, t: '已序' }]));
      for (var i = 1; i < n; i++) {
        var key = a[i];
        c[i] = 'active';
        push(st, [1, 2], '取出 key = A[' + i + '] = ' + key + '，准备插入左侧已排序区间', sn([{ i: i, t: 'key' }], '处理第 ' + (i + 1) + ' 个元素', key));
        var j = i - 1;
        push(st, [3], '令 j = i - 1 = ' + j + '，从右往左找插入位置', sn([{ i: i, t: 'key' }, { i: j, t: 'j' }], '', key));
        var moved = false;
        while (j >= 0 && a[j] > key) {
          if (!moved) { c[i] = 'swap'; }
          c[j] = 'compare';
          push(st, [4], 'A[' + j + ']=' + a[j] + ' > key=' + key + '，需要右移', sn([{ i: j, t: 'j' }, { i: i, t: 'key' }], '', key));
          a[j + 1] = a[j];
          c[j] = 'done'; c[j + 1] = 'swap';
          push(st, [5, 6], '把 A[' + j + '] 右移到 A[' + (j + 1) + ']，j 递减为 ' + (j - 1), sn([{ i: j, t: 'j', c: 1 }, { i: j + 1, t: '←移' }], '', key));
          c[j] = 'done'; j--;
          moved = true;
        }
        a[j + 1] = key;
        c = zeros(n);
        for (var k = 0; k <= i; k++) { done[k] = true; }
        c[j + 1] = 'swap';
        push(st, [7], (j >= 0 ? 'A[' + j + ']=' + a[j] + ' ≤ key，停止' : 'j < 0，已到数组头部') + '，把 key 放入 A[' + (j + 1) + ']',
          sn([{ i: j + 1, t: '插入', c: 1 }], '前缀长度 ' + (i + 1), key));
        c = zeros(n);
      }
      push(st, [8], '排序完成：' + a.join(', '), sn([], '全部就位'));
      return st;
    },
    render: function (kr, s) { if (s) { drawArr(kr, s); } }
  });

})();
