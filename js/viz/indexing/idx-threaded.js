/* ============================================================
   索引结构 · 线索二叉树（idx-threaded）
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
  function thSnap(st, o, msg) {
    o = o || {};
    var nodes = [];
    thWalk(st.root, function (n) {
      nodes.push({
        id: n.id, v: n.v,
        ltag: n.ltag || 0, rtag: n.rtag || 0,
        leftId: n.left ? n.left.id : null,
        rightId: n.right ? n.right.id : null
      });
    });
    return { nodes: nodes, hl: o.hl || {}, msg: msg || '' };
  }

  function thWalk(n, fn) {
    if (!n) { return; }
    fn(n);
    thWalk(n.ltag === 1 ? null : n.left, fn);
    thWalk(n.rtag === 1 ? null : n.right, fn);
  }

  DSV.register({
    id: 'idx-threaded', name: '线索二叉树', category: '索引结构',
    desc: '把二叉树中的空左/右指针改作线索：左空指针指中序前驱、右空指针指中序后继，遍历就不再需要栈或递归。线索化一次性 O(n)，之后沿右线索逐个访问仍是 O(n)，空间上省去栈。',
    code: [
      '// 中序线索化：ltag=1 表示左指针是前驱线索',
      'thread(root):',
      '  seq = 中序遍历得到的结点序列',
      '  for i = 0 to seq.length-1:',
      '    if seq[i].left == null:',
      '      seq[i].ltag = 1;  seq[i].left = seq[i-1]   // 前驱',
      '    if seq[i].right == null:',
      '      seq[i].rtag = 1;  seq[i].right = seq[i+1]  // 后继',
      '',
      '// 按中序线索遍历（不写栈）',
      'walk(root):',
      '  p = root; while p.ltag == 0: p = p.left       // 走到最左下',
      '  while p != null:',
      '    访问 p',
      '    if p.rtag == 1: p = p.right                 // 右线索 → 直接跳后继',
      '    else: p = 右子树中的最左下结点'
    ],
    inputs: [{ key: 'init', label: '建树序列', def: '50,30,70,20,40,60,80', hint: 'BST 规则建树，逗号分隔' }],
    actions: [
      { key: 'build', label: '建树并线索化', primary: true },
      { key: 'walk', label: '按线索中序遍历' }
    ],
    samples: [
      { label: '示例：满二叉树', values: { init: '50,30,70,20,40,60,80' } },
      { label: '示例：单链', values: { init: '50,40,30,20' } }
    ],
    random: function () { return { init: DSV.shuffle(DSV.randArr(DSV.ri(5, 7), 10, 99)).join(',') }; },
    run: function (v, action, state) {
      var st = state || { root: null, next: 1, threaded: false };
      var steps = [];
      var key = (action && action.key) || 'build';
      var i;
      if (!st.root) {
        var a = DSV.nums(v.init, 12);
        push(steps, [1], '建树：按输入序列 ' + (a.length ? a.join(' → ') : '（空）') + ' 建立二叉搜索树。',
          thSnap(st, {}, '初始化'));
        for (i = 0; i < a.length; i++) { toInsert(st, a[i]); }
        if (!st.root) {
          push(steps, [1], '输入为空，空树无法线索化。', thSnap(st, {}, '请填写结点序列'));
          return { steps: steps, state: st };
        }
        push(steps, [1], '树建好，共 ' + (st.next - 1) + ' 个结点。空指针既浪费又能省去遍历用的栈，下面做中序线索化。',
          thSnap(st, {}, '建树完成，准备线索化'));
      }
      if (key === 'build') {
        if (!st.threaded) {
          var seq = [];
          (function inw(n) { if (!n) { return; } inw(n.left); seq.push(n); inw(n.right); })(st.root);
          var seqTxt = '';
          for (i = 0; i < seq.length; i++) { seqTxt += (i ? ' → ' : '') + seq[i].v; }
          push(steps, [1, 2], '先做一次中序遍历，得到序列：' + seqTxt + '。线索化就是给每个空指针配上它在这条序列里的前驱/后继。',
            thSnap(st, {}, '中序序列：' + seqTxt));
          for (i = 0; i < seq.length; i++) {
            var n = seq[i], pred = i > 0 ? seq[i - 1] : null, succ = i < seq.length - 1 ? seq[i + 1] : null;
            if (!n.left) {
              n.ltag = 1; n.left = pred;
              (function (nn, pr) {
                var h = {}; h[nn.id] = 'active'; if (pr) { h[pr.id] = 'compare'; }
                push(steps, [3, 4], '结点 ' + nn.v + ' 的左孩子为空：令左线索（ltag=1）指向前驱 ' + (pr ? pr.v : 'null（序列头）') + '。',
                  thSnap(st, { hl: h }, nn.v + ' 的左空指针 → 前驱' + (pr ? ' ' + pr.v : ' null')));
              })(n, pred);
            }
            if (!n.right) {
              n.rtag = 1; n.right = succ;
              (function (nn, sc) {
                var h = {}; h[nn.id] = 'active'; if (sc) { h[sc.id] = 'compare'; }
                push(steps, [5, 6], '结点 ' + nn.v + ' 的右孩子为空：令右线索（rtag=1）指向后继 ' + (sc ? sc.v : 'null（序列尾）') + '。',
                  thSnap(st, { hl: h }, nn.v + ' 的右空指针 → 后继' + (sc ? ' ' + sc.v : ' null')));
              })(n, succ);
            }
          }
          st.threaded = true;
          push(steps, [1], '线索化完成：图中虚线即为线索（左虚线=前驱，右虚线=后继）。接下来可以点「按线索中序遍历」，全程不写栈。',
            thSnap(st, {}, '虚线 = 线索，准备遍历'));
        } else {
          push(steps, [1], '树已经线索化过（状态保留）。直接点「按线索中序遍历」演示无栈遍历。', thSnap(st, {}, '请点「按线索中序遍历」'));
        }
        return { steps: steps, state: st };
      }
      /* walk：按线索中序遍历 */
      if (!st.threaded) {
        push(steps, [9], '请先点「建树并线索化」。', thSnap(st, {}, '请先建树'));
        return { steps: steps, state: st };
      }
      var p = st.root;
      while (!p.ltag && p.left) { p = p.left; }
      push(steps, [10, 11], '按线索遍历开始：从根出发，沿左指针一直走到最左下结点 ' + p.v + '（它就是中序第一个结点）。',
        thSnap(st, { hl: (function () { var h = {}; h[p.id] = 'active'; return h; })() }, '起点 = ' + p.v));
      var outVals = [], outIds = [], guard = 0;
      while (p && guard++ < 100) {
        outVals.push(p.v); outIds.push(p.id);
        (function (cur) {
          var h = {};
          for (var k = 0; k < outIds.length; k++) { h[outIds[k]] = 'done'; }
          h[cur.id] = 'active';
          push(steps, [12, 13], '访问 ' + cur.v + '，当前输出：' + outVals.join(' → ') + '。',
            thSnap(st, { hl: h }, '已访问：' + outVals.join(' ')));
        })(p);
        if (p.rtag === 1) {
          var nx = p.right;
          (function (cur, nxt) {
            var h = {};
            for (var k = 0; k < outIds.length; k++) { h[outIds[k]] = 'done'; }
            if (nxt) { h[nxt.id] = 'active'; }
            push(steps, [14], cur.v + ' 的右指针是右线索 → 直接跳到后继 ' + (nxt ? nxt.v : 'null（遍历结束）') + '，不需要栈帮忙回退。',
              thSnap(st, { hl: h }, cur.v + ' → 右线索 → ' + (nxt ? nxt.v : '结束')));
          })(p, nx);
          p = nx;
        } else {
          p = p.right;
          while (p && !p.ltag && p.left) { p = p.left; }
          (function (cur) {
            var h = {};
            for (var k = 0; k < outIds.length; k++) { h[outIds[k]] = 'done'; }
            if (cur) { h[cur.id] = 'active'; }
            push(steps, [15], cur ? (cur.v + ' 的右指针是真孩子 → 进入右子树，再沿左指针走到最左下 ' + cur.v + '（下一个中序结点）。') : '右子树为空，遍历结束。',
              thSnap(st, { hl: h }, cur ? '下一个 = ' + cur.v : '遍历结束'));
          })(p);
        }
      }
      push(steps, [12], '按线索中序遍历完成：' + outVals.join(' → ') + '，全程只用了两条局部指针，没有任何栈。',
        thSnap(st, {}, '中序序列：' + outVals.join(' ')));
      return { steps: steps, state: st };
    },
    render: function (kr, s) {
      if (!s || !s.nodes || !s.nodes.length) {
        kr.html('__e', S.text(500, 280, '线索二叉树：输入结点序列后点击「建树并线索化」。', 'vs'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 26, '线索二叉树（虚线 = 前驱 / 后继线索）', 'vt'));
      kr.html('__s', S.text(500, 50, s.msg || '', 'vs'));
      /* 由扁平结点表重建布局树（真孩子构成的普通树，无线索环） */
      var byId = {};
      s.nodes.forEach(function (n) { byId[n.id] = n; });
      function build(id) {
        var n = byId[id];
        return { id: id, v: n.v,
          left: n.ltag === 1 || !n.leftId ? null : build(n.leftId),
          right: n.rtag === 1 || !n.rightId ? null : build(n.rightId) };
      }
      var lay = DSV.treeLayout(build(s.nodes[0].id), { top: 96, dy: 64 });
      var pos = lay.pos;
      var ge = kr.g('__te', 'translate(0,0)', 'k');
      /* 真边 */
      var ed = '';
      s.nodes.forEach(function (n) {
        var p = pos[n.id];
        if (n.leftId && n.ltag !== 1 && pos[n.leftId]) { ed += S.line(p.x, p.y, pos[n.leftId].x, pos[n.leftId].y, 'edge tree'); }
        if (n.rightId && n.rtag !== 1 && pos[n.rightId]) { ed += S.line(p.x, p.y, pos[n.rightId].x, pos[n.rightId].y, 'edge tree'); }
      });
      kr.html('__realedges', ed, ge);
      /* 线索（虚线曲线） */
      var td = '';
      s.nodes.forEach(function (n) {
        var p = pos[n.id];
        if (n.ltag === 1 && n.leftId && pos[n.leftId]) {
          var q = pos[n.leftId];
          td += S.path('M ' + p.x + ' ' + (p.y + 18) + ' C ' + p.x + ' ' + (p.y + 78) + ', ' + q.x + ' ' + (q.y + 78) + ', ' + q.x + ' ' + (q.y + 18), 'edge path', 'stroke-dasharray="5 4"');
        }
        if (n.rtag === 1 && n.rightId && pos[n.rightId]) {
          var q2 = pos[n.rightId];
          td += S.path('M ' + p.x + ' ' + (p.y + 18) + ' C ' + p.x + ' ' + (p.y + 78) + ', ' + q2.x + ' ' + (q2.y + 78) + ', ' + q2.x + ' ' + (q2.y + 18), 'edge path', 'stroke-dasharray="5 4"');
        }
      });
      kr.html('__threads', td, ge);
      /* 结点 */
      var gn = kr.g('__tn', 'translate(0,0)', 'k');
      s.nodes.forEach(function (n) {
        var p = pos[n.id];
        kr.g('tn_' + n.id, 'translate(' + p.x + ',' + p.y + ')', 'k nd ' + (s.hl[n.id] || ''),
          S.circle(0, 0, 20) + S.text(0, 0, n.v) +
          S.text(-13, -13, n.ltag === 1 ? '⇐' : '', 'tag') + S.text(13, -13, n.rtag === 1 ? '⇒' : '', 'tag'), gn);
      });
      kr.end();
    }
  });

})();
