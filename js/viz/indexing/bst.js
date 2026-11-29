/* ============================================================
   索引结构 · 二叉搜索树（bst）
   自原 js/viz-indexing1.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.indexing;
  var push = H.push, one = H.one, copyHL = H.copyHL, newState = H.newState, mkNode = H.mkNode,
      mkSnap = H.mkSnap, link = H.link, insCore = H.insCore, findCore = H.findCore,
      removeBST = H.removeBST, drawTreeSnap = H.drawTreeSnap;

  /* ---------------- 本主题私有助手 ---------------- */
  var BST_CODE = [
    '// 二叉搜索树：任一结点的左子树所有值 < 它 < 右子树所有值',
    'insert(x):',
    '  if root == null:',
    '    root = new Node(x); return',
    '  p = root',
    '  while p != null:',
    '    if x < p.val:  parent = p; p = p.left',
    '    else if x > p.val: parent = p; p = p.right',
    '    else: return                    // 值已存在，不重复插入',
    '  把 x 挂到 parent 对应的空孩子位置',
    '',
    'find(x):',
    '  p = root',
    '  while p != null:',
    '    if x == p.val: return p         // 命中',
    '    else if x < p.val: p = p.left',
    '    else: p = p.right',
    '  return null                       // 走到空指针，未找到',
    '',
    'delete(x):',
    '  先按 find 的方式定位待删结点 t（并记住它的父结点）',
    '  if t 是叶子:        直接把父结点对应指针置空',
    '  if t 只有一个孩子:  用这个孩子顶替 t 的位置',
    '  if t 有两个孩子:',
    '    s = t 右子树中的最小结点（中序后继）',
    '    t.val = s.val;  再按「至多一个孩子」的规则删掉 s'
  ];

  var BL = {
    e: [2, 3], loop: 5, left: 6, right: 7, dup: 8, attach: 9,
    f: [12, 13], feq: 14, fleft: 15, fright: 16, fnull: 17,
    dfind: 20, dleaf: 21, done: 22, dtwo: 23, dsucc: 24, dcopy: 25
  };

  DSV.register({
    id: 'bst', name: '二叉搜索树', category: '索引结构',
    desc: '二叉搜索树：任一结点的左子树所有值小于它、右子树所有值大于它，因此查找/插入/删除都只需沿一条路径向下走。树平衡时三种操作都是 O(log n)，最坏（退化成链）为 O(n)，中序遍历可得到有序序列。',
    code: BST_CODE,
    inputs: [{ key: 'init', label: '初始序列', def: '50,30,70,20,40,60,80', hint: '逗号分隔的整数' }],
    actions: [
      { key: 'build', label: '建树', primary: true },
      { key: 'insert', label: '插入', arg: { label: '值', def: '25' } },
      { key: 'find', label: '查找', arg: { label: '值', def: '40' } },
      { key: 'delete', label: '删除', arg: { label: '值', def: '30' } }
    ],
    samples: [
      { label: '示例：较平衡的满二叉树', values: { init: '50,30,70,20,40,60,80' } },
      { label: '示例：删除有两个孩子的结点（用中序后继）', values: { init: '50,30,70,20,40,60,80' } },
      { label: '示例：有序插入会退化成一条链', values: { init: '10,20,30,40,50,60' } }
    ],
    random: function () { return { init: DSV.uniq(DSV.randArr(DSV.ri(7, 9), 1, 99)).join(',') }; },
    run: function (v, action, state) {
      var st = state || newState(), steps = [];
      var key = (action && action.key) || 'build';
      var arg = action && action.arg != null ? String(action.arg).trim() : '';
      var x;

      if (key === 'build') {
        var a = DSV.nums(v.init, 10);
        st = newState();
        push(steps, [0], '开始建树：依次插入 ' + (a.length ? a.join(' → ') : '（空序列）'), mkSnap(st, {}, '二叉搜索树 · 建树', '初始序列：' + (a.join(', ') || '空')));
        if (!a.length) {
          push(steps, [0], '初始序列为空，得到一棵空树', mkSnap(st, {}, '二叉搜索树', '空树'));
          return { steps: steps, state: st };
        }
        for (var i = 0; i < a.length; i++) {
          insCore(st, steps, a[i], '建树：插入 ' + a[i], BL);
        }
        push(steps, [0], '建树完成，共 ' + a.length + ' 个结点（中序遍历即为升序序列）', mkSnap(st, {}, '二叉搜索树 · 建树完成', '结点数 ' + a.length));
        return { steps: steps, state: st };
      }
      if (key === 'insert') {
        x = parseInt(arg, 10);
        if (!isFinite(x)) {
          push(steps, [0], '插入失败：请在「值」输入框中填写一个整数。', mkSnap(st, {}, '二叉搜索树', '输入非法'));
          return { steps: steps, state: st };
        }
        insCore(st, steps, x, '插入 ' + x, BL);
        return { steps: steps, state: st };
      }
      if (key === 'find' || key === 'search') {
        x = parseInt(arg, 10);
        if (!isFinite(x)) {
          push(steps, [11], '查找失败：请在「值」输入框中填写一个整数。', mkSnap(st, {}, '二叉搜索树', '输入非法'));
          return { steps: steps, state: st };
        }
        findCore(st, steps, x, '查找 ' + x, BL);
        return { steps: steps, state: st };
      }
      if (key === 'delete') {
        x = parseInt(arg, 10);
        if (!isFinite(x)) {
          push(steps, [19], '删除失败：请在「值」输入框中填写一个整数。', mkSnap(st, {}, '二叉搜索树', '输入非法'));
          return { steps: steps, state: st };
        }
        removeBST(st, steps, x, '删除 ' + x, BL);
        return { steps: steps, state: st };
      }
      /* 未知动作：按建树处理 */
      var b = DSV.nums(v.init, 10);
      st = newState();
      push(steps, [0], '开始建树：依次插入 ' + b.join(' → '), mkSnap(st, {}, '二叉搜索树 · 建树', '初始序列：' + b.join(', ')));
      for (var j = 0; j < b.length; j++) { insCore(st, steps, b[j], '建树：插入 ' + b[j], BL); }
      push(steps, [0], '建树完成', mkSnap(st, {}, '二叉搜索树 · 建树完成', '结点数 ' + b.length));
      return { steps: steps, state: st };
    },
    render: function (kr, s) {
      if (!s) {
        kr.html('__empty', S.text(500, 250, '尚未开始：点击「建树」或「插入」开始演示。', 'vs'));
        kr.end();
        return;
      }
      drawTreeSnap(kr, s, {
        node: function (n) {
          return { inner: S.circle(0, 0, 24) + S.text(0, 0, n.v), cls: s.hl[n.id] || '' };
        }
      });
      kr.end();
    }
  });

})();
