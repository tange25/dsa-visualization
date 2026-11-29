/* ============================================================
   基础结构 · 队列（循环数组）（queue-array）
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
    id: 'queue-array', name: '队列（循环数组）', category: '基础结构',
    desc: '用一段数组做成环：front 指向队首元素，rear 指向「下一个入队位置」，两个指针都按 (i+1) % capacity 环绕前进。入队、出队都是 O(1)，空间 O(capacity)；队满时入队会溢出，队空时出队会下溢。',
    viewBox: '0 0 1000 580',
    code: [
      'enqueue(x):',                               // 0
      '  if size == capacity:',                    // 1
      '    error "队满：无法入队"',                 // 2
      '  data[rear] = x',                          // 3
      '  // 循环队列：尾指针取模前进',              // 4
      '  rear = (rear + 1) % capacity',            // 5
      '  size = size + 1',                         // 6
      '',                                          // 7
      'dequeue():',                                // 8
      '  if size == 0:',                           // 9
      '    error "队空：无法出队"',                 // 10
      '  v = data[front]',                         // 11
      '  data[front] = null',                      // 12
      '  front = (front + 1) % capacity            // 取模前进',  // 13
      '  size = size - 1',                         // 14
      '  return v',                                // 15
      '',                                          // 16
      'front_val():',                              // 17
      '  if size == 0: error "队空"',              // 18
      '  return data[front]'                       // 19
    ],
    inputs: [IN_SEQ, IN_CAP],
    actions: [
      { key: 'enqueue', label: '入队', arg: { label: '值', def: '8' }, primary: true },
      { key: 'dequeue', label: '出队' },
      { key: 'peek', label: '查看队首' },
      { key: 'build', label: '按初始序列建队' },
      { key: 'clear', label: '清空队列' }
    ],
    samples: [
      { label: '示例：基本入队', values: { init: '3,1,4,1,5', cap: '6' } },
      { label: '示例：刚好装满（演示队满）', values: { init: '1,2,3,4,5,6', cap: '6' } },
      { label: '示例：字母入队', values: { init: 'a,b,c,d', cap: '8' } }
    ],
    random: function () { return { init: DSV.randArr(DSV.ri(4, 6), 1, 99).join(','), cap: String(DSV.ri(6, 8)) }; },
    run: function (v, action, st) {
      var cap = capOf(v, 3, 8);
      var a = (action && action.key) || 'enqueue';
      if (!st || st.cap !== cap) {
        st = { cap: cap, data: [], front: 0, rear: 0, size: 0 };
        for (var i = 0; i < cap; i++) { st.data.push(null); }
      }
      var steps = [];
      function sn(hi, hicls, msg, warn, sub) {
        var c = zeros(cap), i2;
        for (i2 = 0; i2 < cap; i2++) {
          c[i2] = (st.data[i2] === null || st.data[i2] === undefined) ? '' : 'done';
          if (hi != null && hi >= 0 && hi === i2) { c[i2] = hicls || 'active'; }
        }
        return {
          cap: cap, data: st.data.slice(), front: st.front, rear: st.rear, size: st.size,
          c: c, msg: msg || '', warn: !!warn, sub: sub || ''
        };
      }

      if (a === 'clear') {
        push(steps, [12], '清空队列：' + st.size + ' 个元素全部作废，front = rear = 0，size = 0',
          sn(-1, '', '准备清空', false, '元素个数 ' + st.size));
        for (var z = 0; z < cap; z++) { st.data[z] = null; }
        st.front = 0; st.rear = 0; st.size = 0;
        push(steps, [12], '清空完成：队列为空', sn(-1, '', '已清空', false, '元素个数 0'));
        return { steps: steps, state: st };
      }

      if (a === 'build') {
        var list = seq(v);
        for (var b = 0; b < cap; b++) { st.data[b] = null; }
        st.front = 0; st.rear = 0; st.size = 0;
        if (!list.length) {
          push(steps, [0], '初始序列为空，无法建队，请在「初始序列」中输入元素', sn(-1, '', '初始序列为空', true, '元素个数 0'));
          return { steps: steps, state: st };
        }
        push(steps, [0], '建队：清空数组后，按初始序列 [' + list.join(', ') + '] 依次入队', sn(-1, '', '开始建队', false, '元素个数 0'));
        for (var t = 0; t < list.length; t++) {
          if (st.size >= cap) {
            push(steps, [1, 2], 'size == capacity = ' + cap + '，队列已满，元素 ' + list[t] + ' 无法入队',
              sn(-1, '', '队满：容量 ' + cap + ' 不够', true, '元素个数 ' + st.size));
            break;
          }
          var pos = st.rear;
          st.data[pos] = list[t];
          st.rear = (st.rear + 1) % cap; st.size++;
          push(steps, [3, 5], '入队第 ' + (t + 1) + ' 个元素 ' + list[t] + '：data[' + pos + '] = ' + list[t] +
            '，rear 环绕到 ' + st.rear, sn(pos, 'swap', '放入 ' + list[t], false, '元素个数 ' + st.size));
        }
        push(steps, [6], '建队完成：队内共 ' + st.size + ' 个元素，队首是 ' +
          (st.size ? st.data[st.front] : '（空）'), sn(st.front, 'done', '建队完成', false, '元素个数 ' + st.size));
        return { steps: steps, state: st };
      }

      if (a === 'dequeue') {
        push(steps, [8], '准备出队：front = ' + st.front + '，rear = ' + st.rear + '，元素个数 size = ' + st.size,
          sn(st.front, 'active', '准备出队', false, '元素个数 ' + st.size));
        if (st.size === 0) {
          push(steps, [9, 10], 'size == 0，队列中没有元素，无法出队（下溢）',
            sn(-1, '', '队空：无法出队', true, '元素个数 0'));
          return { steps: steps, state: st };
        }
        var v1 = st.data[st.front], of = st.front;
        push(steps, [11], '取出队首：v = data[' + of + '] = ' + v1,
          sn(of, 'swap', '取出 ' + v1, false, '元素个数 ' + st.size));
        st.data[of] = null;
        st.front = (st.front + 1) % cap;
        st.size--;
        push(steps, [12, 13], '把 data[' + of + '] 置空，front 取模前进：(' + of + ' + 1) % ' + cap + ' = ' + st.front,
          sn(st.front, 'active', 'front → ' + st.front, false, '元素个数 ' + st.size));
        push(steps, [14, 15], '出队完成：队首元素 ' + v1 + ' 出队，剩余 ' + st.size + ' 个元素（先进先出 FIFO）',
          sn(st.size ? st.front : -1, 'done', '返回 ' + v1, false, '元素个数 ' + st.size));
        return { steps: steps, state: st };
      }

      if (a === 'peek') {
        push(steps, [17, 18], '查看队首：front = ' + st.front + '，size = ' + st.size,
          sn(st.front, 'active', '准备查看', false, '元素个数 ' + st.size));
        if (st.size === 0) {
          push(steps, [18], 'size == 0，队列为空，没有队首元素可看', sn(-1, '', '队空：peek 失败', true, '元素个数 0'));
          return { steps: steps, state: st };
        }
        push(steps, [19], '队首元素是 data[' + st.front + '] = ' + st.data[st.front] + '（只读取，不移动 front）',
          sn(st.front, 'path', '返回 ' + st.data[st.front], false, '元素个数 ' + st.size));
        return { steps: steps, state: st };
      }

      /* enqueue */
      var x = (action && action.arg != null) ? String(action.arg).trim() : '';
      if (x === '') { x = autoVal(); }
      push(steps, [0], '准备入队：元素 x = ' + x + '，front = ' + st.front + '，rear = ' + st.rear + '，size = ' + st.size,
        sn(st.rear, 'active', '准备入队 ' + x, false, '元素个数 ' + st.size));
      if (st.size >= cap) {
        push(steps, [1, 2], 'size = ' + st.size + ' 已等于 capacity = ' + cap + '，队列已满，入队失败（溢出）',
          sn(st.rear, 'swap', '队满：无法入队 ' + x, true, '元素个数 ' + st.size + ' / 容量 ' + cap));
        return { steps: steps, state: st };
      }
      var rp = st.rear;
      st.data[rp] = x;
      push(steps, [3], '写入队尾：data[rear] = data[' + rp + '] = ' + x,
        sn(rp, 'swap', '写入 data[' + rp + ']', false, '元素个数 ' + (st.size + 1)));
      st.rear = (st.rear + 1) % cap;
      push(steps, [5], '尾指针取模前进：rear = (' + rp + ' + 1) % ' + cap + ' = ' + st.rear +
        (st.rear === 0 ? '（绕过数组末尾回到下标 0，这就是「循环」）' : ''),
        sn(st.rear, 'active', 'rear → ' + st.rear, false, '元素个数 ' + (st.size + 1)));
      st.size++;
      push(steps, [6], '入队完成：' + x + ' 进入队尾，队内共 ' + st.size + ' 个元素（先进先出 FIFO）',
        sn(rp, 'done', '入队成功', false, '元素个数 ' + st.size));
      return { steps: steps, state: st };
    },
    render: function (kr, s) {
      if (!s) {
        kr.html('__t', S.text(500, 260, '队列（循环数组）：点击「入队」或「按初始序列建队」开始演示', 'vt'));
        kr.end(); return;
      }
      var cap = s.cap, R = 110, cs = 44, cx = 500, cy = 250, i;
      kr.html('__t', S.text(500, 28, '循环队列（数组实现）：容量 capacity = ' + cap + '，元素个数 size = ' + s.size, 'vt'));
      kr.html('__t2', S.text(500, 50, 'front 指向队首元素，rear 指向下一个入队位置；两个指针都按 (i+1) % capacity 环绕', 'vs'));
      kr.html('__ring', '<circle class="frame dash" cx="500" cy="250" r="' + R + '"/>');
      kr.html('__c1', S.text(500, 232, '元素个数 size = ' + s.size, 'ptr'));
      kr.html('__c2', S.text(500, 270, '容量 = ' + cap + (s.size === cap ? '（队满）' : (s.size === 0 ? '（队空）' : '')) +
        '　入队方向 ↻', 'vs'));

      for (i = 0; i < cap; i++) {
        var ang = (-90 + i * (360 / cap)) * Math.PI / 180;
        var px = cx + R * Math.cos(ang), py = cy + R * Math.sin(ang);
        var val = s.data[i];
        kr.g('q' + i, 'translate(' + px.toFixed(1) + ',' + py.toFixed(1) + ')', 'k',
          '<rect class="cell ' + (s.c[i] || '') + '" x="' + (-cs / 2) + '" y="' + (-cs / 2) + '" width="' + cs + '" height="' + cs + '" rx="5"/>' +
          S.text(0, 0, (val === null || val === undefined) ? '·' : val, 'cell-txt') +
          S.text(0, cs / 2 + 10, i, 'idx-txt'));
      }

      function ptrAt(idx, label, key, color) {
        var a2 = (-90 + idx * (360 / cap)) * Math.PI / 180;
        var ux = Math.cos(a2), uy = Math.sin(a2);
        var sIn = R + cs / 2 + 5, sOut = R + cs / 2 + 30, sLab = R + cs / 2 + 42;
        kr.html(key, arrow(cx + ux * sOut, cy + uy * sOut, cx + ux * sIn, cy + uy * sIn, 'hl', color) +
          S.text(cx + ux * sLab, cy + uy * sLab, label, 'ptr'));
      }
      ptrAt(s.front, 'front', '__pf', C_HL);
      ptrAt(s.rear, 'rear', '__pr', C_HL);

      if (s.size > 0) {
        kr.html('__lt', S.text(500, 466, '逻辑顺序（出队顺序：队首 → 队尾）', 'vs'));
        var cw2 = 46, tot = s.size * cw2, xb = (1000 - tot) / 2, t;
        for (t = 0; t < s.size; t++) {
          var ix = (s.front + t) % cap;
          kr.g('lg' + t, 'translate(' + (xb + t * cw2 + cw2 / 2) + ',494)', 'k',
            '<rect class="cell done" x="-20" y="-15" width="40" height="30" rx="4"/>' +
            S.text(0, 0, s.data[ix], 'cell-txt') +
            S.text(0, 25, (t === 0 ? '队首' : (t === s.size - 1 ? '队尾' : '')), 'ptr'));
        }
      } else {
        kr.html('__lt', S.text(500, 480, '（队列为空：front 与 rear 重合，没有元素）', 'vs'));
      }
      if (s.msg) { kr.html('__m', S.text(500, 546, s.msg, s.warn ? 'vwarn' : 'vs')); }
      if (s.sub) { kr.html('__s', S.text(500, 568, s.sub, 'vs')); }
      kr.end();
    }
  });

})();
