/* ============================================================
   索引结构 · 红黑树（redblack）
   自原 js/viz-indexing1.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.indexing;
  var push = H.push, one = H.one, copyHL = H.copyHL, newState = H.newState, mkNode = H.mkNode,
      mkSnap = H.mkSnap, hOf = H.hOf, updH = H.updH, findParent = H.findParent, rotate = H.rotate,
      rotName = H.rotName, sideName = H.sideName, insCore = H.insCore, findCore = H.findCore,
      drawTreeSnap = H.drawTreeSnap;

  /* ---------------- 本主题私有助手 ---------------- */
  var RB_CODE = [
    '// 红黑树：①根结点必黑 ②红结点的孩子必黑 ③任一结点到后代叶子的黑高相同',
    'insert(x):',
    '  按二叉搜索树的规则插入 x，并把新结点染成红色',
    '  while x != root and x 的父结点是红色:            // 出现双红冲突',
    '    g = x 的祖父; u = x 的叔叔（g 的另一个孩子）',
    '    if u != null and u 是红色:                     // 情况一：叔叔为红',
    '      父结点变黑; 叔叔变黑; 祖父变红; x = 祖父       // 变色后继续上溯',
    '    else:                                          // 情况二：叔叔为黑',
    '      if x 与父结点同为左孩子 或 同为右孩子:         // LL / RR',
    '        父结点变黑; 祖父变红; 以祖父为轴单旋',
    '      else:                                        // LR / RL',
    '        先以父结点为轴单旋，转化成 LL / RR 后再按上面处理',
    '  最后把根结点强制染成黑色',
    '',
    'find(x):',
    '  p = root',
    '  while p != null:',
    '    if x == p.val: return p                        // 命中',
    '    else if x < p.val: p = p.left',
    '    else: p = p.right',
    '  return null                                      // 未找到'
  ];

  var RL = {
    e: [2], loop: 2, left: 2, right: 2, dup: 2, attach: 2,
    red: 2, wh: 3, gu: 4, ured: 5, recol: 6, rot: 9, rot0: 11, root: 12,
    f: [15, 16], feq: 17, fleft: 18, fright: 19, fnull: 20
  };

  function rbFixup(st, steps, z, tag) {
    var cur = z, par, g, u, parG, parSide, curSide, hl, tmp;

    while (true) {
      par = findParent(st.root, cur);
      if (!par) { break; }
      if (par.c !== 'red') {
        hl = one(cur.id, 'active'); hl[par.id] = 'done';
        push(steps, [RL.wh], '父结点 ' + par.v + ' 是黑色，没有出现双红冲突，修正结束', mkSnap(st, hl, tag, '父结点为黑，无需修正'));
        break;
      }
      g = findParent(st.root, par);
      if (!g) { break; }
      u = (g.left && g.left.id === par.id) ? g.right : g.left;
      parG = findParent(st.root, g);
      hl = one(cur.id, 'active'); hl[par.id] = 'swap'; hl[g.id] = 'compare';
      if (u) { hl[u.id] = 'compare'; }
      push(steps, [RL.wh, RL.gu], '当前结点 ' + cur.v + '（红）与父结点 ' + par.v + '（红）构成双红冲突；祖父是 ' + g.v + '，叔叔是 ' +
        (u ? u.v + '（' + (u.c === 'red' ? '红' : '黑') + '）' : '空（按黑色处理）'), mkSnap(st, hl, tag, '双红冲突'));

      if (u && u.c === 'red') {
        par.c = 'black'; u.c = 'black'; g.c = 'red';
        hl = one(cur.id, 'swap'); hl[par.id] = 'done'; hl[u.id] = 'done'; hl[g.id] = 'swap';
        push(steps, [RL.ured, RL.recol], '叔叔 ' + u.v + ' 是红色：把父结点 ' + par.v + ' 与叔叔 ' + u.v + ' 都变黑、祖父 ' + g.v +
          ' 变红（黑高不变），然后把当前结点上移到祖父 ' + g.v + ' 继续检查', mkSnap(st, hl, tag, '叔叔为红 → 变色上溯'));
        cur = g;
        continue;
      }

      parSide = (g.left && g.left.id === par.id) ? 'left' : 'right';
      curSide = (par.left && par.left.id === cur.id) ? 'left' : 'right';
      if (parSide !== curSide) {
        var kind1 = parSide === 'left' ? 'LR' : 'RL';
        push(steps, [RL.rot0], '叔叔为黑，且当前是 ' + kind1 + ' 型（父结点是祖父的' + sideName(parSide) + '孩子，而当前结点是父结点的' +
          sideName(curSide) + '孩子，方向相反）：先以父结点 ' + par.v + ' 为轴' + rotName(curSide) + '，把它转化成 LL / RR 型',
          mkSnap(st, one(cur.id, 'active'), tag, kind1 + ' 型 → 先以 ' + par.v + ' 为轴' + rotName(curSide)));
        rotate(st, par, g, curSide);
        push(steps, [RL.rot0], rotName(curSide) + '完成：' + cur.v + ' 上升一层，现在它和父结点在同一侧，已转化为 ' +
          (parSide === 'left' ? 'LL' : 'RR') + ' 型', mkSnap(st, {}, tag, '转化为单旋型'));
        tmp = par; par = cur; cur = tmp;
        parSide = (g.left && g.left.id === par.id) ? 'left' : 'right';
      }
      var kind2 = parSide === 'left' ? 'LL' : 'RR';
      push(steps, [RL.rot], '叔叔为黑，当前是 ' + kind2 + ' 型：把父结点 ' + par.v + ' 变黑、祖父 ' + g.v + ' 变红，再以祖父 ' + g.v +
        ' 为轴' + rotName(parSide), mkSnap(st, one(cur.id, 'active'), tag, kind2 + ' 型 → 变色 + 以 ' + g.v + ' 为轴' + rotName(parSide)));
      par.c = 'black'; g.c = 'red';
      rotate(st, g, parG, parSide);
      push(steps, [RL.rot], rotName(parSide) + '完成：' + par.v + ' 成为子树根（黑色），双红冲突解除', mkSnap(st, {}, tag, kind2 + ' 修正完成'));
      break;
    }

    if (st.root && st.root.c !== 'black') {
      st.root.c = 'black';
      push(steps, [RL.root], '根结点必须保持黑色，把根 ' + st.root.v + ' 染黑', mkSnap(st, one(st.root.id, 'active'), tag, '根结点置黑'));
    } else if (st.root) {
      push(steps, [RL.root], '根结点 ' + st.root.v + ' 已是黑色，满足红黑树性质', mkSnap(st, one(st.root.id, 'active'), tag, '根结点为黑'));
    }
  }

  function rbInsert(st, steps, x, tag) {
    var r = insCore(st, steps, x, tag, RL, { c: 'red' });
    if (!r.node || r.dup) { return; }
    push(steps, [RL.red], '新插入的结点 ' + x + ' 染成红色：红色不改变任何路径上的黑高，只可能违反「红结点的孩子必黑」',
      mkSnap(st, one(r.node.id, 'active'), tag, '新结点为红'));
    rbFixup(st, steps, r.node, tag);
  }

  var RING = { active: '#e6ad10', compare: '#1565a8', swap: '#a8402f', path: '#8d4fa0', done: '#2f6b3f', dead: '#8e8e8e' };

  function ringOf(cls) {
    if (!cls || !RING[cls]) { return ''; }
    return S.circle(0, 0, 31, '', ' style="fill:none;stroke:' + RING[cls] + ';stroke-width:3"');
  }

  DSV.register({
    id: 'redblack', name: '红黑树', category: '索引结构',
    desc: '红黑树用「结点颜色 + 黑高」维持近似平衡：根必黑、红结点的孩子必黑、任一结点到后代叶子的黑高相同。插入的新结点先染红，出现双红冲突时，叔叔为红就变色并把冲突上移，叔叔为黑就用 LL/RR/LR/RL 旋转加变色解决，最后根强制置黑。查找/插入/删除均为 O(log n)，旋转次数比 AVL 树更少。',
    code: RB_CODE,
    inputs: [{ key: 'init', label: '初始序列', def: '10,20,30', hint: '逗号分隔的整数' }],
    actions: [
      { key: 'build', label: '建树', primary: true },
      { key: 'insert', label: '插入', arg: { label: '值', def: '15' } },
      { key: 'find', label: '查找', arg: { label: '值', def: '20' } }
    ],
    samples: [
      { label: '示例：触发 RR 左旋变色（叔叔为黑，10,20,30）', values: { init: '10,20,30' } },
      { label: '示例：叔叔为红 → 变色上溯（10,20,30,15）', values: { init: '10,20,30,15' } },
      { label: '示例：触发 LR（先左旋后右旋，30,10,20）', values: { init: '30,10,20' } },
      { label: '示例：综合建树（多次变色与旋转）', values: { init: '10,20,30,15,25,5,1,40' } }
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
        push(steps, [0], '开始建立红黑树：依次插入 ' + (a.length ? a.join(' → ') : '（空序列）'), mkSnap(st, {}, '红黑树 · 建树', '初始序列：' + (a.join(', ') || '空')));
        if (!a.length) {
          push(steps, [0], '初始序列为空，得到一棵空树', mkSnap(st, {}, '红黑树', '空树'));
          return { steps: steps, state: st };
        }
        for (i = 0; i < a.length; i++) { rbInsert(st, steps, a[i], '建树：插入 ' + a[i]); }
        push(steps, [0], '建树完成：满足根黑、红结点孩子必黑、各路径黑高相同', mkSnap(st, {}, '红黑树 · 建树完成', '结点数 ' + a.length));
        return { steps: steps, state: st };
      }
      if (key === 'insert') {
        x = parseInt(arg, 10);
        if (!isFinite(x)) {
          push(steps, [1], '插入失败：请在「值」输入框中填写一个整数。', mkSnap(st, {}, '红黑树', '输入非法'));
          return { steps: steps, state: st };
        }
        rbInsert(st, steps, x, '插入 ' + x);
        return { steps: steps, state: st };
      }
      if (key === 'find' || key === 'search') {
        x = parseInt(arg, 10);
        if (!isFinite(x)) {
          push(steps, [14], '查找失败：请在「值」输入框中填写一个整数。', mkSnap(st, {}, '红黑树', '输入非法'));
          return { steps: steps, state: st };
        }
        findCore(st, steps, x, '查找 ' + x, RL);
        return { steps: steps, state: st };
      }
      a = DSV.nums(v.init, 10);
      st = newState();
      push(steps, [0], '开始建立红黑树：依次插入 ' + a.join(' → '), mkSnap(st, {}, '红黑树 · 建树', '初始序列：' + a.join(', ')));
      for (i = 0; i < a.length; i++) { rbInsert(st, steps, a[i], '建树：插入 ' + a[i]); }
      push(steps, [0], '建树完成', mkSnap(st, {}, '红黑树 · 建树完成', '结点数 ' + a.length));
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
          var cls = n.c === 'red' ? 'red' : 'black';
          var st2 = s.hl[n.id] || '';
          var inner = ringOf(st2) + S.circle(0, 0, 24) + S.text(0, 0, n.v);
          return { inner: inner, cls: cls + (st2 === 'dead' ? ' dim' : '') };
        }
      });
      kr.html('__lg', S.circle(386, 486, 8, '', ' style="fill:#e6675f;stroke:#8e2b2b"') +
        S.text(402, 486, '红结点', 'vs', ' style="text-anchor:start"') +
        S.circle(556, 486, 8, '', ' style="fill:#2b2b2b;stroke:#000"') +
        S.text(572, 486, '黑结点（外圈表示当前操作状态）', 'vs', ' style="text-anchor:start"'));
      kr.end();
    }
  });

})();
