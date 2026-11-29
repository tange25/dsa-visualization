/* ============================================================
   索引结构 · 伸展树（splay）
   自原 js/viz-indexing1.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.indexing;
  var push = H.push, one = H.one, copyHL = H.copyHL, pathHL = H.pathHL, newState = H.newState,
      mkNode = H.mkNode, mkSnap = H.mkSnap, hOf = H.hOf, updH = H.updH, rotate = H.rotate,
      rotName = H.rotName, sideName = H.sideName, insCore = H.insCore,
      drawTreeSnap = H.drawTreeSnap;

  /* ---------------- 本主题私有助手 ---------------- */
  var SP_CODE = [
    '// 伸展树：每次访问（插入 / 查找 / 删除）后，把被访问的结点旋转到根',
    'splay(x):                                       // 把结点 x 旋转到根',
    '  while x 不是根:',
    '    p = x 的父结点; g = p 的父结点（可能不存在）',
    '    if g == null:                    zig    —— 以 p 为轴做一次单旋',
    '    else if x 与 p 同为左孩子 或 同为右孩子:',
    '      zig-zig —— 先以 g 为轴单旋，再以 p 为轴同方向单旋',
    '    else:',
    '      zig-zag —— 先以 p 为轴单旋，再以 g 为轴反方向单旋',
    '',
    'insert(x):  先按二叉搜索树规则插入 x，然后 splay(x)',
    'find(x):    先按二叉搜索树规则查找 x，然后 splay(最后访问的结点)',
    'delete(x):  先 splay(x) 把 x 旋到根，摘掉根结点；',
    '            再把左子树的最大值 splay 到左子树的根，并把原右子树接到它的右边'
  ];

  var SL = {
    e: [10], loop: 10, left: 10, right: 10, dup: 10, attach: 10,
    sp: [1, 2], zig: 4, zz: 6, zg: 8,
    ins: 10, find: 11, del: 12, del2: 13, del3: 13
  };

  function splayUp(st, steps, path, tag, L) {
    var guard = 0, i, hl;
    while (path.length > 1 && guard++ < 60) {
      var t = path[path.length - 1];
      var p = path[path.length - 2];
      var g = path.length >= 3 ? path[path.length - 3] : null;
      var parG = path.length >= 4 ? path[path.length - 4] : null;
      hl = {};
      for (i = 0; i < path.length - 1; i++) { hl[path[i].id] = 'path'; }
      hl[t.id] = 'active';

      if (!g) {
        var s1 = (p.left && p.left.id === t.id) ? 'left' : 'right';
        push(steps, [L.sp[0], L.zig], 'zig 情况：' + t.v + ' 的父结点 ' + p.v + ' 就是根，只需以 ' + p.v + ' 为轴做一次' + rotName(s1) + '，把 ' + t.v + ' 旋上去',
          mkSnap(st, hl, tag, 'zig：以 ' + p.v + ' 为轴' + rotName(s1)));
        rotate(st, p, null, s1);
        path.splice(path.length - 2, 1);
        push(steps, [L.zig], rotName(s1) + '完成：' + t.v + ' 上升一层', mkSnap(st, one(t.id, 'active'), tag, 'zig 完成'));
      } else {
        var sp2 = (g.left && g.left.id === p.id) ? 'left' : 'right';
        var st2 = (p.left && p.left.id === t.id) ? 'left' : 'right';
        if (sp2 === st2) {
          push(steps, [L.sp[0], L.zz], 'zig-zig 情况：' + t.v + ' 与父结点 ' + p.v + ' 同为' + sideName(sp2) + '孩子（同向），先以祖父 ' + g.v +
            ' 为轴' + rotName(sp2) + '，再以父结点 ' + p.v + ' 为轴' + rotName(sp2) + '（两次同向旋转）',
            mkSnap(st, hl, tag, 'zig-zig：同向双旋'));
          rotate(st, g, parG, sp2);
          rotate(st, p, parG, sp2);
          path.splice(path.length - 3, 2);
          push(steps, [L.zz], '两次' + rotName(sp2) + '完成：' + t.v + ' 上升两层', mkSnap(st, one(t.id, 'active'), tag, 'zig-zig 完成'));
        } else {
          push(steps, [L.sp[0], L.zg], 'zig-zag 情况：' + t.v + ' 是父结点的' + sideName(st2) + '孩子，而父结点 ' + p.v + ' 是祖父 ' + g.v +
            ' 的' + sideName(sp2) + '孩子（方向相反），先以父结点 ' + p.v + ' 为轴' + rotName(st2) + '，再以祖父 ' + g.v + ' 为轴' + rotName(sp2),
            mkSnap(st, hl, tag, 'zig-zag：反向双旋'));
          rotate(st, p, g, st2);
          rotate(st, g, parG, sp2);
          path.splice(path.length - 3, 2);
          push(steps, [L.zg], '两次反向旋转完成：' + t.v + ' 上升两层', mkSnap(st, one(t.id, 'active'), tag, 'zig-zag 完成'));
        }
      }
    }
    push(steps, [L.sp[0]], '伸展结束：' + (st.root ? st.root.v : '空') + ' 已成为根结点（刚访问过的结点被推到根，下次再访问它会很快）',
      mkSnap(st, st.root ? one(st.root.id, 'active') : {}, tag, '伸展完成'));
  }

  function splayInsert(st, steps, x, tag) {
    var r = insCore(st, steps, x, tag, SL);
    if (!r.node || r.dup) { return; }
    push(steps, [SL.ins], '插入完成，现在把新结点 ' + x + ' 伸展到根', mkSnap(st, one(r.node.id, 'active'), tag, '准备伸展 ' + x));
    splayUp(st, steps, r.path, tag, SL);
  }

  function splayFind(st, steps, x, tag) {
    if (!st.root) {
      push(steps, [SL.find], '树为空，查找 ' + x + ' 失败', mkSnap(st, {}, tag, '空树'));
      return;
    }
    var p = st.root, path = [p], i, hl;
    while (p) {
      hl = {};
      for (i = 0; i < path.length - 1; i++) { hl[path[i].id] = 'path'; }
      if (p.v === x) {
        push(steps, [SL.find], '比较 ' + x + ' == ' + p.v + '：命中！找到目标结点', mkSnap(st, one(p.id, 'active'), tag, '命中 ' + x));
        splayUp(st, steps, path, tag, SL);
        return;
      }
      hl[p.id] = 'compare';
      var less = x < p.v;
      push(steps, [SL.find], '比较 ' + x + (less ? ' < ' : ' > ') + p.v + '，往' + (less ? '左' : '右') + '子树走', mkSnap(st, hl, tag, '当前结点 ' + p.v));
      p = less ? p.left : p.right;
      if (p) { path.push(p); }
    }
    push(steps, [SL.find], '走到空指针：树中不存在 ' + x + '；按伸展树规则，仍把最后访问的结点 ' + path[path.length - 1].v + ' 伸展到根',
      mkSnap(st, pathHL(path, path[path.length - 1].id, 'active'), tag, '未找到 ' + x));
    splayUp(st, steps, path, tag, SL);
  }

  function splayDelete(st, steps, x, tag) {
    if (!st.root) {
      push(steps, [SL.del], '树为空，无法删除 ' + x, mkSnap(st, {}, tag, '空树'));
      return;
    }
    var p = st.root, path = [p], i, hl;
    while (p && p.v !== x) {
      hl = {};
      for (i = 0; i < path.length - 1; i++) { hl[path[i].id] = 'path'; }
      hl[p.id] = 'compare';
      var less = x < p.v;
      push(steps, [SL.del], '比较 ' + x + (less ? ' < ' : ' > ') + p.v + '，往' + (less ? '左' : '右') + '子树查找待删结点', mkSnap(st, hl, tag, '查找 ' + x));
      p = less ? p.left : p.right;
      if (p) { path.push(p); }
    }
    if (!p) {
      push(steps, [SL.del], '未找到 ' + x + '；按伸展树规则，仍把最后访问的结点 ' + path[path.length - 1].v + ' 伸展到根',
        mkSnap(st, pathHL(path, path[path.length - 1].id, 'active'), tag, '未找到 ' + x));
      splayUp(st, steps, path, tag, SL);
      push(steps, [SL.del], '删除结束：树中不存在 ' + x, mkSnap(st, {}, tag, '删除失败'));
      return;
    }
    push(steps, [SL.del], '找到 ' + x + '，先把它伸展到根', mkSnap(st, one(p.id, 'active'), tag, '命中 ' + x));
    splayUp(st, steps, path, tag, SL);

    var leftSub = st.root.left, rightSub = st.root.right;
    push(steps, [SL.del2], '根结点 ' + x + ' 就是待删结点，直接摘掉：剩下左子树（全部小于 ' + x + '）和右子树（全部大于 ' + x + '）',
      mkSnap(st, {}, tag, '摘掉根结点'));
    if (!leftSub) {
      st.root = rightSub;
      push(steps, [SL.del2], '左子树为空，直接用右子树作为新的根', mkSnap(st, {}, tag, '删除 ' + x + ' 完成'));
      return;
    }
    st.root = leftSub;
    push(steps, [SL.del3], '左子树不为空：暂时以左子树为整棵树，找出其中的最大值（一直往右走），把它伸展到根',
      mkSnap(st, {}, tag, '在左子树中找最大值'));
    var m = leftSub, mpath = [m];
    while (m.right) {
      push(steps, [SL.del3], '当前结点 ' + m.v + ' 还有右孩子，继续往右走', mkSnap(st, pathHL(mpath, m.id, 'compare'), tag, '寻找最大值'));
      m = m.right; mpath.push(m);
    }
    push(steps, [SL.del3], '左子树的最大值是 ' + m.v + '，把它伸展到根', mkSnap(st, one(m.id, 'active'), tag, '最大值 = ' + m.v));
    splayUp(st, steps, mpath, tag, SL);
    st.root.right = rightSub;
    push(steps, [SL.del3], '把原来的右子树接到新根 ' + st.root.v + ' 的右边（它原来没有右孩子，且右子树所有值都大于它）',
      mkSnap(st, one(st.root.id, 'active'), tag, '删除 ' + x + ' 完成'));
  }

  DSV.register({
    id: 'splay', name: '伸展树', category: '索引结构',
    desc: '伸展树不维护任何平衡信息，而是利用局部性：每次访问（插入/查找/删除）后都把被访问的结点用 zig（单旋）、zig-zig（同向双旋）、zig-zag（反向双旋）旋转到根。单次的摊还代价为 O(log n)，频繁访问的结点会靠近根部。',
    code: SP_CODE,
    inputs: [{ key: 'init', label: '初始序列', def: '10,20,30', hint: '逗号分隔的整数' }],
    actions: [
      { key: 'build', label: '建树', primary: true },
      { key: 'insert', label: '插入', arg: { label: '值', def: '40' } },
      { key: 'find', label: '查找', arg: { label: '值', def: '20' } },
      { key: 'delete', label: '删除', arg: { label: '值', def: '30' } }
    ],
    samples: [
      { label: '示例：触发 zig-zig（同向双旋，50,20,80,10）', values: { init: '50,20,80,10' } },
      { label: '示例：触发 zig-zag（反向双旋，10,30,20）', values: { init: '10,30,20' } },
      { label: '示例：触发 zig（单旋，50,30,20）', values: { init: '50,30,20' } },
      { label: '示例：综合序列（多种伸展）', values: { init: '50,30,70,20,40,60,10' } }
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
        push(steps, [0], '开始建立伸展树：依次插入 ' + (a.length ? a.join(' → ') : '（空序列）'), mkSnap(st, {}, '伸展树 · 建树', '初始序列：' + (a.join(', ') || '空')));
        if (!a.length) {
          push(steps, [0], '初始序列为空，得到一棵空树', mkSnap(st, {}, '伸展树', '空树'));
          return { steps: steps, state: st };
        }
        for (i = 0; i < a.length; i++) { splayInsert(st, steps, a[i], '建树：插入 ' + a[i]); }
        push(steps, [0], '建树完成：最后插入的 ' + a[a.length - 1] + ' 已经在根上', mkSnap(st, {}, '伸展树 · 建树完成', '结点数 ' + a.length));
        return { steps: steps, state: st };
      }
      if (key === 'insert') {
        x = parseInt(arg, 10);
        if (!isFinite(x)) {
          push(steps, [10], '插入失败：请在「值」输入框中填写一个整数。', mkSnap(st, {}, '伸展树', '输入非法'));
          return { steps: steps, state: st };
        }
        splayInsert(st, steps, x, '插入 ' + x);
        return { steps: steps, state: st };
      }
      if (key === 'find' || key === 'search') {
        x = parseInt(arg, 10);
        if (!isFinite(x)) {
          push(steps, [11], '查找失败：请在「值」输入框中填写一个整数。', mkSnap(st, {}, '伸展树', '输入非法'));
          return { steps: steps, state: st };
        }
        splayFind(st, steps, x, '查找 ' + x);
        return { steps: steps, state: st };
      }
      if (key === 'delete') {
        x = parseInt(arg, 10);
        if (!isFinite(x)) {
          push(steps, [12], '删除失败：请在「值」输入框中填写一个整数。', mkSnap(st, {}, '伸展树', '输入非法'));
          return { steps: steps, state: st };
        }
        splayDelete(st, steps, x, '删除 ' + x);
        return { steps: steps, state: st };
      }
      a = DSV.nums(v.init, 10);
      st = newState();
      push(steps, [0], '开始建立伸展树：依次插入 ' + a.join(' → '), mkSnap(st, {}, '伸展树 · 建树', '初始序列：' + a.join(', ')));
      for (i = 0; i < a.length; i++) { splayInsert(st, steps, a[i], '建树：插入 ' + a[i]); }
      push(steps, [0], '建树完成', mkSnap(st, {}, '伸展树 · 建树完成', '结点数 ' + a.length));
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
