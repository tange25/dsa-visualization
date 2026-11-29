/* ============================================================
   基础结构 · 栈（数组实现）（stack-array）
   自原 js/viz-basics.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.basic;
  var push = H.push, zeros = H.zeros, C_EDGE = H.C_EDGE, C_HL = H.C_HL, arrow = H.arrow,
      IN_SEQ = H.IN_SEQ, IN_CAP = H.IN_CAP, seq = H.seq, capOf = H.capOf, autoVal = H.autoVal;

  DSV.register({
    id: 'stack-array', name: '栈（数组实现）', category: '基础结构',
    desc: '用一段连续数组 data[0…capacity-1] 存放元素，top 记录栈顶下标（空栈为 -1）。入栈 top++ 后写值，出栈取值后 top--。入栈、出栈、取栈顶均为 O(1)，空间 O(capacity)；数组满时入栈会上溢（Overflow），空栈出栈会下溢（Underflow）。',
    code: [
      'push(x):',                                  // 0
      '  if top == capacity - 1:',                 // 1
      '    error "栈满：上溢 Overflow"',            // 2
      '  top = top + 1',                           // 3
      '  data[top] = x',                           // 4
      '',                                          // 5
      'pop():',                                    // 6
      '  if top == -1:',                           // 7
      '    error "栈空：下溢 Underflow"',           // 8
      '  v = data[top]',                           // 9
      '  data[top] = null',                        // 10
      '  top = top - 1',                           // 11
      '  return v',                                // 12
      '',                                          // 13
      'peek():',                                   // 14
      '  if top == -1: error "栈空"',              // 15
      '  return data[top]'                         // 16
    ],
    inputs: [IN_SEQ, IN_CAP],
    actions: [
      { key: 'push', label: '入栈', arg: { label: '值', def: '9' }, primary: true },
      { key: 'pop', label: '出栈' },
      { key: 'peek', label: '查看栈顶' },
      { key: 'build', label: '按初始序列建栈' },
      { key: 'clear', label: '清空栈' }
    ],
    samples: [
      { label: '示例：数字入栈', values: { init: '3,1,4,1,5', cap: '6' } },
      { label: '示例：刚好装满（演示上溢）', values: { init: '1,2,3,4,5,6', cap: '6' } },
      { label: '示例：字母入栈', values: { init: 'a,b,c,d', cap: '8' } }
    ],
    random: function () { return { init: DSV.randArr(DSV.ri(4, 6), 1, 99).join(','), cap: String(DSV.ri(6, 8)) }; },
    run: function (v, action, st) {
      var cap = capOf(v, 3, 8);
      var a = (action && action.key) || 'push';
      if (!st || st.cap !== cap) {
        st = { cap: cap, data: [], top: -1 };
        for (var i = 0; i < cap; i++) { st.data.push(null); }
      }
      var steps = [];
      function sn(hi, hicls, msg, warn, sub) {
        var c = zeros(cap), i2;
        for (i2 = 0; i2 < cap; i2++) {
          c[i2] = (i2 <= st.top) ? 'done' : '';
          if (hi != null && hi >= 0 && hi === i2) { c[i2] = hicls || 'active'; }
        }
        return { cap: cap, data: st.data.slice(), top: st.top, c: c, msg: msg || '', warn: !!warn, sub: sub || '' };
      }

      if (a === 'clear') {
        push(steps, [10, 11], '清空栈：把 top 置回 -1，' + (st.top + 1) + ' 个元素全部作废', sn(-1, '', '准备清空'));
        st.top = -1;
        for (var z = 0; z < cap; z++) { st.data[z] = null; }
        push(steps, [10, 11], '清空完成：栈为空，top = -1', sn(-1, '', '已清空', false, '元素个数 0'));
        return { steps: steps, state: st };
      }

      if (a === 'build') {
        var list = seq(v);
        st.top = -1;
        for (var b = 0; b < cap; b++) { st.data[b] = null; }
        if (!list.length) {
          push(steps, [0], '初始序列为空，无法建栈，请在「初始序列」中输入元素', sn(-1, '', '初始序列为空', true, '元素个数 0'));
          return { steps: steps, state: st };
        }
        push(steps, [0], '建栈：清空数组后，按初始序列 [' + list.join(', ') + '] 依次入栈', sn(-1, '', '开始建栈', false, '元素个数 0'));
        for (var t = 0; t < list.length; t++) {
          if (st.top >= cap - 1) {
            push(steps, [1, 2], '数组已满（top = ' + (cap - 1) + '），元素 ' + list[t] + ' 上溢，停止建栈',
              sn(-1, '', '上溢 Overflow：数组容量 ' + cap + ' 不够', true, '已放入 ' + (st.top + 1) + ' 个'));
            break;
          }
          st.top++; st.data[st.top] = list[t];
          push(steps, [3, 4], '入栈第 ' + (t + 1) + ' 个元素 ' + list[t] + '：top → ' + st.top + '，data[' + st.top + '] = ' + list[t],
            sn(st.top, 'active', '放入 ' + list[t], false, '元素个数 ' + (st.top + 1)));
        }
        push(steps, [4], '建栈完成：栈内共 ' + (st.top + 1) + ' 个元素，栈顶是 ' +
          (st.top >= 0 ? st.data[st.top] : '（空）'), sn(st.top, 'done', '建栈完成', false, '元素个数 ' + (st.top + 1)));
        return { steps: steps, state: st };
      }

      if (a === 'pop') {
        push(steps, [6], '准备出栈：当前 top = ' + st.top + '，栈内 ' + (st.top + 1) + ' 个元素',
          sn(st.top, 'active', '准备出栈', false, '元素个数 ' + (st.top + 1)));
        if (st.top < 0) {
          push(steps, [7, 8], 'top == -1，栈内没有元素，发生下溢（Underflow），出栈失败',
            sn(-1, '', '下溢 Underflow：空栈不能出栈', true, '元素个数 0'));
          return { steps: steps, state: st };
        }
        var v1 = st.data[st.top];
        push(steps, [9], '取出栈顶元素：v = data[' + st.top + '] = ' + v1,
          sn(st.top, 'swap', '取出 ' + v1, false, '元素个数 ' + (st.top + 1)));
        var old = st.top;
        st.data[st.top] = null; st.top--;
        push(steps, [10, 11], '把 data[' + old + '] 置空（逻辑删除），top 减 1 → ' + st.top,
          sn(old, 'swap', '删除原栈顶格', false, '元素个数 ' + (st.top + 1)));
        push(steps, [12], '出栈完成：弹出元素 ' + v1 + '，栈内剩余 ' + (st.top + 1) + ' 个元素',
          sn(st.top, 'done', '返回 ' + v1, false, '元素个数 ' + (st.top + 1)));
        return { steps: steps, state: st };
      }

      if (a === 'peek') {
        push(steps, [14, 15], '查看栈顶：top = ' + st.top, sn(st.top, 'active', '准备查看', false, '元素个数 ' + (st.top + 1)));
        if (st.top < 0) {
          push(steps, [15], 'top == -1，栈为空，没有栈顶元素可看', sn(-1, '', '空栈：peek 失败', true, '元素个数 0'));
          return { steps: steps, state: st };
        }
        push(steps, [16], '栈顶元素是 data[' + st.top + '] = ' + st.data[st.top] + '（只读取，不修改 top）',
          sn(st.top, 'path', '返回 ' + st.data[st.top], false, '元素个数 ' + (st.top + 1)));
        return { steps: steps, state: st };
      }

      /* push */
      var x = (action && action.arg != null) ? String(action.arg).trim() : '';
      if (x === '') { x = autoVal(); }
      push(steps, [0], '准备入栈：元素 x = ' + x + '，当前 top = ' + st.top + '（元素个数 ' + (st.top + 1) + '）',
        sn(st.top, 'done', '准备入栈 ' + x, false, '元素个数 ' + (st.top + 1)));
      if (st.top >= cap - 1) {
        push(steps, [1, 2], 'top = ' + st.top + ' 已等于 capacity - 1 = ' + (cap - 1) + '，数组放满了，发生上溢（Overflow），入栈失败',
          sn(st.top, 'swap', '上溢 Overflow：栈满，无法入栈 ' + x, true, '元素个数 ' + (st.top + 1) + ' / 容量 ' + cap));
        return { steps: steps, state: st };
      }
      push(steps, [1], '检查容量：top = ' + st.top + ' < capacity - 1 = ' + (cap - 1) + '，还有空位，可以入栈',
        sn(st.top, 'done', '容量检查通过', false, '元素个数 ' + (st.top + 1)));
      st.top++;
      push(steps, [3], 'top 指针自增：top = ' + st.top + '（新的栈顶下标）',
        sn(st.top, 'active', 'top → ' + st.top, false, '元素个数 ' + (st.top + 1)));
      st.data[st.top] = x;
      push(steps, [4], '写入：data[' + st.top + '] = ' + x,
        sn(st.top, 'swap', '写入 data[' + st.top + ']', false, '元素个数 ' + (st.top + 1)));
      push(steps, [4], '入栈完成：' + x + ' 成为新的栈顶，栈内共 ' + (st.top + 1) + ' 个元素（后进先出 LIFO）',
        sn(st.top, 'done', '入栈成功', false, '元素个数 ' + (st.top + 1)));
      return { steps: steps, state: st };
    },
    render: function (kr, s) {
      if (!s) {
        kr.html('__t', S.text(500, 260, '栈（数组实现）：点击「入栈」或「按初始序列建栈」开始演示', 'vt'));
        kr.end(); return;
      }
      var cap = s.cap, cw = Math.min(66, Math.floor(880 / cap)), h = 52;
      var x0 = (1000 - cap * cw) / 2, cy = 290, i;
      kr.html('__t', S.text(500, 28, '栈（数组实现）：容量 capacity = ' + cap + '，元素个数 size = ' + (s.top + 1), 'vt'));
      kr.html('__t2', S.text(500, 52, 'data[0] 是栈底，top 所指是栈顶；入栈向右生长，出栈向左回退（后进先出 LIFO）', 'vs'));
      kr.html('__f', '<rect class="frame dash" x="' + (x0 - 10) + '" y="' + (cy - h / 2 - 12) + '" width="' + (cap * cw + 20) + '" height="' + (h + 24) + '" rx="6"/>' +
        S.textL(x0 - 6, cy - h / 2 - 24, '数组 data[0…' + (cap - 1) + ']', 'vs') +
        S.text(x0 - 34, cy, '栈底', 'tag'));
      for (i = 0; i < cap; i++) {
        var cx = x0 + i * cw + cw / 2, val = s.data[i];
        kr.g('c' + i, 'translate(' + cx + ',' + cy + ')', 'k',
          '<rect class="cell ' + (s.c[i] || '') + '" x="' + (-cw / 2 + 3) + '" y="' + (-h / 2) + '" width="' + (cw - 6) + '" height="' + h + '" rx="4"/>' +
          S.text(0, 0, (val === null || val === undefined) ? '·' : val, 'cell-txt') +
          S.text(-cw / 2 - 12, 0, i, 'idx-txt'));
      }
      var tx = (s.top >= 0) ? (x0 + s.top * cw + cw / 2) : (x0 - 46);
      kr.g('__tp', 'translate(' + tx + ',' + cy + ')', 'k',
        arrow(0, 76, 0, h / 2 + 12, 'hl', C_HL) +
        S.text(0, 94, s.top >= 0 ? ('top = ' + s.top) : 'top = -1（空栈）', 'ptr'));
      if (s.msg) { kr.html('__m', S.text(500, 420, s.msg, s.warn ? 'vwarn' : 'vs')); }
      if (s.sub) { kr.html('__s', S.text(500, 448, s.sub, 'vs')); }
      kr.end();
    }
  });

})();
