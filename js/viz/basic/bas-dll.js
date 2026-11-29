/* ============================================================
   基础结构 · 双向链表（bas-dll）
   自原 js/viz-basics.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.basic;
  var push = H.push, zeros = H.zeros, C_EDGE = H.C_EDGE, C_HL = H.C_HL, arrow = H.arrow,
      nodeBox = H.nodeBox, IN_SEQ = H.IN_SEQ, seq = H.seq, autoVal = H.autoVal;

  /* ---------------- 本主题私有助手 ---------------- */
  function drawDLL(kr, nodes, c, cy) {
    var n = nodes.length, bw = 86, gap = 50, pitch = bw + gap;
    var total = n > 0 ? (n * bw + (n - 1) * gap) : 0;
    var x0 = (1000 - total) / 2, i;
    var cxs = [];
    for (i = 0; i < n; i++) { cxs.push(x0 + i * pitch + bw / 2); }
    for (i = 0; i < n - 1; i++) {
      var sx = cxs[i] + bw / 2 + 2, ex = cxs[i + 1] - bw / 2 - 10;
      kr.html('f' + i, arrow(sx, cy - 8, ex, cy - 8, '', C_EDGE) + S.text((sx + ex) / 2, cy - 22, 'next', 'tag'));
      kr.html('b' + i, arrow(ex, cy + 12, sx, cy + 12, '', C_EDGE) + S.text((sx + ex) / 2, cy + 28, 'prev', 'tag'));
    }
    if (n > 0) {
      kr.html('enull', arrow(cxs[0] - bw / 2 - 2, cy, cxs[0] - bw / 2 - 22, cy, '', C_EDGE) +
        S.text(cxs[0] - bw / 2 - 30, cy + 4, 'null', 'tag'));
      kr.html('dnull', arrow(cxs[n - 1] + bw / 2 + 2, cy, cxs[n - 1] + bw / 2 + 22, cy, '', C_EDGE) +
        S.text(cxs[n - 1] + bw / 2 + 30, cy + 4, 'null', 'tag'));
    }
    for (i = 0; i < n; i++) {
      kr.g('n' + nodes[i].id, 'translate(' + cxs[i] + ',' + cy + ')', 'k',
        nodeBox(nodes[i].v, c[i] || '', nodes[i].id, bw));
    }
    return { cxs: cxs, bw: bw, n: n, cy: cy };
  }

  DSV.register({
    id: 'bas-dll', name: '双向链表', category: '基础结构',
    desc: '每个节点除数据外有 prev（前驱）和 next（后继）两个指针，首尾节点的外侧指针指向 null。可以从两端遍历；插入、删除在已知位置时 O(1)，按值查找 O(n)。空间比单链表多一个指针。',
    code: [
      'build(list):',                              // 0
      '  head = tail = null',                      // 1
      '  for x in list: append(x)',                // 2
      '',                                         // 3
      'append(x):',                               // 4
      '  N = new Node(x)',                         // 5
      '  N.prev = tail',                           // 6
      '  if tail: tail.next = N',                 // 7
      '  tail = N; if !head: head = N',           // 8
      '',                                         // 9
      'delete(v):',                               // 10
      '  找到值为 v 的节点 p',                     // 11
      '  p.prev.next = p.next',                    // 12
      '  p.next.prev = p.prev'                     // 13
    ],
    inputs: [IN_SEQ],
    actions: [
      { key: 'build', label: '按初始序列建表', primary: true },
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
      function sn(hi, hicls, msg, warn, sub) {
        var c = zeros(st.nodes.length), i;
        for (i = 0; i < c.length; i++) { c[i] = (hi === i) ? (hicls || 'active') : 'done'; }
        return {
          nodes: st.nodes.map(function (nd) { return { id: nd.id, v: nd.v }; }),
          c: c, msg: msg || '', warn: !!warn, sub: sub || ''
        };
      }

      if (a === 'clear') {
        push(steps, [0], '清空双向链表：head 与 tail 置 null，' + st.nodes.length + ' 个节点全部释放',
          sn(-1, '', '准备清空', false, '节点数 ' + st.nodes.length));
        st.nodes = [];
        push(steps, [0], '清空完成：链表为空', sn(-1, '', '已清空', false, '节点数 0'));
        return { steps: steps, state: st };
      }

      if (a === 'build') {
        var list = seq(v);
        st.nodes = [];
        if (!list.length) {
          push(steps, [0], '初始序列为空，无法建表', sn(-1, '', '初始序列为空', true, '节点数 0'));
          return { steps: steps, state: st };
        }
        push(steps, [0, 1], '建表：head = tail = null，按 [' + list.join(', ') + '] 依次尾插',
          sn(-1, '', '开始建表', false, '节点数 0'));
        for (var t = 0; t < list.length; t++) {
          if (st.nodes.length >= MAX) {
            push(steps, [4], '演示上限：最多 ' + MAX + ' 个节点', sn(-1, '', '已达上限', true, '节点数 ' + st.nodes.length));
            break;
          }
          var nid = ++st.seq;
          st.nodes.push({ id: nid, v: list[t] });
          push(steps, [5, 6, 7, 8], '尾插 ' + list[t] + '：N' + nid + '.prev 指向原尾结点，原尾结点.next 指向 N' + nid +
            '，tail 移到 N' + nid, sn(st.nodes.length - 1, 'active', '尾插 ' + list[t], false, '节点数 ' + st.nodes.length));
        }
        push(steps, [8], '建表完成：共 ' + st.nodes.length + ' 个节点', sn(0, 'done', '建表完成', false, '节点数 ' + st.nodes.length));
        return { steps: steps, state: st };
      }

      if (a === 'append') {
        var x = (action && action.arg != null) ? String(action.arg).trim() : '';
        if (x === '') { x = autoVal(); }
        if (st.nodes.length >= MAX) {
          push(steps, [4], '演示上限：最多 ' + MAX + ' 个节点', sn(-1, '', '已达上限', true, '节点数 ' + st.nodes.length));
          return { steps: steps, state: st };
        }
        var id = ++st.seq;
        push(steps, [5], '创建新节点 N' + id + '（值 = ' + x + '）',
          sn(-1, '', '新建 N' + id, false, '节点数 ' + st.nodes.length));
        if (!st.nodes.length) {
          push(steps, [8], '链表为空：head = tail = N' + id, sn(-1, '', '空表', false, '节点数 0'));
          st.nodes.push({ id: id, v: x });
        } else {
          push(steps, [6, 7], 'N' + id + '.prev 指向原尾结点，原尾结点.next 指向 N' + id,
            sn(st.nodes.length - 1, 'compare', '连接双向指针', false, '节点数 ' + st.nodes.length));
          st.nodes.push({ id: id, v: x });
        }
        push(steps, [8], 'tail 移到 N' + id + '，尾插完成',
          sn(st.nodes.length - 1, 'done', '尾插成功', false, '节点数 ' + st.nodes.length));
        return { steps: steps, state: st };
      }

      /* delete */
      var dv = (action && action.arg != null) ? String(action.arg).trim() : '';
      if (dv === '') { dv = autoVal(); }
      push(steps, [10], '按值删除：找第一个值为 ' + dv + ' 的节点',
        sn(0, 'active', '准备删除 ' + dv, false, '节点数 ' + st.nodes.length));
      if (!st.nodes.length) {
        push(steps, [11], '链表为空', sn(-1, '', '空链表', true, '节点数 0'));
        return { steps: steps, state: st };
      }
      var found = -1;
      for (var j = 0; j < st.nodes.length; j++) {
        if (String(st.nodes[j].v) === dv) { found = j; break; }
      }
      if (found < 0) {
        push(steps, [11], '未找到值为 ' + dv + ' 的节点', sn(-1, '', '未找到', true, '节点数 ' + st.nodes.length));
        return { steps: steps, state: st };
      }
      var delNode = st.nodes[found];
      push(steps, [11, 12, 13], '找到 N' + delNode.id + '（值 ' + dv + '）在位置 ' + (found + 1) +
        '：把它的前驱.next 接到后继、后继.prev 接到前驱，绕过 N' + delNode.id,
        sn(found, 'swap', '摘除 N' + delNode.id, false, '节点数 ' + st.nodes.length));
      st.nodes.splice(found, 1);
      push(steps, [13], '删除完成：剩余 ' + st.nodes.length + ' 个节点',
        sn(Math.max(0, found - 1), 'done', '已删除 ' + dv, false, '节点数 ' + st.nodes.length));
      return { steps: steps, state: st };
    },
    render: function (kr, s) {
      if (!s) {
        kr.html('__t', S.text(500, 260, '双向链表：点击「按初始序列建表」开始演示', 'vt'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 28, '双向链表：每个节点有 prev（下箭头）和 next（上箭头）两个指针', 'vt'));
      kr.html('__t2', S.text(500, 52, '当前节点数 size = ' + (s.nodes || []).length + '（演示上限 8 个）', 'vs'));
      var L = drawDLL(kr, s.nodes || [], s.c || [], 300);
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
