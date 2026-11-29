/* ============================================================
   索引结构 · 二叉树遍历（前/中/后/层序）（idx-tree-order）
   自原 js/viz-indexing1.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.indexing;
  var push = H.push, mkNode = H.mkNode, toInsert = H.toInsert;

  /* ---------------- 本主题私有助手 ---------------- */
  function toSnap(st, o) {
    o = o || {};
    return {
      root: DSV.clone(st.root),
      hl: o.hl || {},
      stack: (o.stack || []).slice(),
      queue: (o.queue || []).slice(),
      out: (o.out || []).slice(),
      mode: o.mode || 'pre',
      msg: o.msg || ''
    };
  }

  function hlVisited(outIds, curId) {
    var h = {};
    for (var k = 0; k < outIds.length; k++) { h[outIds[k]] = 'done'; }
    if (curId) { h[curId] = 'active'; }
    return h;
  }

  DSV.register({
    id: 'idx-tree-order', name: '二叉树遍历（前/中/后/层序）', category: '索引结构',
    desc: '用显式栈/队列模拟四种遍历：前序根左右、中序左根右、后序左右根用栈，层序用队列，避免递归。每种遍历都访问 n 个结点，时间 O(n)，栈/队列最坏 O(n)；BST 的中序即升序序列。',
    code: [
      '// 前序（非递归）：栈里先压右孩子再压左孩子',
      'preOrder(root):',
      '  if root == null: return',
      '  stack = [root]',
      '  while stack 非空:',
      '    n = 栈.pop();  访问 n',
      '    if n.right: 栈.push(n.right)',
      '    if n.left:  栈.push(n.left)',
      '',
      '// 中序：一路向左入栈，弹出访问后转向右子树',
      'inOrder(root):',
      '  cur = root; stack = []',
      '  while cur 或 stack 非空:',
      '    while cur: 栈.push(cur); cur = cur.left',
      '    cur = 栈.pop(); 访问 cur; cur = cur.right',
      '',
      '// 层序：队列先进先出，一层一层扩展',
      'levelOrder(root):',
      '  队列 = [root]',
      '  while 队列 非空:',
      '    n = 队列.shift(); 访问 n',
      '    if n.left: 队列.push(n.left)',
      '    if n.right: 队列.push(n.right)'
    ],
    inputs: [{ key: 'init', label: '建树序列', def: '50,30,70,20,40,60,80', hint: '按 BST 规则建树，逗号分隔' }],
    actions: [
      { key: 'pre', label: '前序遍历', primary: true },
      { key: 'in', label: '中序遍历' },
      { key: 'post', label: '后序遍历' },
      { key: 'level', label: '层序遍历' }
    ],
    samples: [
      { label: '示例：满二叉树', values: { init: '50,30,70,20,40,60,80' } },
      { label: '示例：左斜树', values: { init: '5,4,3,2,1' } }
    ],
    random: function () { return { init: DSV.shuffle(DSV.randArr(DSV.ri(6, 8), 10, 99)).join(',') }; },
    run: function (v, action, state) {
      var st = state || { root: null, next: 1 };
      var steps = [];
      var key = (action && action.key) || 'pre';
      var i;
      /* 首次运行（state 为空）时先按输入建树 */
      if (!st.root) {
        var a = DSV.nums(v.init, 12);
        push(steps, [1], '建树：按输入序列依次插入 ' + (a.length ? a.join(' → ') : '（空）') + ' 个结点（BST 规则）。',
          toSnap(st, { mode: key, msg: '初始化空树' }));
        for (i = 0; i < a.length; i++) { toInsert(st, a[i]); }
        if (!st.root) {
          push(steps, [1], '输入序列为空，得到一棵空树，无法遍历。', toSnap(st, { mode: key, msg: '请在输入框中填写结点序列' }));
          return { steps: steps, state: st };
        }
        push(steps, [1], '建树完成，下面用显式栈 / 队列进行非递归遍历。', toSnap(st, { mode: key, msg: '树已就绪' }));
      }

      /* ---------- 前序 ---------- */
      if (key === 'pre') {
        var stack = [st.root], outIds = [], outVals = [];
        push(steps, [3, 4], '前序开始：根 ' + st.root.v + ' 入栈（栈底在左，栈顶在右）。',
          toSnap(st, { stack: [st.root.v], mode: 'pre', msg: '栈初始化' }));
        var g1 = 0;
        while (stack.length && g1++ < 100) {
          var n = stack.pop();
          outIds.push(n.id); outVals.push(n.v);
          push(steps, [5, 6], '弹出栈顶结点 ' + n.v + ' → 访问（前序：根最先访问），当前输出序列：' + outVals.join(' ') + '。',
            toSnap(st, { hl: hlVisited(outIds, n.id), stack: stack.map(function (x) { return x.v; }), out: outVals, mode: 'pre', msg: '访问 ' + n.v }));
          var pushed = [];
          if (n.right) { stack.push(n.right); pushed.push(n.right.v); }
          if (n.left) { stack.push(n.left); pushed.push(n.left.v); }
          if (pushed.length) {
            push(steps, [7, 8], n.v + ' 的孩子入栈：先压右孩子 ' + (n.right ? n.right.v : '无') + '，再压左孩子 ' + (n.left ? n.left.v : '无') + '（这样弹出时左先右后，正好符合根→左→右）。',
              toSnap(st, { hl: hlVisited(outIds, n.id), stack: stack.map(function (x) { return x.v; }), out: outVals, mode: 'pre', msg: '孩子入栈' }));
          }
        }
        push(steps, [5], '前序遍历完成，输出序列：' + outVals.join(' ') + '（根 → 左子树 → 右子树）。',
          toSnap(st, { hl: hlVisited(outIds), stack: [], out: outVals, mode: 'pre', msg: '前序：' + outVals.join(' ') }));
      }

      /* ---------- 中序 ---------- */
      if (key === 'in') {
        var cur = st.root, stk = [], inIds = [], inVals = [];
        push(steps, [10, 11], '中序开始：cur 指向根 ' + st.root.v + '，栈为空。',
          toSnap(st, { mode: 'in', stack: [], msg: '初始化' }));
        var g2 = 0;
        while ((cur || stk.length) && g2++ < 100) {
          while (cur) {
            stk.push(cur);
            push(steps, [13], 'cur = ' + cur.v + ' 不为空：压入栈并向左走（先把整棵左子树依次入栈）。',
              toSnap(st, { hl: hlVisited(inIds, cur.id), stack: stk.map(function (x) { return x.v; }), out: inVals, mode: 'in', msg: cur.v + ' 入栈' }));
            cur = cur.left;
          }
          if (!stk.length) { break; }
          cur = stk.pop();
          inIds.push(cur.id); inVals.push(cur.v);
          push(steps, [14], '栈顶弹出 ' + cur.v + ' → 访问（中序：左子树走完后才访问根），输出：' + inVals.join(' ') + '。',
            toSnap(st, { hl: hlVisited(inIds, cur.id), stack: stk.map(function (x) { return x.v; }), out: inVals, mode: 'in', msg: '访问 ' + cur.v }));
          cur = cur.right;
        }
        push(steps, [14], '中序遍历完成，输出序列：' + inVals.join(' ') + '（左子树 → 根 → 右子树；BST 的中序即升序）。',
          toSnap(st, { hl: hlVisited(inIds), stack: [], out: inVals, mode: 'in', msg: '中序：' + inVals.join(' ') }));
      }

      /* ---------- 后序（带已处理标记的栈） ---------- */
      if (key === 'post') {
        var sp = [{ n: st.root, done: false }], postIds = [], postVals = [];
        push(steps, [1], '后序开始：把（根 ' + st.root.v + '，未处理标记 false）压入栈。',
          toSnap(st, { mode: 'post', stack: [{ v: st.root.v, done: false }], msg: '栈初始化' }));
        var g3 = 0;
        while (sp.length && g3++ < 150) {
          var it = sp.pop();
          if (it.done) {
            postIds.push(it.n.id); postVals.push(it.n.v);
            push(steps, [6], '弹出标记为「已处理」的 ' + it.n.v + ' → 真正访问（后序：左右子树都走完才访问根），输出：' + postVals.join(' ') + '。',
              toSnap(st, { hl: hlVisited(postIds, it.n.id), stack: sp.map(function (x) { return { v: x.n.v, done: x.done }; }), out: postVals, mode: 'post', msg: '访问 ' + it.n.v }));
          } else {
            sp.push({ n: it.n, done: true });
            if (it.n.right) { sp.push({ n: it.n.right, done: false }); }
            if (it.n.left) { sp.push({ n: it.n.left, done: false }); }
            push(steps, [6, 7], '弹出（' + it.n.v + ', false）：它还没处理过。按「根最后访问」的要求，把它改成 true 标记重新压栈，再依次压右、左孩子。',
              toSnap(st, { hl: hlVisited(postIds, it.n.id), stack: sp.map(function (x) { return { v: x.n.v, done: x.done }; }), out: postVals, mode: 'post', msg: it.n.v + ' 标记置 true 后重入栈' }));
          }
        }
        push(steps, [6], '后序遍历完成，输出序列：' + postVals.join(' ') + '（左子树 → 右子树 → 根）。',
          toSnap(st, { hl: hlVisited(postIds), stack: [], out: postVals, mode: 'post', msg: '后序：' + postVals.join(' ') }));
      }

      /* ---------- 层序 ---------- */
      if (key === 'level') {
        var q = [st.root], lvlIds = [], lvlVals = [];
        push(steps, [17, 18], '层序开始：根 ' + st.root.v + ' 入队。',
          toSnap(st, { mode: 'level', queue: [st.root.v], msg: '队列初始化' }));
        var g4 = 0;
        while (q.length && g4++ < 100) {
          var qn = q.shift();
          lvlIds.push(qn.id); lvlVals.push(qn.v);
          push(steps, [19, 20], '队首出队 ' + qn.v + ' → 访问（一层一层从左到右），输出：' + lvlVals.join(' ') + '。',
            toSnap(st, { hl: hlVisited(lvlIds, qn.id), queue: q.map(function (x) { return x.v; }), out: lvlVals, mode: 'level', msg: '访问 ' + qn.v }));
          if (qn.left) { q.push(qn.left); }
          if (qn.right) { q.push(qn.right); }
          if (qn.left || qn.right) {
            push(steps, [21, 22], qn.v + ' 的左孩子 ' + (qn.left ? qn.left.v : '无') + '、右孩子 ' + (qn.right ? qn.right.v : '无') + ' 依次入队尾。',
              toSnap(st, { hl: hlVisited(lvlIds, qn.id), queue: q.map(function (x) { return x.v; }), out: lvlVals, mode: 'level', msg: '孩子入队' }));
          }
        }
        push(steps, [19], '层序遍历完成，输出序列：' + lvlVals.join(' ') + '（按层从上到下、同层从左到右）。',
          toSnap(st, { hl: hlVisited(lvlIds), queue: [], out: lvlVals, mode: 'level', msg: '层序：' + lvlVals.join(' ') }));
      }
      return { steps: steps, state: st };
    },
    render: function (kr, s) {
      if (!s || !s.root) {
        kr.html('__e', S.text(500, 280, '二叉树遍历：先输入建树序列，再点击前/中/后/层序按钮。', 'vs'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 26, '二叉树非递归遍历', 'vt'));
      kr.html('__s', S.text(500, 50, s.msg || '', 'vs'));
      DSV.drawTree(kr, s.root, {
        top: 86, dy: 62,
        node: function (n) { return { inner: S.circle(0, 0, 22) + S.text(0, 0, n.v), cls: s.hl[n.id] || '' }; }
      });
      function row(key, y, label, items) {
        if (!items || !items.length) { kr.html(key + '_l', S.textL(120, y, label, 'vs')); return; }
        var cw = 46, gap = 8, m = items.length;
        var total = m * cw + (m - 1) * gap, x0 = (1000 - total) / 2;
        kr.html(key + '_l', S.textL(120, y, label, 'vs'));
        for (var i = 0; i < m; i++) {
          var it = items[i];
          var isObj = (typeof it === 'object' && it !== null);
          var v = isObj ? it.v : it;
          var mark = (isObj && it.done) ? ' ✓' : '';
          kr.g(key + '_' + i, 'translate(' + (x0 + i * (cw + gap) + cw / 2) + ',' + y + ')', 'k',
            '<rect class="cell" x="' + (-cw / 2) + '" y="-16" width="' + cw + '" height="32" rx="4"/>' +
            S.text(0, 0, v + mark, 'cell-txt'));
        }
      }
      if (s.mode === 'level') { row('q', 440, '队列（队首→左）', s.queue); }
      else { row('stk', 440, '栈（栈顶→右）', s.stack); }
      row('out', 486, '输出序列', s.out);
      kr.end();
    }
  });

})();
