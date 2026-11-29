/* ============================================================
   堆结构 · 左倾堆（leftist）
   自原 js/viz-heaps.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.heaps;
  var push = H.push, treeSnap = H.treeSnap, mkHNode = H.mkHNode, swapFields = H.swapFields,
      swapChildren = H.swapChildren, drawPointerTree = H.drawPointerTree;

  /* ---------------- 本主题私有助手 ---------------- */
  function nplOf(n) { return n ? (n.npl || 0) : -1; }

  var LEFTIST_CODE = [
    '// 左倾堆：每个结点的 npl(零路径长) 满足 npl(左) ≥ npl(右)',
    'merge(x, y):',                          // 1
    '  if x == null: return y',
    '  if y == null: return x',
    '  if x.v > y.v: swap(x, y)',            // 4
    '  x.right = merge(x.right, y)',         // 5
    '  if npl(x.left) < npl(x.right):',
    '    swap(x.left, x.right)',             // 7
    '  x.npl = npl(x.right) + 1',
    '  return x',
    '',
    'insert(x):',                            // 10
    '  merge(heap, newNode(x))',
    'deleteMin():',                          // 12
    '  merge(heap.left, heap.right)'
  ];

  DSV.register({
    id: 'leftist', name: '左倾堆', category: '堆结构',
    desc: '左倾堆是堆序的二叉堆，通过维护「零路径长 npl（到最近空结点的路径长度）」保证左孩子的 npl ≥ 右孩子的 npl，从而向一侧倾斜。所有操作基于 merge：合并 O(log n)，插入 O(log n)，删除最小值 O(log n)，无需旋转。',
    code: LEFTIST_CODE,
    viewBox: '0 0 1000 560',
    inputs: [{ key: 'init', label: '初始序列', def: '10,20,5,30,15,25,8', hint: '逗号分隔的数字' }],
    actions: [
      { key: 'build', label: '建堆', primary: true },
      { key: 'insert', label: '插入', arg: { label: '值', def: '3' } },
      { key: 'deleteMin', label: '删除最小值' },
      { key: 'findMin', label: '查看最小值' }
    ],
    samples: [
      { label: '示例：随机', values: { init: '10,20,5,30,15,25,8' } },
      { label: '示例：逆序', values: { init: '9,8,7,6,5,4,3' } }
    ],
    random: function () { return { init: DSV.randArr(DSV.ri(6, 9), 1, 99).join(',') }; },
    run: function (v, action, state) {
      var st = state || { root: null, next: 1 }, steps = [];

      function lmerge(x, y, tag, depth) {
        if (!x) { return y; }
        if (!y) { return x; }
        if (x.v > y.v) { swapFields(x, y); }
        push(steps, [4], '比较两棵子树的根 ' + x.v + ' 与 ' + y.v + '，' + x.v + ' 较小，作为本子树的根', treeSnap(st, { [x.id]: 'active', [y.id]: 'compare' }, '左倾堆', '合并'), tag);
        x.right = lmerge(x.right, y, tag, depth + 1);
        push(steps, [5], '把合并结果接到 ' + x.v + ' 的右孩子', treeSnap(st, { [x.id]: 'active', [x.right ? x.right.id : '']: 'path' }, '左倾堆', '合并'), tag);
        if (nplOf(x.left) < nplOf(x.right)) {
          swapChildren(x);
          push(steps, [7], 'npl(左)=' + nplOf(x.left) + ' < npl(右)=' + nplOf(x.right) + '，交换左右孩子以维持左倾性质',
            treeSnap(st, { [x.id]: 'active' }, '左倾堆', '左倾调整'), tag);
        }
        x.npl = (x.right ? nplOf(x.right) : -1) + 1;
        if (x.npl < 0) { x.npl = 0; }
        push(steps, [8], '更新 ' + x.v + ' 的 npl = ' + x.npl, treeSnap(st, { [x.id]: 'active' }, '左倾堆', 'npl=' + x.npl), tag);
        return x;
      }

      if (action.key === 'build') {
        st = { root: null, next: 1 };
        var vals = DSV.nums(v.init, 30);
        if (!vals.length) { return []; }
        push(steps, [10], '开始建堆：逐个插入 ' + vals.join(','), treeSnap(st, {}, '左倾堆', '建堆'));
        vals.forEach(function (xv) {
          var node = mkHNode(xv, st, true);
          if (!st.root) { st.root = node; }
          else {
            if (st.root.v > node.v) { swapFields(st.root, node); }
            st.root.right = lmerge(st.root.right, node, '建堆', 1);
            if (nplOf(st.root.left) < nplOf(st.root.right)) { swapChildren(st.root); }
            st.root.npl = (st.root.right ? nplOf(st.root.right) : -1) + 1; if (st.root.npl < 0) { st.root.npl = 0; }
          }
          push(steps, [10], '插入 ' + xv + ' 完成' + (st.root ? '，当前堆顶 ' + st.root.v : ''), treeSnap(st, st.root ? { [st.root.id]: 'active' } : {}, '左倾堆', '插入 ' + xv));
        });
        return { steps: steps, state: { root: DSV.clone(st.root), next: st.next } };
      }

      if (action.key === 'insert') {
        var x = Number(action.arg);
        if (!isFinite(x)) { push(steps, [10], '请输入合法的插入值。', treeSnap(st, {}, '左倾堆', '插入')); return { steps: steps, state: st }; }
        var node = mkHNode(x, st, true);
        if (!st.root) { st.root = node; }
        else {
          if (st.root.v > node.v) { swapFields(st.root, node); }
          st.root.right = lmerge(st.root.right, node, '插入', 1);
          if (nplOf(st.root.left) < nplOf(st.root.right)) { swapChildren(st.root); }
          st.root.npl = (st.root.right ? nplOf(st.root.right) : -1) + 1; if (st.root.npl < 0) { st.root.npl = 0; }
        }
        push(steps, [10], '插入 ' + x + ' 完成，堆顶 ' + (st.root ? st.root.v : '—'), treeSnap(st, st.root ? { [st.root.id]: 'active' } : {}, '左倾堆', '插入完成'));
        return { steps: steps, state: { root: DSV.clone(st.root), next: st.next } };
      }

      if (action.key === 'deleteMin') {
        if (!st.root) { push(steps, [12], '堆为空，无法删除最小值。', treeSnap(st, {}, '左倾堆', '空堆')); return { steps: steps, state: st }; }
        var minV = st.root.v, minId = st.root.id;
        push(steps, [12], '堆顶 ' + minV + ' 为最小值，将被删除', treeSnap(st, { [minId]: 'active' }, '左倾堆', '删除最小值'));
        var left = st.root.left, right = st.root.right;
        st.root = lmerge(left, right, '删除最小值', 1);
        push(steps, [12], '删除堆顶 ' + minV + '，合并其左右子树为新堆' + (st.root ? '，新堆顶 ' + st.root.v : '（堆已空）'),
          treeSnap(st, st.root ? { [st.root.id]: 'active' } : {}, '左倾堆', '删除完成'));
        return { steps: steps, state: { root: DSV.clone(st.root), next: st.next } };
      }

      if (action.key === 'findMin') {
        if (!st.root) { push(steps, [12], '堆为空。', treeSnap(st, {}, '左倾堆', '空堆')); return { steps: steps, state: st }; }
        push(steps, [12], '最小值即堆顶 ' + st.root.v, treeSnap(st, { [st.root.id]: 'active' }, '左倾堆', '查看最小值'));
        return { steps: steps, state: st };
      }

      push(steps, [0], '请选择操作。', treeSnap(st, {}, '左倾堆', '就绪'));
      return { steps: steps, state: st };
    },
    render: function (kr, s) { if (!s) { kr.html('__t', S.text(500, 30, '左倾堆', 'vt')); kr.end(); return; } drawPointerTree(kr, s, true); }
  });

})();
