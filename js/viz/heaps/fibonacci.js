/* ============================================================
   堆结构 · 斐波那契堆（fibonacci）
   自原 js/viz-heaps.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.heaps;
  var push = H.push, kidsOf = H.kidsOf, layoutF = H.layoutF, drawFNode = H.drawFNode,
      drawForest = H.drawForest;

  /* ---------------- 本主题私有助手 ---------------- */
  var FIB_CODE = [
    '// 斐波那契堆：根组成双链表，每结点有孩子链表；lazy 合并，仅 extractMin 时整理',
    'insert(x):',                           // 1
    '  新建结点加入根链表',
    'extractMin():',                        // 3
    '  m = 根链表中值最小的根',
    '  把 m 的孩子移到根链表',              // 5
    '  consolidate(): 合并根链表中度数相同的树', // 6
    'decreaseKey(x, k):',                   // 7
    '  x.v = k',
    '  if x.v < x.parent.v: cut(x); cascadingCut(x.parent)'
  ];

  DSV.register({
    id: 'fibonacci', name: '斐波那契堆', category: '堆结构',
    desc: '斐波那契堆是理论上最优的堆：插入、合并、减小关键字均为摊还 O(1)，extractMin 摊还 O(log n)。它采用「惰性合并」——插入只挂到根链表，删除最小值时才用 consolidate 合并同度根；减小关键字触发 cut 与级联剪枝（cascading cut）。',
    code: FIB_CODE,
    viewBox: '0 0 1000 620',
    inputs: [{ key: 'init', label: '初始序列', def: '23,7,21,3,17,11,29,5', hint: '逗号分隔的数字' }],
    actions: [
      { key: 'build', label: '建堆', primary: true },
      { key: 'insert', label: '插入', arg: { label: '值', def: '4' } },
      { key: 'deleteMin', label: '删除最小值' },
      { key: 'decreaseKey', label: '减小关键字', arg: { label: '值,新值', def: '21,2' } },
      { key: 'findMin', label: '查看最小值' }
    ],
    samples: [
      { label: '示例：随机', values: { init: '23,7,21,3,17,11,29,5' } },
      { label: '示例：触发级联剪枝', values: { init: '10,20,30,40,50,25' } }
    ],
    random: function () { return { init: DSV.randArr(DSV.ri(6, 9), 1, 99).join(',') }; },
    run: function (v, action, state) {
      // 结点: {id,v,deg,child(首孩子),sibling,parent,mark}；roots: 数组
      var st = state || { roots: [], next: 1 }, steps = [];
      // 斐波那契结点的 parent/child/sibling 构成环，无法用 JSON 克隆；
      // 快照只需用于渲染，故沿 child/sibling 复制出无环结构（丢弃 parent 指针）
      function cloneFib(roots) {
        function cloneNode(n) {
          if (!n) { return null; }
          var c = { id: n.id, v: n.v, deg: n.deg, mark: !!n.mark, child: null, sibling: null, parent: null };
          var kids = [], ch = n.child;
          while (ch) { kids.push(cloneNode(ch)); ch = ch.sibling; }
          for (var i = 0; i < kids.length; i++) { kids[i].sibling = (i + 1 < kids.length) ? kids[i + 1] : null; }
          c.child = kids.length ? kids[0] : null;
          return c;
        }
        return (roots || []).map(cloneNode);
      }
      function snap(hl, title, sub) { return { roots: cloneFib(st.roots), hl: hl || {}, title: title || '斐波那契堆', sub: sub || '' }; }
      function mkF(x) { var t = { id: 'f' + st.next, v: x, deg: 0, child: null, sibling: null, parent: null, mark: false }; st.next++; return t; }
      function childrenArr(n) { var a = [], c = n.child; while (c) { a.push(c); c = c.sibling; } return a; }
      function addChild(p, c) { c.parent = p; c.sibling = p.child; p.child = c; p.deg++; c.mark = false; }
      function findNode(val) {
        var found = null;
        function dfs(n) { if (!n || found) { return; } if (n.v === val) { found = n; return; } var c = n.child; while (c) { dfs(c); c = c.sibling; } }
        st.roots.forEach(function (r) { dfs(r); });
        return found;
      }
      function concat(arr) { return arr.length ? arr.map(function (c) { return '(' + c.v + ',d' + c.deg + ')'; }).join(',') : '无'; }

      if (action.key === 'build') {
        st = { roots: [], next: 1 };
        var vals = DSV.nums(v.init, 30);
        if (!vals.length) { return []; }
        push(steps, [1], '开始建堆：逐个插入 ' + vals.join(','), snap({}, '斐波那契堆', '建堆'));
        var lastNode = null;
        vals.forEach(function (xv) {
          var node = mkF(xv); st.roots.push(node);
          push(steps, [1, 2], '创建结点 ' + xv + ' 并加入根链表' + (lastNode ? '（紧随 ' + lastNode.v + ' 之后）' : ''), snap({ [node.id]: 'active' }, '斐波那契堆', '插入 ' + xv));
          lastNode = node;
        });
        return { steps: steps, state: st };
      }

      if (action.key === 'insert') {
        var x = Number(action.arg);
        if (!isFinite(x)) { push(steps, [1], '请输入合法的插入值。', snap({}, '斐波那契堆', '插入')); return { steps: steps, state: st }; }
        var node = mkF(x); st.roots.push(node);
        push(steps, [1, 2], '创建结点 ' + x + ' 并入根链表（懒合并，O(1)）', snap({ [node.id]: 'active' }, '斐波那契堆', '插入 ' + x));
        return { steps: steps, state: st };
      }

      if (action.key === 'deleteMin') {
        if (!st.roots.length) { push(steps, [3], '堆为空，无法删除最小值。', snap({}, '斐波那契堆', '空堆')); return { steps: steps, state: st }; }
        var minR = st.roots[0], mi = 0;
        for (var i = 1; i < st.roots.length; i++) { if (st.roots[i].v < minR.v) { minR = st.roots[i]; mi = i; } }
        push(steps, [3, 4], '根链表中值最小的根是 ' + minR.v, snap({ [minR.id]: 'active' }, '斐波那契堆', '删除最小值'));
        st.roots.splice(mi, 1);
        var kids = childrenArr(minR);
        kids.forEach(function (c) { c.parent = null; st.roots.push(c); });
        push(steps, [5], '把 ' + minR.v + ' 的孩子 ' + concat(kids) + ' 移到根链表', snap({}, '斐波那契堆', '孩子入根链表'));
        // consolidate
        var A = {};
        var keep = [];
        st.roots.forEach(function (r) {
          var x = r;
          while (A[x.deg] && A[x.deg] !== x) {
            var y = A[x.deg]; A[x.deg] = null;
            if (x.v > y.v) { var t = x; x = y; y = t; }
            addChild(x, y);
            push(steps, [6], '合并两棵同度(d=' + x.deg + ')的树：根 ' + x.v + ' 成为 ' + y.v + ' 的父结点', snap({ [x.id]: 'active', [y.id]: 'compare' }, '斐波那契堆', 'consolidate'));
          }
          A[x.deg] = x;
        });
        st.roots = Object.keys(A).map(function (k) { return A[k]; }).filter(Boolean);
        push(steps, [6], 'consolidate 完成，根链表合并为 ' + st.roots.length + ' 棵树', snap({}, '斐波那契堆', '整理完成'));
        return { steps: steps, state: st };
      }

      if (action.key === 'decreaseKey') {
        var parts = String(action.arg).split(/[,\s，]+/).map(Number);
        var oldV = parts[0], newV = parts[1];
        if (!isFinite(oldV) || !isFinite(newV)) { push(steps, [7], '请输入「原值,新值」。', snap({}, '斐波那契堆', '减小关键字')); return { steps: steps, state: st }; }
        var node = findNode(oldV);
        if (!node) { push(steps, [7], '堆中不存在值 ' + oldV + '。', snap({}, '斐波那契堆', '减小关键字')); return { steps: steps, state: st }; }
        if (newV >= oldV) { push(steps, [7], '新值必须严格小于原值。', snap({}, '斐波那契堆', '减小关键字')); return { steps: steps, state: st }; }
        node.v = newV;
        push(steps, [7, 8], '将结点 ' + oldV + ' 的值减小为 ' + newV, snap({ [node.id]: 'active' }, '斐波那契堆', '减小关键字'));
        if (node.parent) {
          if (newV >= node.parent.v) {
            push(steps, [8], '新值 ' + newV + ' ≥ 父结点 ' + node.parent.v + '，无需剪枝', snap({ [node.id]: 'done' }, '斐波那契堆', '无需剪枝'));
          } else {
            // cut
            var parent = node.parent;
            function cut(c) {
              if (!c.parent) { return; }
              var p = c.parent;
              // 从 p 的孩子链表中移除 c
              if (p.child === c) { p.child = c.sibling; }
              else { var sib = p.child; while (sib && sib.sibling !== c) { sib = sib.sibling; } if (sib) { sib.sibling = c.sibling; } }
              p.deg--;
              c.parent = null; c.sibling = null; c.mark = false;
              st.roots.push(c);
            }
            cut(node);
            push(steps, [8], '新值 ' + newV + ' < 父结点 ' + parent.v + '，将 ' + newV + ' 从父结点剪下并加入根链表（cut）',
              snap({ [node.id]: 'active' }, '斐波那契堆', 'cut'));
            var p = parent;
            while (p && p.mark) {
              var cp = p.parent;
              cut(p);
              push(steps, [9], '父结点 ' + (p.v) + ' 已被标记（mark），继续级联剪枝（cascading cut）', snap({ [p.id]: 'active' }, '斐波那契堆', '级联剪枝'));
              p = cp;
            }
            if (p) { p.mark = true; push(steps, [9], '父结点 ' + p.v + ' 未被标记，打上 mark 标记，级联剪枝结束', snap({ [p.id]: 'active' }, '斐波那契堆', '标记 mark')); }
          }
        } else {
          push(steps, [8], node.v + ' 已在根链表，直接减小即可', snap({ [node.id]: 'done' }, '斐波那契堆', '根为最小值'));
        }
        return { steps: steps, state: st };
      }

      if (action.key === 'findMin') {
        if (!st.roots.length) { push(steps, [3], '堆为空。', snap({}, '斐波那契堆', '空堆')); return { steps: steps, state: st }; }
        var m = st.roots[0];
        st.roots.forEach(function (r) { if (r.v < m.v) { m = r; } });
        push(steps, [3], '最小值即根链表中最小者：' + m.v, snap({ [m.id]: 'active' }, '斐波那契堆', '查看最小值'));
        return { steps: steps, state: st };
      }

      push(steps, [0], '请选择操作。', snap({}, '斐波那契堆', '就绪'));
      return { steps: steps, state: st };
    },
    render: function (kr, s) {
      if (!s) { kr.html('__t', S.text(500, 28, '斐波那契堆', 'vt')); kr.end(); return; }
      var roots = (s.roots || []).filter(function (x) { return x; });
      drawForest(kr, roots, s.hl, s.title, s.sub, { extra: function (n) { return n.mark ? '★' : ''; } });
    }
  });

})();
