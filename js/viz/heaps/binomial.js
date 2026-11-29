/* ============================================================
   堆结构 · 二项队列（binomial）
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
  var BINO_CODE = [
    '// 二项队列：由若干棵二项树 B0,B1,B2… 组成的森林，每棵 Bk 含 2^k 个结点',
    'insert(x):',                           // 1
    '  t = new B0(x)',
    '  carry(t)',                           // 3
    'carry(t):',                            // 4
    '  d = t.degree',
    '  while forest[d] != null:',           // 6
    '    t = mergeTrees(t, forest[d])',
    '    forest[d] = null; d = d + 1',
    '  forest[d] = t',
    '',
    'deleteMin():',                         // 10
    '  m = 根中值最小的树',
    '  把 m 的孩子逐一 carry 回 forest',     // 12
    '  return m.v'
  ];

  DSV.register({
    id: 'binomial', name: '二项队列', category: '堆结构',
    desc: '二项队列（二项堆）是若干二项树的森林，每棵 Bk 恰好有 2^k 个结点、高度 k。插入按「二进制进位」合并同阶树（carry），删除最小值先把最小值所在树的孩子拆回森林再合并。插入/合并摊还 O(1)，删除最小值 O(log n)。',
    code: BINO_CODE,
    viewBox: '0 0 1000 600',
    inputs: [{ key: 'init', label: '初始序列', def: '12,7,25,15,28,33,41,9', hint: '逗号分隔的数字' }],
    actions: [
      { key: 'build', label: '建堆', primary: true },
      { key: 'insert', label: '插入', arg: { label: '值', def: '5' } },
      { key: 'deleteMin', label: '删除最小值' },
      { key: 'findMin', label: '查看最小值' }
    ],
    samples: [
      { label: '示例：触发进位合并', values: { init: '1,2,3,4,5,6,7' } },
      { label: '示例：随机', values: { init: '12,7,25,15,28,33,41,9' } }
    ],
    random: function () { return { init: DSV.randArr(DSV.ri(6, 9), 1, 99).join(',') }; },
    run: function (v, action, state) {
      // 状态：forest 为数组，forest[d] = 根结点或 null；结点 {id,v,deg,kids:[]}
      var st = state || { forest: [], next: 1 }, steps = [];
      function snap(hl, title, sub) { return { forest: DSV.clone(st.forest), hl: hl || {}, title: title || '二项队列', sub: sub || '' }; }
      function mkB(v) { var t = { id: 'b' + st.next, v: v, deg: 0, kids: [] }; st.next++; return t; }
      function mergeTrees(t1, t2) {
        if (t1.v > t2.v) { var x = t1; t1 = t2; t2 = x; }
        t1.kids.push(t2); t1.deg = t1.deg + 1;
        return t1;
      }
      function carry(t, tag, note) {
        var d = t.deg;
        while (st.forest[d]) {
          var other = st.forest[d]; st.forest[d] = null;
          push(steps, [6, 7], 'forest[' + d + '] 已有一棵 B' + d + '，合并两棵同阶树（根 ' + t.v + ' 与 ' + other.v + '）', snap({ [t.id]: 'active', [other.id]: 'compare' }, '二项队列', note || '进位合并'), tag);
          t = mergeTrees(t, other);
          st.forest[d] = null; d = d + 1;
        }
        st.forest[d] = t;
        push(steps, [8], '把合并结果放入 forest[' + d + ']（当前为 B' + d + '）', snap({ [t.id]: 'active' }, '二项队列', note || '进位完成'), tag);
        return t;
      }
      function buildForest(vals, tag) {
        vals.forEach(function (xv) {
          var t = mkB(xv);
          push(steps, [1, 2], '创建单结点 B0(' + xv + ')', snap({ [t.id]: 'active' }, '二项队列', '插入 ' + xv), tag);
          carry(t, tag, '插入 ' + xv);
        });
      }

      if (action.key === 'build') {
        st = { forest: [], next: 1 };
        var vals = DSV.nums(v.init, 30);
        if (!vals.length) { return []; }
        push(steps, [1], '开始建堆：逐个插入 ' + vals.join(','), snap({}, '二项队列', '建堆'));
        buildForest(vals, '建堆');
        return { steps: steps, state: { forest: DSV.clone(st.forest), next: st.next } };
      }
      if (action.key === 'insert') {
        var x = Number(action.arg);
        if (!isFinite(x)) { push(steps, [1], '请输入合法的插入值。', snap({}, '二项队列', '插入')); return { steps: steps, state: st }; }
        var t = mkB(x);
        push(steps, [1, 2], '创建单结点 B0(' + x + ')', snap({ [t.id]: 'active' }, '二项队列', '插入 ' + x));
        carry(t, '插入', '插入 ' + x);
        push(steps, [1], '插入 ' + x + ' 完成', snap({}, '二项队列', '插入完成'));
        return { steps: steps, state: { forest: DSV.clone(st.forest), next: st.next } };
      }
      if (action.key === 'deleteMin') {
        var minD = -1, minNode = null;
        for (var d = 0; d < st.forest.length; d++) {
          if (st.forest[d] && (!minNode || st.forest[d].v < minNode.v)) { minNode = st.forest[d]; minD = d; }
        }
        if (!minNode) { push(steps, [10], '堆为空，无法删除最小值。', snap({}, '二项队列', '空堆')); return { steps: steps, state: st }; }
        push(steps, [10], '最小值在 B' + minD + ' 的根：' + minNode.v, snap({ [minNode.id]: 'active' }, '二项队列', '删除最小值'));
        st.forest[minD] = null;
        var children = minNode.kids.slice().sort(function (a, b) { return a.deg - b.deg; });
        push(steps, [11], '把 B' + minD + ' 的孩子（' + (children.length ? children.map(function (c) { return 'B' + c.deg + '(' + c.v + ')'; }).join(', ') : '无') + '）逐一 carry 回 forest',
          snap({}, '二项队列', '拆分孩子'));
        children.forEach(function (c) { c.parent = null; carry(c, '删除最小值', '合并孩子 B' + c.deg); });
        push(steps, [12], '删除最小值 ' + minNode.v + ' 完成', snap({}, '二项队列', '删除完成'));
        return { steps: steps, state: { forest: DSV.clone(st.forest), next: st.next } };
      }
      if (action.key === 'findMin') {
        var m2 = null, md2 = -1;
        for (var d2 = 0; d2 < st.forest.length; d2++) { if (st.forest[d2] && (!m2 || st.forest[d2].v < m2.v)) { m2 = st.forest[d2]; md2 = d2; } }
        if (!m2) { push(steps, [10], '堆为空。', snap({}, '二项队列', '空堆')); return { steps: steps, state: st }; }
        push(steps, [10], '最小值在各树根中最小者：B' + md2 + ' 的根 ' + m2.v, snap({ [m2.id]: 'active' }, '二项队列', '查看最小值'));
        return { steps: steps, state: st };
      }
      push(steps, [0], '请选择操作。', snap({}, '二项队列', '就绪'));
      return { steps: steps, state: st };
    },
    render: function (kr, s) {
      if (!s) { kr.html('__t', S.text(500, 28, '二项队列', 'vt')); kr.end(); return; }
      var roots = (s.forest || []).filter(function (x) { return x; });
      drawForest(kr, roots, s.hl, s.title, s.sub, { extra: function (n) { return 'B' + n.deg; } });
    }
  });

})();
