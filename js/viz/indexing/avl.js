/* ============================================================
   索引结构 · AVL 树（avl）
   自原 js/viz-indexing1.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.indexing;
  var push = H.push, one = H.one, copyHL = H.copyHL, pathHL = H.pathHL, newState = H.newState,
      mkNode = H.mkNode, mkSnap = H.mkSnap, hOf = H.hOf, updH = H.updH, link = H.link,
      rotate = H.rotate, insCore = H.insCore, findCore = H.findCore, removeBST = H.removeBST,
      drawTreeSnap = H.drawTreeSnap;

  /* ---------------- 本主题私有助手 ---------------- */
  function bfOf(n) { return n ? hOf(n.left) - hOf(n.right) : 0; }

  var AVL_CODE = [
    '// AVL 树：任一结点的平衡因子 bf = h(左子树) - h(右子树) ∈ {-1, 0, 1}',
    'insert(x):',
    '  按二叉搜索树的规则插入 x，新结点高度 h = 1',
    '  for 从插入点沿路径向上回溯到根:',
    '    更新高度 h = max(h(左), h(右)) + 1',
    '    bf = h(左子树) - h(右子树)',
    '    if |bf| <= 1: continue                       // 仍然平衡',
    '    if bf > 1 and bf(左孩子) >= 0:  以当前结点为轴右旋          // LL',
    '    if bf < -1 and bf(右孩子) <= 0: 以当前结点为轴左旋          // RR',
    '    if bf > 1 and bf(左孩子) < 0:   先左旋左孩子，再右旋当前结点 // LR',
    '    if bf < -1 and bf(右孩子) > 0:  先右旋右孩子，再左旋当前结点 // RL',
    '',
    'delete(x):',
    '  按二叉搜索树规则删除（叶子 / 单孩子 / 双孩子用中序后继顶替）',
    '  再从删除位置向上回溯，重复上面的高度更新与四种旋转修正',
    '',
    'find(x):',
    '  p = root',
    '  while p != null:',
    '    if x == p.val: return p                       // 命中',
    '    else if x < p.val: p = p.left',
    '    else: p = p.right',
    '  return null                                     // 未找到'
  ];

  var AL = {
    e: [2], loop: 2, left: 2, right: 2, dup: 2, attach: 2,
    upd: 4, bf: 5, ok: 6, ll: 7, rr: 8, lr: 9, rl: 10,
    dfind: 13, dleaf: 13, done: 13, dtwo: 13, dsucc: 13, dcopy: 13, dre: 14,
    f: [17], feq: 19, fleft: 20, fright: 21, fnull: 22
  };

  function avlRebalance(st, steps, path, tag, L) {
    var i, y, par, bf, hl;
    for (i = path.length - 1; i >= 0; i--) {
      y = path[i];
      par = i > 0 ? path[i - 1] : null;
      updH(y);
      bf = bfOf(y);
      hl = pathHL(path.slice(0, i + 1), y.id, 'compare');
      push(steps, [L.upd, L.bf], '回溯到结点 ' + y.v + '：更新高度 h = ' + y.h + '，平衡因子 bf = ' + hOf(y.left) + ' - ' + hOf(y.right) + ' = ' + bf +
        (Math.abs(bf) > 1 ? '，|bf| > 1，发生失衡，需要旋转修正' : '，|bf| ≤ 1，仍然平衡'),
        mkSnap(st, hl, tag, '回溯 ' + y.v + '：bf = ' + bf));
      if (Math.abs(bf) <= 1) { continue; }

      var yv = y.v;
      if (bf > 1 && bfOf(y.left) >= 0) {
        var xv = y.left.v;
        push(steps, [L.ll], 'LL 型失衡（' + yv + ' 的左子树过高，且左孩子 ' + xv + ' 的左子树不低于其右子树）：以 ' + yv + ' 为轴右旋',
          mkSnap(st, pathHL(path.slice(0, i + 1), y.id, 'compare'), tag, 'LL 型 → 以 ' + yv + ' 为轴右旋'));
        rotate(st, y, par, 'left');
        push(steps, [L.ll], '以 ' + yv + ' 为轴右旋完成：' + xv + ' 上升一层成为子树根，' + yv + ' 变成它的右孩子，子树恢复平衡',
          mkSnap(st, {}, tag, 'LL 修正完成'));
      } else if (bf < -1 && bfOf(y.right) <= 0) {
        var xr = y.right.v;
        push(steps, [L.rr], 'RR 型失衡（' + yv + ' 的右子树过高，且右孩子 ' + xr + ' 的右子树不低于其左子树）：以 ' + yv + ' 为轴左旋',
          mkSnap(st, pathHL(path.slice(0, i + 1), y.id, 'compare'), tag, 'RR 型 → 以 ' + yv + ' 为轴左旋'));
        rotate(st, y, par, 'right');
        push(steps, [L.rr], '以 ' + yv + ' 为轴左旋完成：' + xr + ' 上升一层成为子树根，' + yv + ' 变成它的左孩子，子树恢复平衡',
          mkSnap(st, {}, tag, 'RR 修正完成'));
      } else if (bf > 1) {
        var lch = y.left.v;
        push(steps, [L.lr], 'LR 型失衡（' + yv + ' 的左子树过高，但左孩子 ' + lch + ' 的右子树更高）：先以左孩子 ' + lch + ' 为轴左旋，再以 ' + yv + ' 为轴右旋',
          mkSnap(st, pathHL(path.slice(0, i + 1), y.id, 'compare'), tag, 'LR 型 → 先左旋再右旋'));
        rotate(st, y.left, y, 'right');
        push(steps, [L.lr], '第一次旋转（以 ' + lch + ' 为轴左旋）完成：较高的一侧被转到外侧，已转化为 LL 型', mkSnap(st, {}, tag, 'LR：第一次旋转完成'));
        rotate(st, y, par, 'left');
        push(steps, [L.lr], '第二次旋转（以 ' + yv + ' 为轴右旋）完成：子树恢复平衡', mkSnap(st, {}, tag, 'LR 修正完成'));
      } else {
        var rch = y.right.v;
        push(steps, [L.rl], 'RL 型失衡（' + yv + ' 的右子树过高，但右孩子 ' + rch + ' 的左子树更高）：先以右孩子 ' + rch + ' 为轴右旋，再以 ' + yv + ' 为轴左旋',
          mkSnap(st, pathHL(path.slice(0, i + 1), y.id, 'compare'), tag, 'RL 型 → 先右旋再左旋'));
        rotate(st, y.right, y, 'left');
        push(steps, [L.rl], '第一次旋转（以 ' + rch + ' 为轴右旋）完成：较高的一侧被转到外侧，已转化为 RR 型', mkSnap(st, {}, tag, 'RL：第一次旋转完成'));
        rotate(st, y, par, 'right');
        push(steps, [L.rl], '第二次旋转（以 ' + yv + ' 为轴左旋）完成：子树恢复平衡', mkSnap(st, {}, tag, 'RL 修正完成'));
      }
    }
    if (st.root) { updH(st.root); }
  }

  function avlInsert(st, steps, x, tag) {
    var r = insCore(st, steps, x, tag, AL, { h: 1 });
    if (!r.node || r.dup) { return; }
    avlRebalance(st, steps, r.path, tag, AL);
  }

  function avlDelete(st, steps, x, tag) {
    var r = removeBST(st, steps, x, tag, AL);
    if (!r.ok) { return; }
    push(steps, [AL.dre], '删除完成，现在从删除位置向上回溯，检查每层是否失衡', mkSnap(st, {}, tag, '删除后回溯修正'));
    avlRebalance(st, steps, r.path, tag, AL);
  }

  DSV.register({
    id: 'avl', name: 'AVL 树', category: '索引结构',
    desc: 'AVL 树是最早的自平衡二叉搜索树：每个结点维护高度，平衡因子 bf = 左子树高 − 右子树高必须落在 {−1,0,1}。插入/删除后沿路径回溯更新高度，一旦失衡就用 LL 右旋、RR 左旋、LR（先左旋后右旋）、RL（先右旋后左旋）四种旋转修正。查找/插入/删除均为 O(log n)。',
    viewBox: '0 0 1000 560',
    code: AVL_CODE,
    inputs: [{ key: 'init', label: '初始序列', def: '10,20,30', hint: '逗号分隔的整数' }],
    actions: [
      { key: 'build', label: '建树', primary: true },
      { key: 'insert', label: '插入', arg: { label: '值', def: '40' } },
      { key: 'find', label: '查找', arg: { label: '值', def: '20' } },
      { key: 'delete', label: '删除', arg: { label: '值', def: '20' } }
    ],
    samples: [
      { label: '示例：触发 RR 左旋（插入 10,20,30）', values: { init: '10,20,30' } },
      { label: '示例：触发 LL 右旋（插入 30,20,10）', values: { init: '30,20,10' } },
      { label: '示例：触发 LR（先左旋后右旋，10,20,15）', values: { init: '10,20,15' } },
      { label: '示例：触发 RL（先右旋后左旋，30,10,20）', values: { init: '30,10,20' } },
      { label: '示例：综合序列（多次旋转）', values: { init: '50,25,70,10,35,60,80,5,15,30' } }
    ],
    random: function () { return { init: DSV.uniq(DSV.randArr(DSV.ri(7, 9), 1, 99)).join(',') }; },
    run: function (v, action, state) {
      var st = state || newState(), steps = [];
      var key = (action && action.key) || 'build';
      var arg = action && action.arg != null ? String(action.arg).trim() : '';
      var x, i, a;

      if (key === 'build') {
        a = DSV.nums(v.init, 10);
        st = newState();
        push(steps, [0], '开始建立 AVL 树：依次插入 ' + (a.length ? a.join(' → ') : '（空序列）'), mkSnap(st, {}, 'AVL 树 · 建树', '初始序列：' + (a.join(', ') || '空')));
        if (!a.length) {
          push(steps, [0], '初始序列为空，得到一棵空树', mkSnap(st, {}, 'AVL 树', '空树'));
          return { steps: steps, state: st };
        }
        for (i = 0; i < a.length; i++) { avlInsert(st, steps, a[i], '建树：插入 ' + a[i]); }
        push(steps, [0], '建树完成：所有结点的平衡因子都在 {-1,0,1} 内', mkSnap(st, {}, 'AVL 树 · 建树完成', '结点数 ' + a.length));
        return { steps: steps, state: st };
      }
      if (key === 'insert') {
        x = parseInt(arg, 10);
        if (!isFinite(x)) {
          push(steps, [1], '插入失败：请在「值」输入框中填写一个整数。', mkSnap(st, {}, 'AVL 树', '输入非法'));
          return { steps: steps, state: st };
        }
        avlInsert(st, steps, x, '插入 ' + x);
        return { steps: steps, state: st };
      }
      if (key === 'find' || key === 'search') {
        x = parseInt(arg, 10);
        if (!isFinite(x)) {
          push(steps, [16], '查找失败：请在「值」输入框中填写一个整数。', mkSnap(st, {}, 'AVL 树', '输入非法'));
          return { steps: steps, state: st };
        }
        findCore(st, steps, x, '查找 ' + x, AL);
        return { steps: steps, state: st };
      }
      if (key === 'delete') {
        x = parseInt(arg, 10);
        if (!isFinite(x)) {
          push(steps, [12], '删除失败：请在「值」输入框中填写一个整数。', mkSnap(st, {}, 'AVL 树', '输入非法'));
          return { steps: steps, state: st };
        }
        avlDelete(st, steps, x, '删除 ' + x);
        return { steps: steps, state: st };
      }
      a = DSV.nums(v.init, 10);
      st = newState();
      push(steps, [0], '开始建立 AVL 树：依次插入 ' + a.join(' → '), mkSnap(st, {}, 'AVL 树 · 建树', '初始序列：' + a.join(', ')));
      for (i = 0; i < a.length; i++) { avlInsert(st, steps, a[i], '建树：插入 ' + a[i]); }
      push(steps, [0], '建树完成', mkSnap(st, {}, 'AVL 树 · 建树完成', '结点数 ' + a.length));
      return { steps: steps, state: st };
    },
    render: function (kr, s) {
      if (!s) {
        kr.html('__empty', S.text(500, 250, '尚未开始：点击「建树」或「插入」开始演示。', 'vs'));
        kr.end();
        return;
      }
      drawTreeSnap(kr, s, {
        top: 100, dy: 76, dx: 48,
        node: function (n) {
          var bf = bfOf(n);
          var bfs = (bf > 0 ? '+' : '') + bf;
          var inner = S.circle(0, 0, 24) + S.text(0, 0, n.v) +
            S.rect(12, -49, 28, 19, 'cell' + (Math.abs(bf) > 1 ? ' swap' : '')) +
            S.text(26, -39, bfs, 'nd-label');
          return { inner: inner, cls: s.hl[n.id] || '' };
        }
      });
      if (s.root) {
        kr.html('__lg', S.text(500, 500, '右上角小框为平衡因子 bf（|bf| > 1 时标红，随即触发旋转修正）', 'vs'));
      }
      kr.end();
    }
  });

})();
