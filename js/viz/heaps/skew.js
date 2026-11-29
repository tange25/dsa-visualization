/* ============================================================
   堆结构 · 斜堆（skew）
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
  var SKEW_CODE = [
    '// 斜堆：左倾堆的简化版，不维护 npl，合并后无条件交换左右孩子',
    'merge(x, y):',                          // 1
    '  if x == null: return y',
    '  if y == null: return x',
    '  if x.v > y.v: swap(x, y)',            // 4
    '  x.right = merge(x.right, y)',         // 5
    '  swap(x.left, x.right)',              // 6  无条件交换
    '  return x',
    '',
    'insert(x):',                            // 8
    '  merge(heap, newNode(x))',
    'deleteMin():',                          // 10
    '  merge(heap.left, heap.right)'
  ];

  DSV.register({
    id: 'skew', name: '斜堆', category: '堆结构',
    desc: '斜堆是左倾堆的无 npl 简化版：merge 后无条件交换结点的左右孩子（除递归最底层外），从而得到摊还 O(log n) 的合并效率。实现最简单，但会自然向右倾斜。插入、删除最小值均为摊还 O(log n)。',
    code: SKEW_CODE,
    viewBox: '0 0 1000 540',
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

      function smerge(x, y, tag) {
        if (!x) { return y; }
        if (!y) { return x; }
        if (x.v > y.v) { swapFields(x, y); }
        push(steps, [4], '比较两棵子树的根 ' + x.v + ' 与 ' + y.v + '，' + x.v + ' 较小，作为本子树的根', treeSnap(st, { [x.id]: 'active', [y.id]: 'compare' }, '斜堆', '合并'), tag);
        x.right = smerge(x.right, y, tag);
        push(steps, [5], '把合并结果接到 ' + x.v + ' 的右孩子', treeSnap(st, { [x.id]: 'active', [x.right ? x.right.id : '']: 'path' }, '斜堆', '合并'), tag);
        swapChildren(x);
        push(steps, [6], '无条件交换 ' + x.v + ' 的左右孩子（斜堆特色，摊还 O(log n)）', treeSnap(st, { [x.id]: 'active' }, '斜堆', '左右交换'), tag);
        return x;
      }

      if (action.key === 'build') {
        st = { root: null, next: 1 };
        var vals = DSV.nums(v.init, 30);
        if (!vals.length) { return []; }
        push(steps, [8], '开始建堆：逐个插入 ' + vals.join(','), treeSnap(st, {}, '斜堆', '建堆'));
        vals.forEach(function (xv) {
          var node = mkHNode(xv, st, false);
          if (!st.root) { st.root = node; }
          else {
            if (st.root.v > node.v) { swapFields(st.root, node); }
            st.root.right = smerge(st.root.right, node, '建堆');
            swapChildren(st.root);
          }
          push(steps, [8], '插入 ' + xv + ' 完成' + (st.root ? '，当前堆顶 ' + st.root.v : ''), treeSnap(st, st.root ? { [st.root.id]: 'active' } : {}, '斜堆', '插入 ' + xv));
        });
        return { steps: steps, state: { root: DSV.clone(st.root), next: st.next } };
      }

      if (action.key === 'insert') {
        var x = Number(action.arg);
        if (!isFinite(x)) { push(steps, [8], '请输入合法的插入值。', treeSnap(st, {}, '斜堆', '插入')); return { steps: steps, state: st }; }
        var node = mkHNode(x, st, false);
        if (!st.root) { st.root = node; }
        else {
          if (st.root.v > node.v) { swapFields(st.root, node); }
          st.root.right = smerge(st.root.right, node, '插入');
          swapChildren(st.root);
        }
        push(steps, [8], '插入 ' + x + ' 完成，堆顶 ' + (st.root ? st.root.v : '—'), treeSnap(st, st.root ? { [st.root.id]: 'active' } : {}, '斜堆', '插入完成'));
        return { steps: steps, state: { root: DSV.clone(st.root), next: st.next } };
      }

      if (action.key === 'deleteMin') {
        if (!st.root) { push(steps, [10], '堆为空，无法删除最小值。', treeSnap(st, {}, '斜堆', '空堆')); return { steps: steps, state: st }; }
        var minV = st.root.v, minId = st.root.id;
        push(steps, [10], '堆顶 ' + minV + ' 为最小值，将被删除', treeSnap(st, { [minId]: 'active' }, '斜堆', '删除最小值'));
        var left = st.root.left, right = st.root.right;
        st.root = smerge(left, right, '删除最小值');
        push(steps, [10], '删除堆顶 ' + minV + '，合并其左右子树为新堆' + (st.root ? '，新堆顶 ' + st.root.v : '（堆已空）'),
          treeSnap(st, st.root ? { [st.root.id]: 'active' } : {}, '斜堆', '删除完成'));
        return { steps: steps, state: { root: DSV.clone(st.root), next: st.next } };
      }

      if (action.key === 'findMin') {
        if (!st.root) { push(steps, [10], '堆为空。', treeSnap(st, {}, '斜堆', '空堆')); return { steps: steps, state: st }; }
        push(steps, [10], '最小值即堆顶 ' + st.root.v, treeSnap(st, { [st.root.id]: 'active' }, '斜堆', '查看最小值'));
        return { steps: steps, state: st };
      }

      push(steps, [0], '请选择操作。', treeSnap(st, {}, '斜堆', '就绪'));
      return { steps: steps, state: st };
    },
    render: function (kr, s) { if (!s) { kr.html('__t', S.text(500, 30, '斜堆', 'vt')); kr.end(); return; } drawPointerTree(kr, s, false); }
  });

})();
