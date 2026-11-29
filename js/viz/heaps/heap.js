/* ============================================================
   堆结构 · 二叉堆（最小堆）（heap）
   自原 js/viz-heaps.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.heaps;
  var push = H.push;

  /* ---------------- 本主题私有助手 ---------------- */
  function zeros(n) { var a = []; for (var i = 0; i < n; i++) { a.push(''); } return a; }

  var HEAP_CODE = [
    '// 最小堆：父结点的值 ≤ 两个孩子的值，根结点为最小值',
    'buildHeap(A):',                       // 0
    '  for i = n/2-1 downto 0: siftDown(A, i, n)', // 1
    '',
    'insert(x):',                          // 3
    '  A[n] = x; n = n+1',                 // 4
    '  percolateUp(n-1)',                  // 5
    '',
    'deleteMin():',                        // 7
    '  swap(A[0], A[n-1]); n = n-1',       // 8
    '  siftDown(A, 0, n)',                 // 9
    '',
    'siftDown(A, i, size):',               // 11
    '  while 2*i+1 < size:',
    '    c = 较小的孩子',                   // 13
    '    if A[i] <= A[c]: break',
    '    swap(A[i], A[c]); i = c',
    '',
    'percolateUp(i):',                     // 17
    '  while i>0 and A[i] < A[(i-1)/2]:',
    '    swap(A[i], A[(i-1)/2]); i = (i-1)/2'
  ];

  function heapSnap(a, c, tcls, title, sub, size) {
    return { a: a.slice(), c: (c || zeros(a.length)).slice(), tcls: tcls || {}, title: title || '', sub: sub || '', size: (size == null ? a.length : size) };
  }

  function heapFind(a, val) {
    for (var i = 0; i < a.length; i++) { if (a[i] === val) { return i; } }
    return -1;
  }

  DSV.register({
    id: 'heap', name: '二叉堆（最小堆）', category: '堆结构',
    desc: '数组实现的完全二叉树最小堆。支持建堆（自底向上 siftDown，O(n)）、插入（上滤）、删除最小值（下滤）、减小关键字（上滤）。堆顶恒为最小值，取最小 O(1)、插入/删除 O(log n)。',
    code: HEAP_CODE,
    viewBox: '0 0 1000 720',
    inputs: [{ key: 'init', label: '初始序列', def: '20,15,30,18,25,12,40', hint: '逗号分隔的数字' }],
    actions: [
      { key: 'build', label: '建堆', primary: true },
      { key: 'insert', label: '插入', arg: { label: '值', def: '10' } },
      { key: 'deleteMin', label: '删除最小值' },
      { key: 'decreaseKey', label: '减小关键字', arg: { label: '值,新值', def: '30,8' } },
      { key: 'findMin', label: '查看最小值' }
    ],
    samples: [
      { label: '示例：随机小堆', values: { init: '20,15,30,18,25,12,40' } },
      { label: '示例：逆序', values: { init: '9,8,7,6,5,4,3,2,1' } }
    ],
    random: function () { return { init: DSV.randArr(DSV.ri(7, 11), 1, 99).join(',') }; },
    run: function (v, action, state) {
      var a, st = [], self = this;
      function ensure() {
        if (!state || !state.a) { a = DSV.nums(v.init, 30); }
        else { a = state.a.slice(); }
        state = { a: a };
      }
      ensure();
      var n = a.length;
      var L = { build: [1], ins: [4, 5], del: [8, 9], sift: [11, 13, 14, 15], up: [17, 18] };

      function siftDown(i, size, phase) {
        while (2 * i + 1 < size) {
          var ch = 2 * i + 1;
          var c = zeros(size); c[i] = 'active'; c[ch] = 'compare';
          if (ch + 1 < size) { c[ch + 1] = 'compare'; }
          var tcls = {}; tcls[i] = 'active'; tcls[ch] = 'compare'; if (ch + 1 < size) { tcls[ch + 1] = 'compare'; }
          push(st, [12, 13], '比较 A[' + i + ']=' + a[i] + ' 与其孩子' + (ch + 1 < size ? '（左 ' + a[ch] + '，右 ' + a[ch + 1] + '）' : '（仅左孩子 ' + a[ch] + '）'),
            heapSnap(a, c, tcls, '二叉堆', phase, size));
          if (ch + 1 < size && a[ch + 1] < a[ch]) { ch = ch + 1; }
          tcls = {}; tcls[i] = 'active'; tcls[ch] = 'path';
          push(st, [13], '较小的孩子是 A[' + ch + ']=' + a[ch], heapSnap(a, (function () { var z = zeros(size); z[i] = 'active'; z[ch] = 'path'; return z; })(), tcls, '二叉堆', phase, size));
          if (a[i] <= a[ch]) {
            push(st, [14], 'A[' + i + ']=' + a[i] + ' ≤ A[' + ch + ']=' + a[ch] + '，满足最小堆性质，停止下滤',
              heapSnap(a, (function () { var z = zeros(size); z[i] = 'done'; return z; })(), { i: 'done' }, '二叉堆', phase, size));
            break;
          }
          var t = a[i]; a[i] = a[ch]; a[ch] = t;
          var cc = zeros(size); cc[i] = 'swap'; cc[ch] = 'swap';
          var tt = {}; tt[i] = 'swap'; tt[ch] = 'swap';
          push(st, [15], '交换 A[' + i + '] 与 A[' + ch + ']，i 下移到 ' + ch, heapSnap(a, cc, tt, '二叉堆', phase, size));
          i = ch;
        }
      }

      if (action.key === 'build') {
        if (n < 1) { return []; }
        push(st, [0], '开始建堆：n = ' + n + '，采用自底向上的 siftDown（O(n)）', heapSnap(a, null, {}, '二叉堆', '建堆阶段', n));
        for (var i = Math.floor(n / 2) - 1; i >= 0; i--) {
          push(st, [1], '对下标 ' + i + '（最后一个非叶子结点）向下调整', heapSnap(a, (function () { var z = zeros(n); z[i] = 'active'; return z; })(), { i: 'active' }, '二叉堆', '建堆阶段', n));
          siftDown(i, n, '建堆阶段');
        }
        push(st, [1], '建堆完成：堆顶 A[0] = ' + a[0] + ' 为最小值', heapSnap(a, (function () { var z = zeros(n); z[0] = 'done'; return z; })(), { 0: 'done' }, '二叉堆', '建堆完成', n));
        return { steps: st, state: { a: a.slice() } };
      }

      if (action.key === 'insert') {
        var x = Number(action.arg);
        if (!isFinite(x)) { push(st, [3], '请输入合法的插入值。', heapSnap(a, null, {}, '二叉堆', '插入', n)); return { steps: st, state: { a: a.slice() } }; }
        a.push(x); n = a.length;
        push(st, [4], '把 ' + x + ' 追加到数组末尾 A[' + (n - 1) + ']', heapSnap(a, (function () { var z = zeros(n); z[n - 1] = 'active'; return z; })(), { [n - 1]: 'active' }, '二叉堆', '插入 ' + x, n));
        var i2 = n - 1;
        while (i2 > 0) {
          var p = Math.floor((i2 - 1) / 2);
          var c = zeros(n); c[i2] = 'compare'; c[p] = 'compare';
          var tcls = {}; tcls[i2] = 'compare'; tcls[p] = 'compare';
          push(st, [17], '比较 A[' + i2 + ']=' + a[i2] + ' 与父结点 A[' + p + ']=' + a[p], heapSnap(a, c, tcls, '二叉堆', '上滤 ' + x, n));
          if (a[i2] >= a[p]) {
            push(st, [17], 'A[' + i2 + ']=' + a[i2] + ' ≥ A[' + p + ']=' + a[p] + '，满足堆性质，停止上滤', heapSnap(a, (function () { var z = zeros(n); z[i2] = 'done'; return z; })(), { [i2]: 'done' }, '二叉堆', '插入完成', n));
            break;
          }
          var t = a[i2]; a[i2] = a[p]; a[p] = t;
          var cc = zeros(n); cc[i2] = 'swap'; cc[p] = 'swap';
          var tt = {}; tt[i2] = 'swap'; tt[p] = 'swap';
          push(st, [18], 'A[' + i2 + '] < A[' + p + ']，交换，i 上移到父结点 ' + p, heapSnap(a, cc, tt, '二叉堆', '上滤 ' + x, n));
          i2 = p;
        }
        push(st, [18], '插入 ' + x + ' 完成：堆顶仍为 ' + a[0], heapSnap(a, (function () { var z = zeros(n); z[0] = 'done'; return z; })(), { 0: 'done' }, '二叉堆', '插入完成', n));
        return { steps: st, state: { a: a.slice() } };
      }

      if (action.key === 'deleteMin') {
        if (n < 1) { push(st, [7], '堆为空，无法删除最小值。', heapSnap(a, null, {}, '二叉堆', '空堆', 0)); return { steps: st, state: { a: [] } }; }
        var minV = a[0];
        push(st, [7], '堆顶 A[0] = ' + minV + ' 为最小值，将被删除', heapSnap(a, (function () { var z = zeros(n); z[0] = 'active'; return z; })(), { 0: 'active' }, '二叉堆', '删除最小值', n));
        var last = a[n - 1];
        a[0] = last; a.pop(); n = a.length;
        var c = zeros(Math.max(n, 1)); if (n) { c[0] = 'swap'; }
        push(st, [8], '把堆尾 ' + last + ' 移到堆顶 A[0]，堆大小变为 ' + n, heapSnap(a, c, { 0: 'swap' }, '二叉堆', '删除最小值', n));
        if (n > 0) { siftDown(0, n, '删除最小值'); }
        push(st, [9], '删除最小值 ' + minV + ' 完成' + (n ? '：新的堆顶为 ' + a[0] : '：堆已空'), heapSnap(a, (function () { var z = zeros(n); if (n) { z[0] = 'done'; } return z; })(), n ? { 0: 'done' } : {}, '二叉堆', '删除完成', n));
        return { steps: st, state: { a: a.slice() } };
      }

      if (action.key === 'decreaseKey') {
        var parts = String(action.arg).split(/[,\s，]+/).map(Number);
        var oldV = parts[0], newV = parts[1];
        if (!isFinite(oldV) || !isFinite(newV)) { push(st, [17], '请输入「原值,新值」。', heapSnap(a, null, {}, '二叉堆', '减小关键字', n)); return { steps: st, state: { a: a.slice() } }; }
        var idx = heapFind(a, oldV);
        if (idx < 0) { push(st, [17], '堆中不存在值 ' + oldV + '。', heapSnap(a, null, {}, '二叉堆', '减小关键字', n)); return { steps: st, state: { a: a.slice() } }; }
        if (newV >= oldV) { push(st, [17], '新值 ' + newV + ' 必须严格小于原值 ' + oldV + ' 才叫“减小”。', heapSnap(a, null, {}, '二叉堆', '减小关键字', n)); return { steps: st, state: { a: a.slice() } }; }
        a[idx] = newV;
        push(st, [17], '将 A[' + idx + '] 由 ' + oldV + ' 减小为 ' + newV, heapSnap(a, (function () { var z = zeros(n); z[idx] = 'active'; return z; })(), { [idx]: 'active' }, '二叉堆', '减小关键字', n));
        var i3 = idx;
        while (i3 > 0) {
          var p = Math.floor((i3 - 1) / 2);
          var c = zeros(n); c[i3] = 'compare'; c[p] = 'compare';
          push(st, [17], '比较 A[' + i3 + ']=' + a[i3] + ' 与父结点 A[' + p + ']=' + a[p], heapSnap(a, c, { [i3]: 'compare', [p]: 'compare' }, '二叉堆', '上滤 ' + newV, n));
          if (a[i3] >= a[p]) { push(st, [17], 'A[' + i3 + '] ≥ A[' + p + ']，无需再上移', heapSnap(a, (function () { var z = zeros(n); z[i3] = 'done'; return z; })(), { [i3]: 'done' }, '二叉堆', '减小完成', n)); break; }
          var t = a[i3]; a[i3] = a[p]; a[p] = t;
          push(st, [18], '交换 A[' + i3 + '] 与 A[' + p + ']，继续上滤', heapSnap(a, (function () { var z = zeros(n); z[i3] = 'swap'; z[p] = 'swap'; return z; })(), { [i3]: 'swap', [p]: 'swap' }, '二叉堆', '上滤 ' + newV, n));
          i3 = p;
        }
        push(st, [18], '减小关键字完成', heapSnap(a, (function () { var z = zeros(n); if (n) { z[0] = 'done'; } return z; })(), n ? { 0: 'done' } : {}, '二叉堆', '减小完成', n));
        return { steps: st, state: { a: a.slice() } };
      }

      if (action.key === 'findMin') {
        if (n < 1) { push(st, [7], '堆为空。', heapSnap(a, null, {}, '二叉堆', '空堆', 0)); return { steps: st, state: { a: a.slice() } }; }
        push(st, [7], '最小值即堆顶 A[0] = ' + a[0], heapSnap(a, (function () { var z = zeros(n); z[0] = 'active'; return z; })(), { 0: 'active' }, '二叉堆', '查看最小值', n));
        return { steps: st, state: { a: a.slice() } };
      }

      push(st, [0], '请选择操作。', heapSnap(a, null, {}, '二叉堆', '就绪', n));
      return { steps: st, state: { a: a.slice() } };
    },
    render: function (kr, s) {
      if (!s) { kr.html('__t', S.text(500, 30, '二叉堆（最小堆）', 'vt')); kr.end(); return; }
      kr.html('__t', S.text(500, 30, s.title || '二叉堆（最小堆）', 'vt'));
      var a = s.a, n = a.length, size = (s.size == null ? n : s.size);
      // 树形
      function build(i) { if (i >= n) { return null; } return { id: i, left: build(2 * i + 1), right: build(2 * i + 2) }; }
      var root = build(0);
      DSV.drawTree(kr, root, {
        top: 64, dy: 76, dx: 44,
        node: function (nd) {
          var cls = (s.tcls && s.tcls[nd.id]) || '';
          if (nd.id >= size) { cls = 'dead'; }
          return { inner: S.circle(0, 0, 24) + S.text(0, 0, a[nd.id]) + S.text(0, 36, nd.id, 'idx-txt'), cls: cls };
        },
        edge: function (p, ch) { return (ch.id < size) ? 'tree' : 'dim'; }
      });
      // 数组
      var baseY = 660, topY = 420;
      if (n) {
        var max = 1; a.forEach(function (v) { if (typeof v === 'number') { max = Math.max(max, Math.abs(v)); } });
        var maxH = baseY - topY - 30;
        var lay = DSV.barLayout(n, { baseY: baseY, topY: topY, cw: 46 });
        for (var i = 0; i < n; i++) {
          var L = lay[i], v = a[i];
          var h = (typeof v === 'number') ? 22 + (Math.abs(v) / max) * maxH : 44;
          var cls = (s.c && s.c[i]) || '';
          if (i >= size) { cls = 'dead'; }
          var inner = '<rect class="bar ' + cls + '" x="' + (-L.w / 2) + '" y="' + (-h) + '" width="' + L.w + '" height="' + h + '" rx="3"/>' +
            S.text(0, -h - 12, v, 'bar-val') + S.text(0, 18, i, 'idx-txt');
          kr.g('b' + i, 'translate(' + L.cx + ',' + baseY + ')', 'k', inner);
        }
        kr.html('__ad', S.text(500, topY - 16, '数组视图' + (size < n ? '（灰色为已出堆的已排序部分）' : ''), 'vt'));
      } else {
        kr.html('__ad', S.text(500, topY, '（堆为空）', 'vs'));
      }
    }
  });

})();
