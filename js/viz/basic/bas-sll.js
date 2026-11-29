/* ============================================================
   基础结构 · 单链表（bas-sll）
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
    id: 'bas-sll', name: '单链表', category: '基础结构',
    desc: '用一组不连续的节点存储元素，每个节点除数据外还有一个 next 指针指向后继，末尾节点 next 为 null。按值查找 O(n)、尾插 O(1)（有尾指针时）、删除 O(n)，空间 O(n)，但不需要连续内存。',
    code: [
      'build(list):',                              // 0
      '  head = null; tail = null',                 // 1
      '  for x in list: append(x)',                // 2
      '',                                          // 3
      'append(x):',                                // 4
      '  N = new Node(x)',                         // 5
      '  if tail: tail.next = N',                  // 6
      '  tail = N; if !head: head = N',            // 7
      '',                                          // 8
      'traverse():',                               // 9
      '  p = head; while p: visit(p); p = p.next',  // 10
      '',                                          // 11
      'delete(v):',                                // 12
      '  从 head 找第一个值为 v 的节点并摘除'        // 13
    ],
    inputs: [IN_SEQ],
    actions: [
      { key: 'build', label: '按初始序列建表', primary: true },
      { key: 'traverse', label: '遍历' },
      { key: 'append', label: '尾插', arg: { label: '值', def: '9' } },
      { key: 'delete', label: '按值删除', arg: { label: '值', def: '3' } },
      { key: 'clear', label: '清空链表' }
    ],
    samples: [
      { label: '示例：数字序列', values: { init: '3,1,4,1,5' } },
      { label: '示例：字母序列', values: { init: 'a,b,c,d' } }
    ],
    random: function () { return { init: DSV.randArr(DSV.ri(3, 5), 1, 99).join(',') }; },
    run: function (v, action, st) {
      var MAX = 8, a = (action && action.key) || 'build';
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
        push(steps, [0], '清空链表：head 与 tail 都置 null，' + st.nodes.length + ' 个节点全部释放',
          sn(-1, '', null, '准备清空', false, '节点数 ' + st.nodes.length));
        st.nodes = [];
        push(steps, [0], '清空完成：链表为空', sn(-1, '', null, '已清空', false, '节点数 0'));
        return { steps: steps, state: st };
      }

      if (a === 'build') {
        var list = seq(v);
        st.nodes = [];
        if (!list.length) {
          push(steps, [0], '初始序列为空，无法建表，请在「初始序列」中输入元素', sn(-1, '', null, '初始序列为空', true, '节点数 0'));
          return { steps: steps, state: st };
        }
        push(steps, [0, 1], '建表：head = tail = null，然后按初始序列 [' + list.join(', ') + '] 依次尾插',
          sn(-1, '', null, '开始建表', false, '节点数 0'));
        for (var t = 0; t < list.length; t++) {
          if (st.nodes.length >= MAX) {
            push(steps, [4], '演示上限：最多展示 ' + MAX + ' 个节点，' + list[t] + ' 不再插入',
              sn(-1, '', null, '已达演示上限 ' + MAX + ' 个节点', true, '节点数 ' + st.nodes.length));
            break;
          }
          var nid = ++st.seq;
          st.nodes.push({ id: nid, v: list[t] });
          push(steps, [5, 6, 7], '尾插第 ' + (t + 1) + ' 个元素 ' + list[t] + '：创建 N' + nid +
            '，原尾结点 next 指向它，tail 移到 N' + nid,
            sn(st.nodes.length - 1, 'active', null, '尾插 ' + list[t], false, '节点数 ' + st.nodes.length));
        }
        push(steps, [7], '建表完成：共 ' + st.nodes.length + ' 个节点，head → N' +
          (st.nodes.length ? st.nodes[0].id : 'null'), sn(0, 'done', null, '建表完成', false, '节点数 ' + st.nodes.length));
        return { steps: steps, state: st };
      }

      if (a === 'traverse') {
        push(steps, [9], '开始遍历：p = head，逐个访问节点直到 p == null',
          sn(0, 'active', null, '准备遍历', false, '节点数 ' + st.nodes.length));
        if (!st.nodes.length) {
          push(steps, [10], 'head == null，链表为空，遍历直接结束', sn(-1, '', null, '空链表', false, '节点数 0'));
          return { steps: steps, state: st };
        }
        for (var i = 0; i < st.nodes.length; i++) {
          push(steps, [10], '访问第 ' + (i + 1) + ' 个节点：N' + st.nodes[i].id + '.val = ' + st.nodes[i].v +
            (i < st.nodes.length - 1 ? '，p = p.next 继续' : '，p == null，遍历结束'),
            sn(i, 'active', null, '访问 N' + st.nodes[i].id, false, '节点数 ' + st.nodes.length));
        }
        push(steps, [10], '遍历完成：共访问 ' + st.nodes.length + ' 个节点',
          sn(-1, '', null, '遍历完成', false, '节点数 ' + st.nodes.length));
        return { steps: steps, state: st };
      }

      if (a === 'append') {
        var x = (action && action.arg != null) ? String(action.arg).trim() : '';
        if (x === '') { x = autoVal(); }
        if (st.nodes.length >= MAX) {
          push(steps, [4], '演示上限：最多 ' + MAX + ' 个节点，请先删除再插入',
            sn(-1, '', null, '已达演示上限', true, '节点数 ' + st.nodes.length));
          return { steps: steps, state: st };
        }
        var id = ++st.seq;
        push(steps, [5], '创建新节点 N' + id + '（值 = ' + x + '）',
          sn(-1, '', { id: id, v: x }, '新建 N' + id, false, '节点数 ' + st.nodes.length));
        if (!st.nodes.length) {
          push(steps, [7], '链表为空：head 与 tail 同时指向 N' + id,
            sn(-1, '', { id: id, v: x }, '空表：head = tail = N' + id, false, '节点数 0'));
          st.nodes.push({ id: id, v: x });
          push(steps, [7], 'N' + id + ' 成为唯一节点，next = null',
            sn(0, 'active', null, '尾插成功', false, '节点数 1'));
        } else {
          var lastId = 'N' + st.nodes[st.nodes.length - 1].id;
          push(steps, [6], '把原尾结点 ' + lastId + ' 的 next 指向新节点 N' + id,
            sn(st.nodes.length - 1, 'compare', { id: id, v: x }, '连接 next', false, '节点数 ' + st.nodes.length));
          st.nodes.push({ id: id, v: x });
          push(steps, [7], 'tail 指针改指向 N' + id + '，它成为新的尾结点',
            sn(st.nodes.length - 1, 'active', null, 'tail → N' + id, false, '节点数 ' + st.nodes.length));
        }
        push(steps, [7], '尾插完成：链表共 ' + st.nodes.length + ' 个节点',
          sn(st.nodes.length - 1, 'done', null, '尾插成功', false, '节点数 ' + st.nodes.length));
        return { steps: steps, state: st };
      }

      /* delete */
      var dv = (action && action.arg != null) ? String(action.arg).trim() : '';
      if (dv === '') { dv = autoVal(); }
      push(steps, [12], '按值删除：从 head 开始找第一个值为 ' + dv + ' 的节点',
        sn(0, 'active', null, '准备删除 ' + dv, false, '节点数 ' + st.nodes.length));
      if (!st.nodes.length) {
        push(steps, [13], '链表为空，没有节点可删', sn(-1, '', null, '空链表', true, '节点数 0'));
        return { steps: steps, state: st };
      }
      var found = -1;
      for (var j = 0; j < st.nodes.length; j++) {
        if (String(st.nodes[j].v) === dv) { found = j; break; }
      }
      if (found < 0) {
        push(steps, [13], '遍历完整条链表都没找到值为 ' + dv + ' 的节点，删除失败',
          sn(-1, '', null, '未找到 ' + dv, true, '节点数 ' + st.nodes.length));
        return { steps: steps, state: st };
      }
      var delNode = st.nodes[found];
      push(steps, [13], '找到目标：N' + delNode.id + '（值 ' + dv + '）在位置 ' + (found + 1) +
        '，摘除它并把前后节点的指针连上',
        sn(found, 'swap', null, '摘除 N' + delNode.id, false, '节点数 ' + st.nodes.length));
      st.nodes.splice(found, 1);
      push(steps, [13], '删除完成：N' + delNode.id + ' 已从链上移除，剩余 ' + st.nodes.length + ' 个节点',
        sn(Math.max(0, found - 1), 'done', null, '已删除 ' + dv, false, '节点数 ' + st.nodes.length));
      return { steps: steps, state: st };
    },
    render: function (kr, s) {
      if (!s) {
        kr.html('__t', S.text(500, 260, '单链表：点击「按初始序列建表」开始演示', 'vt'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 28, '单链表：head 指向第一个节点，每个节点 next 指向下一个，末尾 next = null', 'vt'));
      kr.html('__t2', S.text(500, 52, '当前节点数 size = ' + (s.nodes || []).length + '（演示上限 8 个）', 'vs'));
      var L = drawList(kr, s, { cy: 300 });
      drawPend(kr, s.pend, 150, 168, '新节点（尚未接入）');
      if (L.n > 0) {
        kr.g('__ph', 'translate(' + L.cxs[0] + ',0)', 'k',
          arrow(0, 210, 0, 274, 'hl', C_HL) + S.text(0, 196, 'head', 'ptr'));
      } else {
        kr.html('__ph', S.text(500, 300, 'head → null（空链表）', 'ptr'));
      }
      if (s.msg) { kr.html('__m', S.text(500, 420, s.msg, s.warn ? 'vwarn' : 'vs')); }
      if (s.sub) { kr.html('__s', S.text(500, 448, s.sub, 'vs')); }
      kr.end();
    }
  });

})();
