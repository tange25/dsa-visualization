/* ============================================================
   索引结构 · 闭哈希表（桶寻址）（closedhash-bucket）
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

  DSV.register({
    id: 'closedhash-bucket',
    name: '闭哈希表（桶寻址）',
    category: '索引结构',
    desc: '开放寻址的改进：每个槽位不再只放一个元素，而是一个能放 b 个元素的小桶。哈希函数 h(x)=x mod m 给出槽号，冲突时先塞进同一个槽位的桶里，桶满了才线性探测下一个槽位 (h+i) mod m。它把「每冲突一次就多一次探测」变成「每 b 次冲突才多一次探测」，缓解了线性探测的聚集现象，查找 O(1/(1-α)) 但常数更小。删除时也必须打墓碑 ✝：如果把格子真空出来，前面槽位出现空位会让后面槽位里的元素再也查不到。',
    viewBox: '0 0 1000 560',
    code: [
      '// 每个槽位是一个容量 b 的小桶：h(x) = x mod m，桶内的 b 个格子算同一跳',
      '// 删除同样只能打墓碑 ✝：把格子真空出来会截断后面元素的探测链',
      'insert(T, x):',
      '  firstTomb = null; i = 0',
      '  while i < m:',
      '    pos = (x mod m + i) mod m              // 第 i 次探测的槽位',
      '    for j = 0 to b-1:                      // 扫描桶内 b 个格子',
      '      if T[pos][j].key == x: return        // 已存在，不重复插入',
      '      if T[pos][j] 为空:                   // 真空位：说明 x 不可能在更后面',
      '        目标格 = (firstTomb != null ? firstTomb : (pos, j))',
      '        把 x 写入目标格; return',
      '      if T[pos][j] 是墓碑 and firstTomb == null: firstTomb = (pos, j)  // 记录后仍要继续探测',
      '    // 桶里没有真空位（全被占用或全是墓碑），才线性探测下一槽',
      '    i = i + 1',
      '  return 表满，插入失败',
      '',
      'find(T, x):',
      '  i = 0',
      '  while i < m:',
      '    pos = (x mod m + i) mod m',
      '    for j = 0 to b-1:',
      '      if T[pos][j] 为空: return 未找到      // 真空位 → 探测链到此结束',
      '      if T[pos][j] 是墓碑: continue        // 墓碑不能作为终止条件！',
      '      if T[pos][j].key == x: return (pos, j)',
      '    i = i + 1                              // 桶满了，继续探测下一槽',
      '  return 未找到',
      '',
      'delete(T, x):',
      '  i = 0',
      '  while i < m:',
      '    pos = (x mod m + i) mod m',
      '    for j = 0 to b-1:',
      '      if T[pos][j] 为空: return 未找到      // 真空位 → 链已断，可以停',
      '      if T[pos][j].key == x: T[pos][j] = 墓碑 ✝; return 已删除',
      '    i = i + 1',
      '  return 未找到'
    ],
    inputs: [
      { key: 'init', label: '初始序列', def: '5,16,27,38,12,7', hint: '逗号分隔的整数' },
      { key: 'm', label: '槽位数 m', def: '11', hint: '哈希函数 h(x)=x mod m' },
      { key: 'b', label: '每桶容量 b', def: '2', hint: '1-4，越大越少探测' }
    ],
    samples: [
      { label: '示例：构造哈希冲突（同槽位填满后才外溢）', values: { init: '5,16,27,38,49', m: '11', b: '2' } },
      { label: '示例：大容量桶减少探测次数', values: { init: '3,14,25,36,47,58,69', m: '11', b: '4' } },
      { label: '示例：分散存储', values: { init: '10,4,21,17,32,45', m: '11', b: '2' } }
    ],
    random: function () {
      var m = DSV.ri(9, 13), b = DSV.ri(2, 3), n = DSV.ri(5, 8), o = [];
      var base = DSV.ri(1, Math.max(1, m - 1));
      for (var i = 0; i < n; i++) {
        o.push(i % 2 === 0 ? mod(base + DSV.ri(0, 2) * m, 99) + 1 : DSV.ri(1, 99));
      }
      return { init: o.join(','), m: String(m), b: String(b) };
    },
    actions: [
      { key: 'build', label: '按序列建表', primary: true },
      { key: 'insert', label: '插入', arg: { key: 'x', label: '关键字', def: '60' } },
      { key: 'find', label: '查找', arg: { key: 'x', label: '关键字', def: '27' } },
      { key: 'delete', label: '删除', arg: { key: 'x', label: '关键字', def: '16' } }
    ],
    run: function (v, a, state) {
      var m = toInt(v.m, 11, 2, 14);
      var b = toInt(v.b, 2, 1, 4);
      var st = state;
      if (!st || !st.slots || st.slots.length !== m || st.b !== b) {
        st = { m: m, b: b, slots: [], n: 0, lf: 0.8 };
        for (var q = 0; q < m; q++) { st.slots.push([]); }
      }
      var steps = [];

      function snap(h) {
        h = h || {};
        var hl = h.hl || {};      // 'pos_j' -> cls
        var obj = {
          empty: 0, msg: '', m: m, b: b, n: st.n,
          warn: h.warn || '',
          title: h.title || ('闭哈希表（桶寻址）：m = ' + m + ' 槽 × 每槽 ' + b + ' 格，当前 ' + st.n + ' 个元素'),
          sub: h.sub || ('装填因子 α = ' + st.n + ' / ' + (m * b) + ' = ' + fmt2(st.n / (m * b))),
          seq: h.seq || '',
          probe: (h.probe === undefined ? null : h.probe),
          home: (h.home === undefined ? null : h.home),
          slots: []
        };
        for (var i = 0; i < m; i++) {
          var cell = [], list = st.slots[i];
          for (var j = 0; j < b; j++) {
            var it = list[j];
            // 单元格：null = 真空位；{v, tomb:true} = 墓碑；{v, tomb:false} = 有效元素
            cell.push({
              used: !!it, tomb: !!(it && it.tomb),
              v: (it && !it.tomb) ? it.v : '', cls: hl[i + '_' + j] || ''
            });
          }
          obj.slots.push(cell);
        }
        return DSV.clone(obj);
      }
      function hlAt(pos, j, c) {
        var h = {}; h[pos + '_' + j] = c; return h;
      }

      /* ---------------- 插入 ---------------- */
      function ins(x, pfx) {
        pfx = pfx || '';
        var home = mod(x, m);
        var T = pfx + '插入 ' + x + '：h(' + x + ') = ' + x + ' mod ' + m + ' = ' + home;
        push(steps, [3, 5], pfx + '计算哈希值 h(' + x + ') = ' + x + ' mod ' + m + ' = ' + home +
          '：先看第 1 个槽位 ' + home + ' 的小桶（容量 ' + b + ' 格）；firstTomb = null，i = 0',
          snap({ title: T, sub: '第 1 次探测 → 槽位 ' + home, home: home, probe: home, seq: '探测槽位：' + home }));
        var seqTxt = '' + home;
        var firstTomb = null;
        for (var i = 0; i < m; i++) {
          var pos = mod(home + i, m);
          if (i > 0) {
            seqTxt += ' → ' + pos;
            push(steps, [5], '槽位 ' + mod(home + i - 1, m) + ' 的桶里没有真空位，线性探测下一个槽位：pos = (' + home + ' + ' + i + ') mod ' + m + ' = ' + pos,
              snap({ title: T, sub: '第 ' + (i + 1) + ' 次探测 → 槽位 ' + pos, home: home, probe: pos, seq: '探测槽位：' + seqTxt }));
          }
          var list = st.slots[pos];
          var emptyIdx = -1, dup = false;
          for (var j = 0; j < b; j++) {
            var cell = list[j];
            if (!cell) {
              if (emptyIdx < 0) { emptyIdx = j; }
              continue;
            }
            if (cell.tomb) {
              if (!firstTomb) { firstTomb = { p: pos, j: j }; }
              push(steps, [11], '槽位 ' + pos + ' 第 ' + (j + 1) + ' 格是墓碑：它的位置将来可以复用，先记下 firstTomb = (' +
                pos + ', ' + (j + 1) + ')，但绝不能在这里停下——后面的格子里可能还有 ' + x,
                snap({ title: T, sub: '记录墓碑并继续探测', home: home, probe: pos, hl: hlAt(pos, j, 'compare'), seq: '探测槽位：' + seqTxt }));
              continue;
            }
            if (cell.v === x) {
              push(steps, [7], '检查槽位 ' + pos + ' 的第 ' + (j + 1) + ' 格：里面就是 ' + x + '，' + x + ' 已存在于表中，不重复插入',
                snap({ title: T, sub: '关键字已存在，插入结束', home: home, probe: pos, hl: hlAt(pos, j, 'active'), seq: '探测槽位：' + seqTxt }));
              dup = true;
              break;
            }
            push(steps, [7], '检查槽位 ' + pos + ' 的第 ' + (j + 1) + ' 格：' + cell.v + ' ≠ ' + x + '，继续扫本桶',
              snap({ title: T, sub: '比较槽位 ' + pos + ' 第 ' + (j + 1) + ' 格', home: home, probe: pos, hl: hlAt(pos, j, 'compare'), seq: '探测槽位：' + seqTxt }));
          }
          if (dup) { return; }
          if (emptyIdx >= 0) {
            var tp = firstTomb ? firstTomb.p : pos;
            var tj = firstTomb ? firstTomb.j : emptyIdx;
            st.slots[tp][tj] = { v: x, tomb: false };
            st.n++;
            push(steps, [9, 10], '槽位 ' + pos + ' 的第 ' + (emptyIdx + 1) + ' 格是真空位：说明探测链到此结束，' + x +
              ' 确实不在表里，可以写入 —— ' + (firstTomb
                ? '优先复用第一次记录的墓碑 (' + tp + ', ' + (tj + 1) + ')'
                : '直接写进这个空位 (' + pos + ', ' + (emptyIdx + 1) + ')') +
              (i === 0 ? '（没有发生冲突）' : '（这次冲突一共探测了 ' + (i + 1) + ' 个槽位才解决）'),
              snap({
                title: T, sub: '写入 (' + tp + ', ' + (tj + 1) + ')', home: home, probe: tp,
                hl: hlAt(tp, tj, 'swap'), seq: '探测槽位：' + seqTxt
              }));
            push(steps, [14], pfx + '插入完成：探测了 ' + (i + 1) + ' 个槽位，n = ' + st.n + '，α = ' + fmt2(st.n / (m * b)),
              snap({
                title: T, sub: '插入完成（探测 ' + (i + 1) + ' 个槽位）',
                warn: (st.n / (m * b) > st.lf ? '装填因子 α = ' + fmt2(st.n / (m * b)) + ' 偏高，冲突会加剧' : '')
              }));
            return;
          }
          push(steps, [13], '槽位 ' + pos + ' 的 ' + b + ' 个格子全都不是空位（都被占用或全是墓碑），线性探测下一个槽位',
            snap({ title: T, sub: '槽位 ' + pos + ' 的桶已满', home: home, probe: pos, seq: '探测槽位：' + seqTxt }));
        }
        if (firstTomb) {
          st.slots[firstTomb.p][firstTomb.j] = { v: x, tomb: false };
          st.n++;
          push(steps, [10], '整张表都被占过（只剩墓碑），复用第一次记录的墓碑 (' + firstTomb.p + ', ' + (firstTomb.j + 1) + ') 放入 ' + x,
            snap({ title: T, sub: '复用墓碑写入', home: home, probe: firstTomb.p, hl: hlAt(firstTomb.p, firstTomb.j, 'swap'), seq: '探测槽位：' + seqTxt }));
          return;
        }
        push(steps, [14], '绕完所有槽位也没有空余格子，表满，插入失败',
          snap({ title: T, sub: '表满，插入失败', warn: '表已满，无法插入' }));
      }

      /* ---------------- 查找 ---------------- */
      function fnd(x) {
        var home = mod(x, m);
        var T = '查找 ' + x + '：h(' + x + ') = ' + x + ' mod ' + m + ' = ' + home;
        if (!st.n) {
          push(steps, [16], '表为空，' + x + ' 不在表中，查找失败', snap({ title: T, sub: '空表，查找失败' }));
          return;
        }
        push(steps, [16, 19], '开始查找 ' + x + '：哈希值 h(' + x + ') = ' + home + '，扫描第 1 个槽位 ' + home + ' 的桶',
          snap({ title: T, sub: '第 1 次探测 → 槽位 ' + home, home: home, probe: home, seq: '探测槽位：' + home }));
        var seqTxt = '' + home;
        for (var i = 0; i < m; i++) {
          var pos = mod(home + i, m);
          if (i > 0) {
            seqTxt += ' → ' + pos;
            push(steps, [19], '上个槽位的桶里没有空位，继续线性探测：pos = (' + home + ' + ' + i + ') mod ' + m + ' = ' + pos,
              snap({ title: T, sub: '第 ' + (i + 1) + ' 次探测 → 槽位 ' + pos, home: home, probe: pos, seq: '探测槽位：' + seqTxt }));
          }
          var list = st.slots[pos];
          var hasEmpty = false;
          for (var j = 0; j < b; j++) {
            var cell = list[j];
            if (!cell) {
              hasEmpty = true;
              push(steps, [21], '槽位 ' + pos + ' 的第 ' + (j + 1) + ' 格是真空位：' + x +
                ' 若要插入就一定落在这里，绝不可能跑到后面的槽位，因此断定未找到，查找失败',
                snap({ title: T, sub: '桶内有空位 → 查找失败', home: home, probe: pos, hl: hlAt(pos, j, 'compare'), seq: '探测槽位：' + seqTxt }));
              return;
            }
            if (cell.tomb) {
              push(steps, [22], '槽位 ' + pos + ' 第 ' + (j + 1) + ' 格是墓碑：它只是已删除元素的残留，不能据此断定 ' + x + ' 不存在，必须继续扫',
                snap({ title: T, sub: '墓碑：继续扫描', home: home, probe: pos, hl: hlAt(pos, j, 'dead'), seq: '探测槽位：' + seqTxt }));
              continue;
            }
            if (cell.v === x) {
              push(steps, [23], '槽位 ' + pos + ' 第 ' + (j + 1) + ' 格的值与 ' + x + ' 相等，命中！查找成功，共探测 ' + (i + 1) + ' 个槽位',
                snap({ title: T, sub: '查找成功：槽位 ' + pos + ' 第 ' + (j + 1) + ' 格', home: home, probe: pos, hl: hlAt(pos, j, 'active'), seq: '探测槽位：' + seqTxt }));
              return;
            }
            push(steps, [23], '槽位 ' + pos + ' 第 ' + (j + 1) + ' 格是 ' + cell.v + ' ≠ ' + x + '，继续扫描本桶',
              snap({ title: T, sub: cell.v + ' ≠ ' + x + '，继续', home: home, probe: pos, hl: hlAt(pos, j, 'compare'), seq: '探测槽位：' + seqTxt }));
          }
          if (!hasEmpty) {
            push(steps, [24], '槽位 ' + pos + ' 的 ' + b + ' 个格子都不是空位且都不含 ' + x + '，继续探测下一个槽位',
              snap({ title: T, sub: '槽位 ' + pos + ' 桶满，继续探测', home: home, probe: pos, seq: '探测槽位：' + seqTxt }));
          }
        }
        push(steps, [25], '绕完所有槽位也没有找到 ' + x + '，查找失败',
          snap({ title: T, sub: '未找到' }));
      }

      /* ---------------- 删除 ---------------- */
      function del(x) {
        var home = mod(x, m);
        var T = '删除 ' + x + '：h(' + x + ') = ' + x + ' mod ' + m + ' = ' + home;
        if (!st.n) {
          push(steps, [27], '表为空，无法删除 ' + x, snap({ title: T, sub: '空表，删除失败' }));
          return;
        }
        push(steps, [27, 30], '开始删除 ' + x + '：哈希值 h(' + x + ') = ' + home + '，按与查找完全相同的探测顺序定位',
          snap({ title: T, sub: '第 1 次探测 → 槽位 ' + home, home: home, probe: home, seq: '探测槽位：' + home }));
        var seqTxt = '' + home;
        for (var i = 0; i < m; i++) {
          var pos = mod(home + i, m);
          if (i > 0) {
            seqTxt += ' → ' + pos;
            push(steps, [30], '第 ' + (i + 1) + ' 次探测：pos = (' + home + ' + ' + i + ') mod ' + m + ' = ' + pos,
              snap({ title: T, sub: '第 ' + (i + 1) + ' 次探测 → 槽位 ' + pos, home: home, probe: pos, seq: '探测槽位：' + seqTxt }));
          }
          var list = st.slots[pos];
          var hitIdx = -1, emptyIdx = -1;
          for (var j = 0; j < b; j++) {
            var cell = list[j];
            if (!cell) {
              if (emptyIdx < 0) { emptyIdx = j; }
              continue;
            }
            if (cell.tomb) {
              push(steps, [31], '槽位 ' + pos + ' 第 ' + (j + 1) + ' 格是墓碑：删除时的停止条件与查找一致，墓碑不能终止探测，继续扫描',
                snap({ title: T, sub: '墓碑：继续扫描', home: home, probe: pos, hl: hlAt(pos, j, 'dead'), seq: '探测槽位：' + seqTxt }));
              continue;
            }
            if (cell.v === x) { hitIdx = j; break; }
            push(steps, [31], '槽位 ' + pos + ' 第 ' + (j + 1) + ' 格是 ' + cell.v + ' ≠ ' + x + '，继续扫描本桶',
              snap({ title: T, sub: cell.v + ' ≠ ' + x + '，继续', home: home, probe: pos, hl: hlAt(pos, j, 'compare'), seq: '探测槽位：' + seqTxt }));
          }
          if (hitIdx >= 0) {
            list[hitIdx].tomb = true;
            st.n--;
            push(steps, [33], '在槽位 ' + pos + ' 的第 ' + (hitIdx + 1) + ' 格找到 ' + x + '：把它标记为墓碑 ✝，而不是清空 —— ' +
              '一旦真空出来，后面槽位里那些「因为本桶满了才溢出过去」的元素就再也查不到了',
              snap({ title: T, sub: '打上墓碑标记 ✝', home: home, probe: pos, hl: hlAt(pos, hitIdx, 'dead'), seq: '探测槽位：' + seqTxt }));
            push(steps, [33], '删除完成：n = ' + st.n + '，该格今后可以被插入操作复用（firstTomb）',
              snap({ title: T, sub: '删除成功（墓碑格可被复用）' }));
            return;
          }
          if (emptyIdx >= 0) {
            push(steps, [32], '槽位 ' + pos + ' 的第 ' + (emptyIdx + 1) + ' 格是空的，说明 ' + x + ' 不在表中，删除失败',
              snap({ title: T, sub: '桶内有空位 → 未找到', home: home, probe: pos, hl: hlAt(pos, emptyIdx, 'compare'), seq: '探测槽位：' + seqTxt }));
            return;
          }
          push(steps, [34], '槽位 ' + pos + ' 的桶里没有空位且不含 ' + x + '，继续探测下一个槽位',
            snap({ title: T, sub: '桶满，继续探测', home: home, probe: pos, seq: '探测槽位：' + seqTxt }));
        }
        push(steps, [32], '绕完所有槽位也没有找到 ' + x + '，删除失败',
          snap({ title: T, sub: '未找到，删除失败' }));
      }

      var act = (a && a.key) || 'build';
      if (act === 'build') {
        var ks = DSV.nums(v.init, 10);
        if (!ks.length) {
          return { steps: [msgStep('初始序列为空，请输入逗号分隔的整数序列（例如 5,16,27,38）来建表。')], state: st };
        }
        st = { m: m, b: b, slots: [], n: 0, lf: 0.8 };
        for (var t2 = 0; t2 < m; t2++) { st.slots.push([]); }
        push(steps, [0, 1], '开始按序列 [' + ks.join(', ') + '] 建表：' + m + ' 个槽位，每个槽位是容量 b = ' + b +
          ' 的小桶；冲突先填同槽位的桶，桶满才线性探测下一槽；删除时打墓碑 ✝ 而不是真空出格子',
          snap({ title: '建表：m = ' + m + '，b = ' + b + '，序列 ' + ks.join(', '), sub: '准备插入第 1 个关键字' }));
        for (var t = 0; t < ks.length; t++) {
          ins(ks[t], '建表第 ' + (t + 1) + '/' + ks.length + ' 步 · ');
        }
        push(steps, [14], '建表完成！共 ' + st.n + ' 个元素，装填因子 α = ' + fmt2(st.n / (m * b)),
          snap({ title: '建表完成：α = ' + fmt2(st.n / (m * b)), sub: '可以继续插入 / 查找 / 删除' }));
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
      if (s.seq) { kr.html('__sq', S.text(500, 130, s.seq, 'vs')); }

      var slots = s.slots || [], m = slots.length, b = s.b || 2;
      var avail = 940, sw = avail / Math.max(1, m);
      var innerGap = 4, innerPad = 6;
      var cw = Math.max(14, (sw - innerPad * 2 - innerGap * (b - 1)) / b);
      var x0 = (1000 - sw * m) / 2;
      var y = 300, H = 48;
      for (var i = 0; i < m; i++) {
        var list = slots[i] || [];
        var total = cw * b + innerGap * (b - 1);
        var sx = -total / 2;
        var inner = '<rect class="frame dash" x="' + (-sw / 2 + 2) + '" y="' + (-H / 2 - 8) + '" width="' + (sw - 4) +
          '" height="' + (H + 16) + '" rx="6"/>' +
          S.text(0, -H / 2 - 22, String(i), 'idx-txt') +
          S.text(0, -H / 2 - 36, (s.home === i ? '▲家' : ''), 'ptr') +
          S.text(0, H / 2 + 24, (s.probe === i ? '▼探测' : ''), 'ptr ptr-t');
        for (var j = 0; j < b; j++) {
          var it = list[j] || {};
          var val = it.tomb ? '✝' : (it.used ? String(it.v) : '·');
          var cc = it.tomb ? 'dead' : (it.used ? (it.cls || 'done') : '');
          if (it.cls) { cc = it.cls; }
          inner += '<rect class="cell ' + cc + '" x="' + sx + '" y="' + (-H / 2 + 5) +
            '" width="' + cw + '" height="' + (H - 10) + '" rx="3"/>' +
            S.text(sx + cw / 2, 0, val, (it.used && !it.tomb) ? 'cell-txt' : 'idx-txt');
          sx += cw + innerGap;
        }
        kr.g('s' + i, 'translate(' + (x0 + i * sw + sw / 2) + ',' + y + ')', 'k', inner);
      }
      if (s.warn) { kr.html('__w', S.text(500, 448, s.warn, 'vwarn')); }
      kr.html('__lg', S.text(500, 490, '虚线框=一个槽位（内含 ' + b + ' 格小桶）　· 空位　✝ 墓碑（探测不可中断）　金色=命中　蓝色=正在比较　红色=刚写入', 'vs'));
      kr.end();
    }
  });

})();
