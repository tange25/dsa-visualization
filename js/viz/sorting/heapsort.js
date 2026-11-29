/* ============================================================
   排序 · 堆排序（heapsort）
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
    id: 'heapsort', name: '堆排序', category: '排序',
    desc: '先把数组原地建成大顶堆，再反复把堆顶（最大值）与堆尾交换并缩小堆、向下调整。原地排序，时间 O(n log n)，不稳定。',
    code: [
      'heapSort(A):',
      '  n = A.length',
      '  for i = n/2-1 downto 0: siftDown(A, i, n)   // 建堆',
      '  for end = n-1 downto 1:',
      '    swap(A[0], A[end])',
      '    siftDown(A, 0, end)',
      '  return A',
      '',
      'siftDown(A, i, size):',
      '  while 2*i+1 < size:',
      '    c = 2*i+1                       // 左孩子',
      '    if c+1 < size and A[c+1] > A[c]: c = c+1',
      '    if A[i] >= A[c]: break',
      '    swap(A[i], A[c]); i = c'
    ],
    viewBox: '0 0 1000 760',
    inputs: IN, samples: SAM, random: RND,
    run: function (v) {
      var a = DSV.nums(v.arr, 20), n = a.length;
      if (n < 2) { return []; }
      var st = [], c = zeros(n), done = [];
      for (var q0 = 0; q0 < n; q0++) { done.push(false); }
      var tc = {};
      function cc() { var o = []; for (var i = 0; i < n; i++) { o[i] = done[i] ? 'done' : (c[i] || ''); } return o; }
      function sn(idx, sub, size) {
        return {
          a: a.slice(), c: cc(), idx: idx || [], title: '堆排序', sub: sub || '',
          tcls: DSV.clone(tc), size: size == null ? n : size
        };
      }

      function siftDown(i, size, phase) {
        push(st, [8], '向下调整：从 i = ' + i + '（值 ' + a[i] + '）开始，堆大小 ' + size, sn([{ i: i, t: 'i' }], phase, size));
        while (2 * i + 1 < size) {
          var ch = 2 * i + 1;
          c = zeros(n); c[i] = 'active'; c[ch] = 'compare'; if (ch + 1 < size) { c[ch + 1] = 'compare'; }
          tc = {}; tc[i] = 'active'; tc[ch] = 'compare'; if (ch + 1 < size) { tc[ch + 1] = 'compare'; }
          push(st, [9, 10], '左孩子 A[' + ch + ']=' + a[ch] + (ch + 1 < size ? '，右孩子 A[' + (ch + 1) + ']=' + a[ch + 1] : '，无右孩子'),
            sn([{ i: i, t: 'i' }, { i: ch, t: '左' }], phase, size));
          if (ch + 1 < size && a[ch + 1] > a[ch]) { ch = ch + 1; }
          tc = {}; tc[i] = 'active'; tc[ch] = 'path';
          c = zeros(n); c[i] = 'active'; c[ch] = 'path';
          push(st, [11], '选出更大的孩子 c = ' + ch + '（值 ' + a[ch] + '）', sn([{ i: i, t: 'i' }, { i: ch, t: 'c' }], phase, size));
          if (a[i] >= a[ch]) {
            push(st, [12], 'A[' + i + ']=' + a[i] + ' ≥ A[' + ch + ']=' + a[ch] + '，满足堆性质，调整结束', sn([{ i: i, t: 'i' }], phase, size));
            tc = {}; c = zeros(n);
            return;
          }
          var t = a[i]; a[i] = a[ch]; a[ch] = t;
          c = zeros(n); c[i] = 'swap'; c[ch] = 'swap';
          tc = {}; tc[i] = 'swap'; tc[ch] = 'swap';
          push(st, [13], 'A[' + i + '] < A[' + ch + ']，交换两者，i 下移到 ' + ch, sn([{ i: i, t: '↑', c: 1 }, { i: ch, t: 'i', c: 1 }], phase, size));
          i = ch;
        }
        tc = {}; c = zeros(n);
        push(st, [9], 'i = ' + i + ' 已是叶子，向下调整结束', sn([{ i: i, t: 'i' }], phase, size));
      }

      push(st, [0, 1], '开始堆排序：n = ' + n + '，第一步原地建大顶堆', sn());
      for (var i = Math.floor(n / 2) - 1; i >= 0; i--) {
        push(st, [2], '建堆：对下标 ' + i + '（最后一个非叶子）向下调整', sn([{ i: i, t: 'i' }], '建堆阶段'));
        siftDown(i, n, '建堆阶段');
      }
      var dd = []; for (var z = 0; z < n; z++) { dd.push(false); }
      push(st, [2], '大顶堆建好：堆顶 A[0] = ' + a[0] + ' 是最大值', sn([{ i: 0, t: '堆顶' }], '建堆完成'));

      for (var end = n - 1; end >= 1; end--) {
        c = zeros(n); c[0] = 'swap'; c[end] = 'swap';
        tc = {}; tc[0] = 'swap'; tc[end] = 'dead';
        push(st, [4], '交换堆顶 A[0]=' + a[0] + ' 与堆尾 A[' + end + ']=' + a[end] + '，最大值归位',
          sn([{ i: 0, t: '堆顶', c: 1 }, { i: end, t: '堆尾', c: 1 }], '排序阶段', end));
        var t2 = a[0]; a[0] = a[end]; a[end] = t2;
        done[end] = true;
        tc = {}; tc[end] = 'dead';
        push(st, [5], '堆大小缩小为 ' + end + '，对新的堆顶 A[0]=' + a[0] + ' 向下调整',
          sn([{ i: 0, t: '堆顶' }], '排序阶段', end));
        siftDown(0, end, '排序阶段');
      }
      for (var m = 0; m < n; m++) { done[m] = true; }
      tc = {};
      push(st, [6], '排序完成：' + a.join(', '), sn([], '全部就位', 0));
      return st;
    },
    render: function (kr, s) {
      if (!s) { return; }
      // 上方：堆的树形表示
      var n = s.a.length, size = s.size == null ? n : s.size;
      function build(i) {
        if (i >= n) { return null; }
        return { id: i, left: build(2 * i + 1), right: build(2 * i + 2) };
      }
      var root = build(0);
      DSV.drawTree(kr, root, {
        top: 64, dy: 76, dx: 44,
        node: function (nd) {
          var cls = (s.tcls && s.tcls[nd.id]) || '';
          if (nd.id >= size) { cls = 'dead'; }
          return { inner: S.circle(0, 0, 24) + S.text(0, 0, s.a[nd.id]) + S.text(0, 34, nd.id, 'idx-txt'), cls: cls };
        },
        edge: function (p, ch) { return (ch.id < size) ? 'tree' : 'dim'; }
      });
      kr.html('__hd', S.text(500, 24, '大顶堆（树形视图）', 'vt'));
      // 下方：数组
      drawArr(kr, { a: s.a, c: s.c, idx: s.idx, title: '', sub: s.sub || (s.size != null && s.size < n ? '堆大小 = ' + s.size + '，灰色为已出堆的已排序部分' : '') },
        { baseY: 640, topY: 400, cw: 44 });
      kr.html('__ad', S.text(500, 372, '数组视图', 'vt'));
    }
  });

})();
