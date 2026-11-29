/* ============================================================
   索引结构 · 闭哈希表（开放寻址 · 线性探测）（closedhash）
   自原 js/viz-indexing2.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.indexing;
  var push = H.push, mod = H.mod, toInt = H.toInt, fmt2 = H.fmt2, firstNum = H.firstNum,
      msgSnap = H.msgSnap, msgStep = H.msgStep;

  /* ---------------- 本主题私有助手 ---------------- */
  function drawRowCells(kr, key, items, y, opt) {
    opt = opt || {};
    var cw = opt.cw || 44, gap = opt.gap || 6, h = opt.h || 40, n = items.length;
    var total = n * cw + (n - 1) * gap;
    var x = (1000 - total) / 2;
    var inner = '';
    for (var i = 0; i < n; i++) {
      var it = items[i] || {};
      inner += '<rect class="cell ' + (it.cls || '') + '" x="' + x + '" y="' + (y - h / 2) + '" width="' + cw + '" height="' + h + '" rx="4"/>' +
        S.text(x + cw / 2, y, (it.v === null || it.v === undefined ? '' : it.v), 'cell-txt');
      if (it.top !== undefined && it.top !== null) { inner += S.text(x + cw / 2, y - h / 2 - 12, it.top, 'ptr'); }
      if (it.bot !== undefined && it.bot !== null) { inner += S.text(x + cw / 2, y + h / 2 + 14, it.bot, 'idx-txt'); }
      x += cw + gap;
    }
    kr.html(key, inner);
  }

  DSV.register({
    id: 'closedhash',
    name: '闭哈希表（开放寻址 · 线性探测）',
    category: '索引结构',
    desc: '所有元素都放在同一个数组里，没有链表。哈希函数 h(x)=x mod m，冲突后用线性探测序列 (h+i) mod m（i=0,1,2,…）逐个找空位。删除不能直接清空槽位，否则会截断别人的探测链，必须打「墓碑」标记；查找时遇到墓碑不能停，只有遇到真正的空槽才能下结论。装填因子不宜超过 0.7，越接近 1 越容易聚集，查找 O(1/(1-α))。',
    viewBox: '0 0 1000 560',
    code: [
      '// h(x) = x mod m；线性探测：(h + i) mod m，i = 0, 1, 2, ...',
      '// 删除只能打墓碑 ✝，绝不能直接置空，否则会截断别人的探测链',
      'insert(T, x):',
      '  firstTomb = -1; i = 0',
      '  while i < m:',
      '    pos = (x mod m + i) mod m        // 第 i 次探测的下标',
      '    if T[pos] 为空:',
      '      p = (firstTomb >= 0 ? firstTomb : pos)  // 优先复用记录的墓碑',
      '      T[p] = x; return               // 写入',
      '    if T[pos] 是墓碑 and firstTomb < 0: firstTomb = pos   // 记录后仍要继续探测',
      '    if T[pos].key == x: return       // 已存在，不重复插入',
      '    i = i + 1',
      '  return 表已满，插入失败',
      '',
      'find(T, x):',
      '  i = 0',
      '  while i < m:',
      '    pos = (x mod m + i) mod m',
      '    if T[pos] 为空: return 未找到     // 探测链断在这里，可以提前结束',
      '    if T[pos] 是墓碑: i++; continue   // 墓碑不能作为终止条件！',
      '    if T[pos].key == x: return pos    // 命中',
      '    i = i + 1',
      '  return 未找到',
      '',
      'delete(T, x):',
      '  i = 0',
      '  while i < m:',
      '    pos = (x mod m + i) mod m',
      '    if T[pos] 为空: return 未找到      // 墓碑同样要继续探测',
      '    if T[pos].key == x: T[pos] = 墓碑 ✝; return 已删除',
      '    i = i + 1',
      '  return 未找到'
    ],
    inputs: [
      { key: 'init', label: '初始序列', def: '5,16,27,38,12,7', hint: '逗号分隔的整数' },
      { key: 'm', label: '表长 m', def: '11', hint: '哈希函数 h(x)=x mod m' }
    ],
    samples: [
      { label: '示例：构造哈希冲突（5,16,27,38 全部落到下标 5）', values: { init: '5,16,27,38', m: '11' } },
      { label: '示例：删除后打成墓碑再查询', values: { init: '4,15,26,37,48,8', m: '11' } },
      { label: '示例：绕回表头（散列值靠近表尾）', values: { init: '10,21,32,43,9', m: '11' } }
    ],
    random: function () {
      var m = DSV.ri(9, 13), n = DSV.ri(5, 8), o = [];
      var base = DSV.ri(1, Math.max(1, m - 1));
      for (var i = 0; i < n; i++) {
        o.push(i % 2 === 0 ? mod(base + DSV.ri(0, 3) * m, 99) + 1 : DSV.ri(1, 99));
      }
      return { init: o.join(','), m: String(m) };
    },
    actions: [
      { key: 'build', label: '按序列建表', primary: true },
      { key: 'insert', label: '插入', arg: { key: 'x', label: '关键字', def: '49' } },
      { key: 'find', label: '查找', arg: { key: 'x', label: '关键字', def: '27' } },
      { key: 'delete', label: '删除', arg: { key: 'x', label: '关键字', def: '16' } }
    ],
    run: function (v, a, state) {
      var m = toInt(v.m, 11, 2, 16);
      var st = state;
      if (!st || !st.slots || st.slots.length !== m) {
        st = { m: m, slots: [], n: 0, lf: 0.75 };
        for (var q = 0; q < m; q++) { st.slots.push({ s: 0, v: 0 }); }  // s: 0 空 / 1 有效 / 2 墓碑
      }
      var steps = [];

      function snap(h) {
        h = h || {};
        var cls = h.cls || [];
        var obj = {
          empty: 0, msg: '', m: m, n: st.n,
          warn: h.warn || '',
          title: h.title || ('闭哈希表（线性探测）：m = ' + m + '，当前 ' + st.n + ' 个元素'),
          sub: h.sub || ('装填因子 α = ' + st.n + ' / ' + m + ' = ' + fmt2(st.n / m)),
          seq: h.seq || '', note: h.note || '',
          probe: (h.probe === undefined ? null : h.probe),
          home: (h.home === undefined ? null : h.home),
          slots: []
        };
        for (var i = 0; i < m; i++) {
          obj.slots.push({ s: st.slots[i].s, v: st.slots[i].v, cls: cls[i] || '' });
        }
        return DSV.clone(obj);
      }
      function clsAt(pos, c) {
        var arr = [];
        for (var i = 0; i < m; i++) { arr.push(i === pos ? c : ''); }
        return arr;
      }
      function countUsed() {
        var c = 0;
        for (var i = 0; i < m; i++) { if (st.slots[i].s !== 0) { c++; } }
        return c;
      }

      /* ---------------- 插入 ---------------- */
      function ins(x, pfx) {
        pfx = pfx || '';
        var home = mod(x, m);
        var T = pfx + '插入 ' + x + '：h(' + x + ') = ' + x + ' mod ' + m + ' = ' + home;
        var base = { title: T, home: home, sub: '起始位置 pos = ' + home };
        if (countUsed() >= m) {
          push(steps, [12], pfx + '表已经没有空位了（' + m + ' 个槽全部被占用），无法插入 ' + x,
            snap({ title: T, sub: '表满，插入失败', warn: '表已满，无法插入' }));
          return;
        }
        push(steps, [3, 4], pfx + '计算哈希值 h(' + x + ') = ' + x + ' mod ' + m + ' = ' + home +
          '，先探测家位置（第 1 次探测）下标 ' + home + '；firstTomb = -1，i = 0',
          snap({ title: T, sub: '第 1 次探测 → 下标 ' + home, home: home, probe: home, cls: clsAt(home, 'compare'), seq: '探测序列：' + home }));
        var firstTomb = -1, seqTxt = '' + home;
        for (var i = 0; i < m; i++) {
          var pos = mod(home + i, m);
          if (i > 0) {
            seqTxt += ' → ' + pos;
            push(steps, [5, 6], '第 ' + (i + 1) + ' 次探测：pos = (' + home + ' + ' + i + ') mod ' + m + ' = ' + pos,
              snap({ title: T, sub: '第 ' + (i + 1) + ' 次探测 → 下标 ' + pos, home: home, probe: pos, cls: clsAt(pos, 'compare'), seq: '探测序列：' + seqTxt }));
          }
          var sl = st.slots[pos];
          if (sl.s === 0) {
            var target = firstTomb >= 0 ? firstTomb : pos;
            sl.v = 0;
            st.slots[target].s = 1; st.slots[target].v = x;
            st.n++;
            push(steps, [7, 8], '下标 ' + pos + ' 是空槽，说明探测链到此结束：' +
              (target === pos ? '直接把 ' + x + ' 写入下标 ' + pos : '前面记录的墓碑下标 ' + target + ' 可以复用，把 ' + x + ' 写入 ' + target) +
              '（只有这样才能避免重复关键字）',
              snap({ title: T, sub: '写入下标 ' + target, home: home, probe: target, cls: clsAt(target, 'swap'), seq: '探测序列：' + seqTxt }));
            push(steps, [8], pfx + '插入完成：共探测 ' + (i + 1) + ' 次，n = ' + st.n + '，α = ' + fmt2(st.n / m),
              snap({ title: T, sub: '插入完成（探测 ' + (i + 1) + ' 次）', warn: (st.n / m > st.lf ? '装填因子 α = ' + fmt2(st.n / m) + ' 偏高，冲突会越来越严重' : '') }));
            return;
          }
          if (sl.s === 2) {
            if (firstTomb < 0) {
              firstTomb = pos;
              push(steps, [9], '下标 ' + pos + ' 是墓碑（曾经删除过元素）：它的位置可以复用，先记下 firstTomb = ' + pos +
                '，但绝不能在这里停下——后面的槽位里可能还有 ' + x,
                snap({ title: T, sub: '记录墓碑 ' + pos + '，继续探测', home: home, probe: pos, cls: clsAt(pos, 'compare'), seq: '探测序列：' + seqTxt }));
            } else {
              push(steps, [9], '下标 ' + pos + ' 又是一个墓碑（firstTomb 已记录为 ' + firstTomb + '），跳过继续向后',
                snap({ title: T, sub: '墓碑：继续探测', home: home, probe: pos, cls: clsAt(pos, 'compare'), seq: '探测序列：' + seqTxt }));
            }
            continue;
          }
          if (sl.v === x) {
            push(steps, [10], '下标 ' + pos + ' 里放的就是 ' + x + '（比较相等），' + x + ' 已经存在于表中，不重复插入，直接返回',
              snap({ title: T, sub: '关键字已存在，插入结束', home: home, probe: pos, cls: clsAt(pos, 'active'), seq: '探测序列：' + seqTxt }));
            return;
          }
          push(steps, [10, 11], '下标 ' + pos + ' 里是另一个关键字 ' + sl.v + '：发生了冲突！与 ' + x + ' 不相等，线性探测下一个位置',
            snap({ title: T, sub: '冲突：' + sl.v + ' ≠ ' + x + '，继续探测', home: home, probe: pos, cls: clsAt(pos, 'compare'), seq: '探测序列：' + seqTxt }));
        }
        if (firstTomb >= 0) {
          st.slots[firstTomb].s = 1; st.slots[firstTomb].v = x; st.n++;
          push(steps, [8], '整张表都被占过（或只剩墓碑），复用第一次记录的墓碑下标 ' + firstTomb + ' 放入 ' + x,
            snap({ title: T, sub: '复用墓碑写入 ' + firstTomb, cls: clsAt(firstTomb, 'swap') }));
          return;
        }
        push(steps, [12], '探测了 ' + m + ' 次仍没有可用位置，表满，插入失败',
          snap({ title: T, sub: '表满，插入失败', warn: '表已满，无法插入' }));
      }

      /* ---------------- 查找 ---------------- */
      function fnd(x) {
        var home = mod(x, m);
        var T = '查找 ' + x + '：h(' + x + ') = ' + x + ' mod ' + m + ' = ' + home;
        if (!st.n) {
          push(steps, [14], '表为空，' + x + ' 不在表中，查找失败', snap({ title: T, sub: '空表，查找失败' }));
          return;
        }
        push(steps, [14, 17], '开始查找 ' + x + '：哈希值 h(' + x + ') = ' + home + '，从下标 ' + home + ' 开始线性探测',
          snap({ title: T, sub: '第 1 次探测 → 下标 ' + home, home: home, probe: home, cls: clsAt(home, 'compare'), seq: '探测序列：' + home }));
        var seqTxt = '' + home;
        for (var i = 0; i < m; i++) {
          var pos = mod(home + i, m);
          if (i > 0) {
            seqTxt += ' → ' + pos;
            push(steps, [17], '第 ' + (i + 1) + ' 次探测：pos = (' + home + ' + ' + i + ') mod ' + m + ' = ' + pos,
              snap({ title: T, sub: '第 ' + (i + 1) + ' 次探测 → 下标 ' + pos, home: home, probe: pos, cls: clsAt(pos, 'compare'), seq: '探测序列：' + seqTxt }));
          }
          var sl = st.slots[pos];
          if (sl.s === 0) {
            push(steps, [18], '下标 ' + pos + ' 是真正的空槽：如果 ' + x + ' 在表里，它一定在这条探测链上、并且会在 ' + pos +
              ' 之前的某个位置被找到，所以可以断定 ' + x + ' 不在表中，查找失败',
              snap({ title: T, sub: '遇到空槽：查找失败', home: home, probe: pos, cls: clsAt(pos, 'compare'), seq: '探测序列：' + seqTxt }));
            return;
          }
          if (sl.s === 2) {
            push(steps, [19], '下标 ' + pos + ' 是墓碑：它只是某个已被删除元素的残留，不能据此断定 ' + x + ' 不存在，必须继续向后探测',
              snap({ title: T, sub: '墓碑：不可停止，继续探测', home: home, probe: pos, cls: clsAt(pos, 'compare'), seq: '探测序列：' + seqTxt }));
            continue;
          }
          if (sl.v === x) {
            push(steps, [20], '下标 ' + pos + ' 的关键字与 ' + x + ' 相等，命中！查找成功，共探测 ' + (i + 1) + ' 次',
              snap({ title: T, sub: '查找成功：下标 ' + pos, home: home, probe: pos, cls: clsAt(pos, 'active'), seq: '探测序列：' + seqTxt }));
            return;
          }
          push(steps, [21], '下标 ' + pos + ' 里是 ' + sl.v + ' ≠ ' + x + '，冲突中的一次失败比较，继续线性探测',
            snap({ title: T, sub: sl.v + ' ≠ ' + x + '，继续探测', home: home, probe: pos, cls: clsAt(pos, 'compare'), seq: '探测序列：' + seqTxt }));
        }
        push(steps, [22], '绕完整张表也没有找到 ' + x + '，查找失败',
          snap({ title: T, sub: '整表探测完毕：未找到' }));
      }

      /* ---------------- 删除 ---------------- */
      function del(x) {
        var home = mod(x, m);
        var T = '删除 ' + x + '：h(' + x + ') = ' + x + ' mod ' + m + ' = ' + home;
        if (!st.n) {
          push(steps, [24], '表为空，无法删除 ' + x, snap({ title: T, sub: '空表，删除失败' }));
          return;
        }
        push(steps, [25, 27], '开始删除 ' + x + '：哈希值 h(' + x + ') = ' + home + '，按同样的探测序列找它',
          snap({ title: T, sub: '第 1 次探测 → 下标 ' + home, home: home, probe: home, cls: clsAt(home, 'compare'), seq: '探测序列：' + home }));
        var seqTxt = '' + home;
        for (var i = 0; i < m; i++) {
          var pos = mod(home + i, m);
          if (i > 0) {
            seqTxt += ' → ' + pos;
            push(steps, [27], '第 ' + (i + 1) + ' 次探测：pos = (' + home + ' + ' + i + ') mod ' + m + ' = ' + pos,
              snap({ title: T, sub: '第 ' + (i + 1) + ' 次探测 → 下标 ' + pos, home: home, probe: pos, cls: clsAt(pos, 'compare'), seq: '探测序列：' + seqTxt }));
          }
          var sl = st.slots[pos];
          if (sl.s === 0) {
            push(steps, [28], '下标 ' + pos + ' 是空槽，说明 ' + x + ' 不在表中，删除失败',
              snap({ title: T, sub: '遇到空槽：未找到', home: home, probe: pos, cls: clsAt(pos, 'compare'), seq: '探测序列：' + seqTxt }));
            return;
          }
          if (sl.s === 2) {
            push(steps, [28], '下标 ' + pos + ' 是墓碑：删除时的判断标准与查找一样，遇到墓碑不能停，继续探测',
              snap({ title: T, sub: '墓碑：继续探测', home: home, probe: pos, cls: clsAt(pos, 'compare'), seq: '探测序列：' + seqTxt }));
            continue;
          }
          if (sl.v === x) {
            sl.s = 2; sl.v = x;   // 保留旧值便于显示，标记为墓碑
            st.n--;
            push(steps, [29], '下标 ' + pos + ' 里正是 ' + x + '：把它标记为墓碑 ✝，而不是清空 ' +
              '——一旦置空，后续查找会以「遇到空槽 → 不存在」为由提前终止，把排在它后面的同义词也判成不存在',
              snap({ title: T, sub: '打上墓碑标记 ✝', home: home, probe: pos, cls: clsAt(pos, 'dead'), seq: '探测序列：' + seqTxt }));
            push(steps, [29], '删除完成：n = ' + st.n + '，槽位 ' + pos + ' 今后可以被插入操作复用（firstTomb）',
              snap({ title: T, sub: '删除成功（墓碑位可被复用）' }));
            return;
          }
          push(steps, [30], '下标 ' + pos + ' 里是 ' + sl.v + ' ≠ ' + x + '，继续向后探测',
            snap({ title: T, sub: sl.v + ' ≠ ' + x + '，继续探测', home: home, probe: pos, cls: clsAt(pos, 'compare'), seq: '探测序列：' + seqTxt }));
        }
        push(steps, [31], '绕完整张表也没找到 ' + x + '，删除失败',
          snap({ title: T, sub: '未找到，删除失败' }));
      }

      var act = (a && a.key) || 'build';
      if (act === 'build') {
        var ks = DSV.nums(v.init, 10);
        if (!ks.length) {
          return { steps: [msgStep('初始序列为空，请输入逗号分隔的整数序列（例如 5,16,27,38）来建表。')], state: st };
        }
        st = { m: m, slots: [], n: 0, lf: 0.75 };
        for (var b = 0; b < m; b++) { st.slots.push({ s: 0, v: 0 }); }
        push(steps, [0, 1], '开始按序列 [' + ks.join(', ') + '] 建表：表长 m = ' + m +
          '，哈希函数 h(x) = x mod m，冲突时用线性探测 (h+i) mod m 找下一个空位；删除时打墓碑而不是置空',
          snap({ title: '建表：m = ' + m + '，序列 ' + ks.join(', '), sub: '准备插入第 1 个关键字' }));
        for (var t = 0; t < ks.length; t++) {
          ins(ks[t], '建表第 ' + (t + 1) + '/' + ks.length + ' 步 · ');
        }
        push(steps, [8], '建表完成！共 ' + st.n + ' 个元素，装填因子 α = ' + fmt2(st.n / m),
          snap({ title: '建表完成：α = ' + fmt2(st.n / m), sub: '可以继续插入 / 查找 / 删除' }));
      } else {
        var x0 = firstNum(a && a.arg);
        if (x0 === null) {
          return { steps: [msgStep('请在操作按钮右侧的输入框里填写一个整数关键字。')], state: st };
        }
        if (act === 'insert') { ins(x0, ''); }
        else if (act === 'find') { fnd(x0); }
        else { del(x0); }
      }
      return { steps: steps, state: st };
    },

    render: function (kr, s) {
      if (!s) { kr.end(); return; }
      if (s.empty) { kr.html('__m', S.text(500, 260, s.msg, 'vs')); kr.end(); return; }

      kr.html('__t', S.text(500, 26, s.title, 'vt'));
      if (s.sub) { kr.html('__st', S.text(500, 48, s.sub, 'vs')); }
      if (s.seq) { kr.html('__sq', S.text(500, 132, s.seq, 'vs')); }

      var slots = s.slots || [], m = slots.length;
      var cw = Math.min(78, (960 - 60) / Math.max(1, m));
      var items = [];
      for (var i = 0; i < m; i++) {
        var sl = slots[i];
        var c = sl.s === 2 ? 'dead' : '';
        if (sl.cls) { c = sl.cls; }
        var tp = '';
        if (s.home === i) { tp += '▲家'; }
        if (s.probe === i) { tp += '▼探测'; }
        items.push({
          v: sl.s === 1 ? String(sl.v) : (sl.s === 2 ? '✝' : '∅'),
          cls: c, bot: String(i), top: tp
        });
      }
      drawRowCells(kr, '__row', items, 320, { cw: cw, gap: 4, h: 48 });

      if (s.warn) { kr.html('__w', S.text(500, 452, s.warn, 'vwarn')); }
      kr.html('__lg', S.text(500, 492, '∅ 空槽　✝ 墓碑（已删除，探测链不可中断）　蓝色=正在探测　金色=命中　红色=写入', 'vs'));
      kr.end();
    }
  });

})();
