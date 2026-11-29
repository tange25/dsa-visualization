/* ============================================================
   基础结构 · 队列（链表实现）（queue-ll）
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
    id: 'queue-ll', name: '队列（链表实现）', category: '基础结构',
    desc: '用单链表实现队列：head 指向队首（出队端），tail 指向队尾（入队端）。入队是「尾插」，出队是「头删」，两个操作都是 O(1)，空间 O(n)，没有容量上限（这里为方便演示限制 8 个节点）。',
    code: [
      'enqueue(x):',                               // 0
      '  N = new Node(x)',                         // 1
      '  if tail == null: head = tail = N          // 空队时首尾都指向 N',  // 2
      '  else: tail.next = N; tail = N',           // 3
      '  size = size + 1',                         // 4
      '',                                          // 5
      'dequeue():',                                // 6
      '  if head == null: error "队空：无法出队"',  // 7
      '  v = head.val',                            // 8
      '  head = head.next                          // 头删',              // 9
      '  if head == null: tail = null              // 队变空时尾指针复位', // 10
      '  size = size - 1',                         // 11
      '  return v'                                 // 12
    ],
    inputs: [IN_SEQ],
    actions: [
      { key: 'enqueue', label: '入队', arg: { label: '值', def: '6' }, primary: true },
      { key: 'dequeue', label: '出队' },
      { key: 'build', label: '按初始序列建队' },
      { key: 'clear', label: '清空队列' }
    ],
    samples: [
      { label: '示例：数字入队', values: { init: '3,1,4,1,5' } },
      { label: '示例：字母入队', values: { init: 'a,b,c,d' } },
      { label: '示例：两个元素', values: { init: '10,20' } }
    ],
    random: function () { return { init: DSV.randArr(DSV.ri(3, 5), 1, 99).join(',') }; },
    run: function (v, action, st) {
      var MAX = 8, a = (action && action.key) || 'enqueue';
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
        push(steps, [9, 10], '清空队列：head 与 tail 都改为 null，' + st.nodes.length + ' 个节点全部释放',
          sn(-1, '', null, '准备清空', false, '节点数 ' + st.nodes.length));
        st.nodes = [];
        push(steps, [9, 10], '清空完成：链表为空，head = tail = null', sn(-1, '', null, '已清空', false, '节点数 0'));
        return { steps: steps, state: st };
      }

      if (a === 'build') {
        var list = seq(v);
        st.nodes = [];
        if (!list.length) {
          push(steps, [0], '初始序列为空，无法建队，请在「初始序列」中输入元素', sn(-1, '', null, '初始序列为空', true, '节点数 0'));
          return { steps: steps, state: st };
        }
        push(steps, [0], '建队：清空链表后，按初始序列 [' + list.join(', ') + '] 依次尾插', sn(-1, '', null, '开始建队', false, '节点数 0'));
        for (var t = 0; t < list.length; t++) {
          if (st.nodes.length >= MAX) {
            push(steps, [0], '演示上限：链表最多展示 ' + MAX + ' 个节点，' + list[t] + ' 不再入队',
              sn(-1, '', null, '已达演示上限 ' + MAX + ' 个节点', true, '节点数 ' + st.nodes.length));
            break;
          }
          var nid = ++st.seq;
          st.nodes.push({ id: nid, v: list[t] });
          push(steps, [1, 3], '尾插第 ' + (t + 1) + ' 个元素 ' + list[t] + '：原尾结点 next 指向 N' + nid + '，tail 改指向 N' + nid,
            sn(st.nodes.length - 1, 'active', null, '入队 ' + list[t], false, '节点数 ' + st.nodes.length));
        }
        push(steps, [4], '建队完成：链上共 ' + st.nodes.length + ' 个节点，队首是 ' +
          (st.nodes.length ? st.nodes[0].v : '（空）') + '，队尾是 ' +
          (st.nodes.length ? st.nodes[st.nodes.length - 1].v : '（空）'), sn(0, 'done', null, '建队完成', false, '节点数 ' + st.nodes.length));
        return { steps: steps, state: st };
      }

      if (a === 'dequeue') {
        push(steps, [6], '准备出队：head 指向 ' + (st.nodes.length ? '节点 N' + st.nodes[0].id : 'null') +
          '，链上 ' + st.nodes.length + ' 个节点', sn(0, 'active', null, '准备出队', false, '节点数 ' + st.nodes.length));
        if (!st.nodes.length) {
          push(steps, [7], 'head == null（队列为空），没有队首元素，出队失败',
            sn(-1, '', null, '队空：无法出队', true, '节点数 0'));
          return { steps: steps, state: st };
        }
        var head = st.nodes[0], v1 = head.v;
        push(steps, [8], '读取队首：v = head.val = N' + head.id + '.val = ' + v1,
          sn(0, 'swap', null, '取出 ' + v1, false, '节点数 ' + st.nodes.length));
        var nextId = st.nodes.length > 1 ? ('N' + st.nodes[1].id) : 'null';
        st.nodes.shift();
        push(steps, [9], '头删：head 改指向原队首的后继 ' + nextId + '，节点 N' + head.id + ' 出队',
          sn(st.nodes.length ? 0 : -1, 'active', null, '删除头结点', false, '节点数 ' + st.nodes.length));
        if (!st.nodes.length) {
          push(steps, [10], '删除后链表变空，tail 也必须复位为 null（否则 tail 会指向已删除的节点）',
            sn(-1, '', null, 'tail → null', false, '节点数 0'));
        }
        push(steps, [11, 12], '出队完成：队首元素 ' + v1 + ' 出队，剩余 ' + st.nodes.length + ' 个节点（先进先出 FIFO）',
          sn(st.nodes.length ? 0 : -1, 'done', null, '返回 ' + v1, false, '节点数 ' + st.nodes.length));
        return { steps: steps, state: st };
      }

      /* enqueue */
      var x = (action && action.arg != null) ? String(action.arg).trim() : '';
      if (x === '') { x = autoVal(); }
      push(steps, [0], '准备入队：元素 x = ' + x + '，当前链上 ' + st.nodes.length + ' 个节点',
        sn(-1, '', null, '准备入队 ' + x, false, '节点数 ' + st.nodes.length));
      if (st.nodes.length >= MAX) {
        push(steps, [0], '演示上限：链表最多展示 ' + MAX + ' 个节点，请先出队再入队',
          sn(-1, '', null, '已达演示上限 ' + MAX + ' 个节点', true, '节点数 ' + st.nodes.length));
        return { steps: steps, state: st };
      }
      var id = ++st.seq;
      push(steps, [1], '创建新节点 N' + id + '（值 = ' + x + '），准备挂到链表尾部',
        sn(-1, '', { id: id, v: x }, '新建节点 N' + id, false, '节点数 ' + st.nodes.length));
      if (!st.nodes.length) {
        push(steps, [2], '当前队列为空：head 与 tail 同时指向新节点 N' + id,
          sn(-1, '', { id: id, v: x }, '空队：head = tail = N' + id, false, '节点数 ' + st.nodes.length));
        st.nodes.push({ id: id, v: x });
        push(steps, [3], 'N' + id + ' 成为唯一的节点，既是队首也是队尾，它的 next 为 null',
          sn(0, 'active', null, '入队成功', false, '节点数 ' + st.nodes.length));
      } else {
        var lastId = 'N' + st.nodes[st.nodes.length - 1].id;
        push(steps, [3], '把原尾结点 ' + lastId + ' 的 next 指向新节点 N' + id + '（尾插）',
          sn(st.nodes.length - 1, 'compare', { id: id, v: x }, '连接 next', false, '节点数 ' + st.nodes.length));
        st.nodes.push({ id: id, v: x });
        push(steps, [3], 'tail 指针改指向新节点 N' + id + '，它成为新的队尾',
          sn(st.nodes.length - 1, 'active', null, 'tail → N' + id, false, '节点数 ' + st.nodes.length));
      }
      push(steps, [4], '入队完成：链上共 ' + st.nodes.length + ' 个节点，队首 ' + st.nodes[0].v +
        '，队尾 ' + x, sn(st.nodes.length - 1, 'done', null, '入队成功', false, '节点数 ' + st.nodes.length));
      return { steps: steps, state: st };
    },
    render: function (kr, s) {
      if (!s) {
        kr.html('__t', S.text(500, 260, '队列（链表实现）：点击「入队」或「按初始序列建队」开始演示', 'vt'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 28, '队列（链表实现）：head 指向队首（出队端），tail 指向队尾（入队端）', 'vt'));
      kr.html('__t2', S.text(500, 52, '当前节点数 size = ' + (s.nodes || []).length +
        '（演示上限 8 个节点）；入队尾插、出队头删，先进先出 FIFO', 'vs'));
      var L = drawList(kr, s, { cy: 300 });
      drawPend(kr, s.pend, 840, 168, '新节点（尚未接入链表）');
      if (L.n > 0) {
        kr.g('__ph', 'translate(' + L.cxs[0] + ',0)', 'k',
          arrow(0, 210, 0, 274, 'hl', C_HL) + S.text(0, 196, 'head', 'ptr'));
        kr.g('__ptl', 'translate(' + L.cxs[L.n - 1] + ',0)', 'k',
          arrow(0, 390, 0, 328, 'hl', C_HL) + S.text(0, 406, 'tail', 'ptr'));
      } else {
        kr.html('__ph', S.text(500, 300, 'head → null　tail → null（空队列）', 'ptr'));
      }
      if (s.msg) { kr.html('__m', S.text(500, 440, s.msg, s.warn ? 'vwarn' : 'vs')); }
      if (s.sub) { kr.html('__s', S.text(500, 466, s.sub, 'vs')); }
      kr.end();
    }
  });

})();
