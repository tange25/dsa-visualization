/* ============================================================
   基础结构 · 栈（链表实现）（stack-ll）
   自原 js/viz-basics.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.basic;
  var push = H.push, zeros = H.zeros, C_EDGE = H.C_EDGE, C_HL = H.C_HL, arrow = H.arrow,
      nodeBox = H.nodeBox, drawPend = H.drawPend, drawList = H.drawList, IN_SEQ = H.IN_SEQ,
      seq = H.seq, autoVal = H.autoVal;

  DSV.register({
    id: 'stack-ll', name: '栈（链表实现）', category: '基础结构',
    desc: '用单链表实现栈：top 指向链表的头结点，入栈就是「头插」，出栈就是「头删」，因此不需要移动任何已有元素。入栈、出栈、取栈顶都是 O(1)，空间 O(n)，且没有容量上限（这里为方便演示限制 8 个节点）。',
    code: [
      'push(x):',                                  // 0
      '  N = new Node(x)',                         // 1
      '  N.next = top                              // 新节点指向原栈顶',  // 2
      '  top = N                                   // top 移到新节点',    // 3
      '  size = size + 1',                         // 4
      '',                                          // 5
      'pop():',                                    // 6
      '  if top == null:',                         // 7
      '    error "栈空：下溢 Underflow"',           // 8
      '  v = top.val',                             // 9
      '  top = top.next                            // 头删',             // 10
      '  size = size - 1',                         // 11
      '  return v',                                // 12
      '',                                          // 13
      'peek():',                                   // 14
      '  if top == null: error "栈空"',            // 15
      '  return top.val'                           // 16
    ],
    inputs: [IN_SEQ],
    actions: [
      { key: 'push', label: '入栈', arg: { label: '值', def: '7' }, primary: true },
      { key: 'pop', label: '出栈' },
      { key: 'peek', label: '查看栈顶' },
      { key: 'build', label: '按初始序列建栈' },
      { key: 'clear', label: '清空栈' }
    ],
    samples: [
      { label: '示例：数字入栈', values: { init: '3,1,4,1,5' } },
      { label: '示例：字母入栈', values: { init: 'a,b,c,d' } },
      { label: '示例：单个元素', values: { init: '42' } }
    ],
    random: function () { return { init: DSV.randArr(DSV.ri(3, 5), 1, 99).join(',') }; },
    run: function (v, action, st) {
      var MAX = 8, a = (action && action.key) || 'push';
      if (!st || !st.nodes) { st = { nodes: [], seq: 0 }; }
      var steps = [];
      function sn(hi, hicls, pend, msg, warn, sub) {
        var c = zeros(st.nodes.length), i;
        for (i = 0; i < c.length; i++) { c[i] = (hi === i) ? (hicls || 'active') : 'done'; }
        return {
          nodes: st.nodes.map(function (nd) { return { id: nd.id, v: nd.v }; }),
          c: c, pend: pend || null, msg: msg || '', warn: !!warn, sub: sub || ''
        };
      }

      if (a === 'clear') {
        push(steps, [10], '清空栈：top 改为 null，' + st.nodes.length + ' 个节点全部释放',
          sn(-1, '', null, '准备清空', false, '节点数 ' + st.nodes.length));
        st.nodes = [];
        push(steps, [10], '清空完成：链表为空，top = null', sn(-1, '', null, '已清空', false, '节点数 0'));
        return { steps: steps, state: st };
      }

      if (a === 'build') {
        var list = seq(v);
        st.nodes = [];
        if (!list.length) {
          push(steps, [0], '初始序列为空，无法建栈，请在「初始序列」中输入元素', sn(-1, '', null, '初始序列为空', true, '节点数 0'));
          return { steps: steps, state: st };
        }
        push(steps, [0], '建栈：清空链表后，按初始序列 [' + list.join(', ') + '] 依次头插', sn(-1, '', null, '开始建栈', false, '节点数 0'));
        for (var t = 0; t < list.length; t++) {
          if (st.nodes.length >= MAX) {
            push(steps, [0], '演示上限：链表最多展示 ' + MAX + ' 个节点，' + list[t] + ' 不再入栈',
              sn(-1, '', null, '已达演示上限 ' + MAX + ' 个节点', true, '节点数 ' + st.nodes.length));
            break;
          }
          var nid = ++st.seq, nnd = { id: nid, v: list[t] };
          st.nodes.unshift(nnd);
          push(steps, [1, 2, 3], '头插第 ' + (t + 1) + ' 个元素 ' + list[t] + '：N' + nid + '.next 指向原栈顶，top 改指向 N' + nid,
            sn(0, 'active', null, '入栈 ' + list[t], false, '节点数 ' + st.nodes.length));
        }
        push(steps, [4], '建栈完成：链上共 ' + st.nodes.length + ' 个节点，栈顶（头结点）是 ' +
          (st.nodes.length ? st.nodes[0].v : '（空）'), sn(0, 'done', null, '建栈完成', false, '节点数 ' + st.nodes.length));
        return { steps: steps, state: st };
      }

      if (a === 'pop') {
        push(steps, [6], '准备出栈：top 指向 ' + (st.nodes.length ? '节点 N' + st.nodes[0].id : 'null') +
          '，链上 ' + st.nodes.length + ' 个节点', sn(0, 'active', null, '准备出栈', false, '节点数 ' + st.nodes.length));
        if (!st.nodes.length) {
          push(steps, [7, 8], 'top == null，链上没有任何节点，发生下溢（Underflow），出栈失败',
            sn(-1, '', null, '下溢 Underflow：空栈不能出栈', true, '节点数 0'));
          return { steps: steps, state: st };
        }
        var head = st.nodes[0], v1 = head.v;
        push(steps, [9], '读取头结点：v = top.val = N' + head.id + '.val = ' + v1,
          sn(0, 'swap', null, '取出 ' + v1, false, '节点数 ' + st.nodes.length));
        var nextId = st.nodes.length > 1 ? ('N' + st.nodes[1].id) : 'null';
        st.nodes.shift();
        push(steps, [10], '头删：top 改指向原头结点的后继 ' + nextId + '，节点 N' + head.id + ' 从链上摘除',
          sn(-1, '', null, '删除头结点', false, '节点数 ' + st.nodes.length));
        push(steps, [11, 12], '出栈完成：弹出 ' + v1 + '，链上剩余 ' + st.nodes.length + ' 个节点',
          sn(st.nodes.length ? 0 : -1, 'done', null, '返回 ' + v1, false, '节点数 ' + st.nodes.length));
        return { steps: steps, state: st };
      }

      if (a === 'peek') {
        push(steps, [14, 15], '查看栈顶：top 指向 ' + (st.nodes.length ? '节点 N' + st.nodes[0].id : 'null'),
          sn(0, 'active', null, '准备查看', false, '节点数 ' + st.nodes.length));
        if (!st.nodes.length) {
          push(steps, [15], 'top == null，栈为空，没有栈顶元素可看', sn(-1, '', null, '空栈：peek 失败', true, '节点数 0'));
          return { steps: steps, state: st };
        }
        push(steps, [16], '栈顶元素是头结点 N' + st.nodes[0].id + ' 的值 ' + st.nodes[0].v + '（只读，不摘除节点）',
          sn(0, 'path', null, '返回 ' + st.nodes[0].v, false, '节点数 ' + st.nodes.length));
        return { steps: steps, state: st };
      }

      /* push */
      var x = (action && action.arg != null) ? String(action.arg).trim() : '';
      if (x === '') { x = autoVal(); }
      push(steps, [0], '准备入栈：元素 x = ' + x + '，当前链上 ' + st.nodes.length + ' 个节点',
        sn(-1, '', null, '准备入栈 ' + x, false, '节点数 ' + st.nodes.length));
      if (st.nodes.length >= MAX) {
        push(steps, [0], '演示上限：链表最多展示 ' + MAX + ' 个节点，请先出栈再入栈',
          sn(-1, '', null, '已达演示上限 ' + MAX + ' 个节点', true, '节点数 ' + st.nodes.length));
        return { steps: steps, state: st };
      }
      var id = ++st.seq;
      push(steps, [1], '创建新节点 N' + id + '（值 = ' + x + '），它的 next 还没有连上',
        sn(-1, '', { id: id, v: x }, '新建节点 N' + id, false, '节点数 ' + st.nodes.length));
      var oldTop = st.nodes.length ? ('N' + st.nodes[0].id + '（值 ' + st.nodes[0].v + '）') : 'null';
      push(steps, [2], '把 N' + id + '.next 指向原栈顶 ' + oldTop + '，新节点插到链表头部',
        sn(0, 'compare', { id: id, v: x }, '连接 next', false, '节点数 ' + st.nodes.length));
      st.nodes.unshift({ id: id, v: x });
      push(steps, [3], 'top 指针改指向 N' + id + '，它成为新的栈顶（头结点）',
        sn(0, 'active', null, 'top → N' + id, false, '节点数 ' + st.nodes.length));
      push(steps, [4], '入栈完成：链上共 ' + st.nodes.length + ' 个节点，栈顶是 ' + x,
        sn(0, 'done', null, '入栈成功', false, '节点数 ' + st.nodes.length));
      return { steps: steps, state: st };
    },
    render: function (kr, s) {
      if (!s) {
        kr.html('__t', S.text(500, 260, '栈（链表实现）：点击「入栈」或「按初始序列建栈」开始演示', 'vt'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 28, '栈（链表实现）：top 指向头结点，入栈 = 头插，出栈 = 头删', 'vt'));
      kr.html('__t2', S.text(500, 52, '当前节点数 size = ' + (s.nodes || []).length +
        '（演示上限 8 个节点）；箭头方向即 next 指针方向', 'vs'));
      var L = drawList(kr, s, { cy: 300 });
      drawPend(kr, s.pend, 150, 168, '新节点（尚未接入链表）');
      if (L.n > 0) {
        kr.g('__tp', 'translate(' + L.cxs[0] + ',0)', 'k',
          arrow(0, 210, 0, 274, 'hl', C_HL) + S.text(0, 196, 'top', 'ptr'));
      } else {
        kr.html('__tp', S.text(500, 300, 'top → null（空栈）', 'ptr'));
      }
      if (s.msg) { kr.html('__m', S.text(500, 420, s.msg, s.warn ? 'vwarn' : 'vs')); }
      if (s.sub) { kr.html('__s', S.text(500, 448, s.sub, 'vs')); }
      kr.end();
    }
  });

})();
