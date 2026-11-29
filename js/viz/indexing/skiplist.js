/* ============================================================
   索引结构 · 跳表（skiplist）
   自原 js/viz-indexing1.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.indexing;
  var push = H.push, one = H.one, link = H.link;

  /* ---------------- 本主题私有助手 ---------------- */
  var MAXL = 4;                 // 最多 4 层：第 0 层 … 第 3 层

  var SK_CODE = [
    '// 跳表：第 0 层是完整有序链表，上面各层是按 1/2 概率提升出来的索引层',
    'search(x):',
    '  cur = head                               // 从头结点的最高层出发',
    '  for lvl = 最高层 downto 0:',
    '    while cur 在本层的下一个结点存在 and 其值 < x:',
    '      cur = cur.next[lvl]                  // 在当前层向右前进',
    '    记录本层最后一个 < x 的结点 update[lvl]; 下降一层',
    '  t = cur.next[0]',
    '  return t != null and t.val == x          // 在第 0 层判断是否命中',
    '',
    'insert(x):',
    '  先按 search 的方式走一遍，记录每层最后经过的结点 update[]',
    '  lvl = 投币结果（连续正面则层数 +1，最多 MAXL 层）',
    '  把 x 插到 update 之后，并接入第 0 … lvl-1 层',
    '',
    'delete(x):',
    '  同样先记录 update[]',
    '  若第 0 层下一个结点的值 == x，就在它出现的每一层断开链接'
  ];

  var KL = { loop: 3, cmp: 4, right: 5, down: 6, chk: 8, ins: [11], coin: 12, link: 13, del: [16], unlink: 17 };

  function slState() { return { keys: [], next: 1 }; }

  function lvOf(v) {
    var s = Math.imul((v | 0) ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
    s ^= s >>> 15; s = Math.imul(s, 0x2545f491) >>> 0; s ^= s >>> 13;
    var lv = 1;
    while (lv < MAXL && (s & 1) === 1) { lv++; s = s >>> 1; }
    return lv;
  }

  function slSnap(st, hl, cur, title, sub, hlE) {
    return { keys: DSV.clone(st.keys), hl: hl || {}, hlE: hlE || {}, cur: cur || null, title: title || '', sub: sub || '' };
  }

  function slHL(keys, cur, lv, cmp, cmpCls) {
    var hl = {}, i;
    for (i = 0; i < keys.length; i++) {
      if (i < cur && keys[i].lv > lv) { hl[keys[i].id] = 'path'; }
    }
    if (cur >= 0 && keys[cur]) { hl[keys[cur].id] = 'active'; }
    if (cmp) { hl[cmp.id] = cmpCls || 'compare'; }
    return hl;
  }

  function nodeName(keys, i) { return i < 0 ? '头结点' : (keys[i] ? keys[i].v : '空'); }

  function slSearch(st, steps, x, tag, L, needUpd) {
    var keys = st.keys, cur = -1, lv, j, upd = [];
    for (lv = MAXL - 1; lv >= 0; lv--) {
      /* 本层右侧没有任何结点时直接跳过，不必产生无意义的步骤 */
      var scan = false;
      for (j = cur + 1; j < keys.length; j++) { if (keys[j].lv > lv) { scan = true; break; } }
      if (scan) {
        push(steps, [L.loop], '进入第 ' + lv + ' 层，从 ' + nodeName(keys, cur) + ' 开始向右扫描（本层只含层数 > ' + lv + ' 的结点）',
          slSnap(st, slHL(keys, cur, lv, null), { i: cur, lv: lv }, tag, '第 ' + lv + ' 层'));
      }
      j = cur + 1;
      while (j < keys.length) {
        if (keys[j].lv <= lv) { j++; continue; }        // 该结点不在本层，指针直接跨过
        var less = keys[j].v < x;
        push(steps, [L.cmp, L.right], '第 ' + lv + ' 层：比较下一个结点 ' + keys[j].v + ' 与目标 ' + x + '：' +
          (less ? keys[j].v + ' < ' + x + '，继续向右前进' : keys[j].v + ' ≥ ' + x + '，本层不能再向右（停止）'),
          slSnap(st, slHL(keys, cur, lv, keys[j]), { i: cur, lv: lv }, tag, '第 ' + lv + ' 层', less ? one('e' + lv + '_' + cur, 'hl') : {}));
        if (less) { cur = j; j++; } else { break; }
      }
      upd[lv] = cur;
      if (scan) {
        push(steps, [L.down], '第 ' + lv + ' 层扫描结束，最后一个小于 ' + x + ' 的结点是 ' + nodeName(keys, cur) +
          (lv > 0 ? '，下降到第 ' + (lv - 1) + ' 层' : '，已到最底层'),
          slSnap(st, slHL(keys, cur, lv, null), { i: cur, lv: lv }, tag, lv > 0 ? '下降到第 ' + (lv - 1) + ' 层' : '到达第 0 层'));
      }
    }
    var hit = -1;
    j = cur + 1;
    while (j < keys.length && keys[j].v < x) { j++; }
    if (j < keys.length && keys[j].v === x) { hit = j; }
    var hlf = slHL(keys, cur, 0, hit >= 0 ? keys[hit] : null, hit >= 0 ? 'active' : 'dead');
    push(steps, [L.chk], '在第 0 层检查下一个结点：' +
      (hit >= 0 ? '它的值等于 ' + x + '，查找命中！' : (j < keys.length ? '它的值是 ' + keys[j].v + ' ≠ ' + x + '，查找失败' : '已经到表尾，查找失败')),
      slSnap(st, hlf, { i: cur, lv: 0 }, tag, hit >= 0 ? '命中 ' + x : '未找到 ' + x));
    return { hit: hit, upd: needUpd ? upd : [] };
  }

  function slInsert(st, steps, x, tag, L) {
    var r = slSearch(st, steps, x, tag, L, true);
    if (r.hit >= 0) {
      push(steps, [L.ins[0]], '值 ' + x + ' 已经存在于跳表中，不重复插入', slSnap(st, one(st.keys[r.hit].id, 'active'), { i: r.hit, lv: 0 }, tag, '值 ' + x + ' 已存在'));
      return;
    }
    var lv = lvOf(x);
    push(steps, [L.coin], '投币决定层数：' + x + ' 一共 ' + lv + ' 层（出现在第 0 … ' + (lv - 1) + ' 层，每次提升的概率是 1/2）',
      slSnap(st, {}, { i: -1, lv: MAXL - 1 }, tag, '层数 = ' + lv));
    var node = { id: 'k' + st.next, v: x, lv: lv };
    st.next++;
    var pos = (r.upd[0] == null ? -1 : r.upd[0]) + 1;
    st.keys.splice(pos, 0, node);
    var hl = one(node.id, 'active');
    push(steps, [L.link], '把 ' + x + ' 插入到第 0 层的 ' + nodeName(st.keys, pos - 1) + ' 之后，并把它接入第 0 … ' + (lv - 1) + ' 层的链表',
      slSnap(st, hl, { i: pos, lv: 0 }, tag, '插入 ' + x + ' 完成'));
  }

  function slDelete(st, steps, x, tag, L) {
    var r = slSearch(st, steps, x, tag, L, true);
    if (r.hit < 0) {
      push(steps, [L.del[0]], '跳表中不存在 ' + x + '，删除结束', slSnap(st, {}, { i: -1, lv: 0 }, tag, '未找到 ' + x));
      return;
    }
    var hl = one(st.keys[r.hit].id, 'dead');
    push(steps, [L.unlink], '找到 ' + x + '：把它所在的每一层（第 0 … ' + (st.keys[r.hit].lv - 1) + ' 层）的链接断开，前驱直接指向它的后继',
      slSnap(st, hl, { i: r.hit, lv: 0 }, tag, '断开 ' + x + ' 的链接'));
    st.keys.splice(r.hit, 1);
    push(steps, [L.unlink], '删除完成：' + x + ' 已从跳表中移除', slSnap(st, {}, { i: -1, lv: 0 }, tag, '删除 ' + x + ' 完成'));
  }

  DSV.register({
    id: 'skiplist', name: '跳表', category: '索引结构',
    desc: '跳表在有序链表之上叠加多层稀疏索引：第 0 层保存所有元素，每个结点以 1/2 的概率逐层提升。查找时从最高层出发，在当前层向右比较、太大就下降一层，用「以空间换时间」把 O(n) 的链表查找变成平均 O(log n)，插入/删除同样平均 O(log n)，实现比平衡树简单。',
    code: SK_CODE,
    inputs: [{ key: 'init', label: '初始序列', def: '3,6,9,12,18,21,25', hint: '逗号分隔的整数' }],
    actions: [
      { key: 'build', label: '建表', primary: true },
      { key: 'insert', label: '插入', arg: { label: '值', def: '15' } },
      { key: 'find', label: '查找', arg: { label: '值', def: '12' } },
      { key: 'delete', label: '删除', arg: { label: '值', def: '12' } }
    ],
    samples: [
      { label: '示例：基础数据（6 个元素）', values: { init: '3,6,9,12,18,21' } },
      { label: '示例：较多元素（看索引层分布）', values: { init: '5,10,15,20,25,30,35,40' } },
      { label: '示例：查找不存在的元素', values: { init: '3,6,9,12,18,21' } }
    ],
    random: function () { return { init: DSV.uniq(DSV.randArr(DSV.ri(6, 9), 1, 99)).sort(function (a, b) { return a - b; }).join(',') }; },
    run: function (v, action, state) {
      var st = state || slState(), steps = [];
      var key = (action && action.key) || 'build';
      var arg = action && action.arg != null ? String(action.arg).trim() : '';
      var x, i, a;

      if (key === 'build') {
        a = DSV.nums(v.init, 10).sort(function (p, q) { return p - q; });
        a = DSV.uniq(a);
        st = slState();
        push(steps, [0], '开始建表：依次插入 ' + (a.length ? a.join(' → ') : '（空序列）'), slSnap(st, {}, { i: -1, lv: MAXL - 1 }, '跳表 · 建表', '初始序列：' + (a.join(', ') || '空')));
        if (!a.length) {
          push(steps, [0], '初始序列为空，跳表为空', slSnap(st, {}, null, '跳表', '空表'));
          return { steps: steps, state: st };
        }
        for (i = 0; i < a.length; i++) { slInsert(st, steps, a[i], '建表：插入 ' + a[i], KL); }
        push(steps, [0], '建表完成：第 0 层有全部 ' + a.length + ' 个元素，上面各层是稀疏索引',
          slSnap(st, {}, { i: -1, lv: MAXL - 1 }, '跳表 · 建表完成', '元素数 ' + a.length));
        return { steps: steps, state: st };
      }
      if (key === 'insert') {
        x = parseInt(arg, 10);
        if (!isFinite(x)) {
          push(steps, [10], '插入失败：请在「值」输入框中填写一个整数。', slSnap(st, {}, null, '跳表', '输入非法'));
          return { steps: steps, state: st };
        }
        slInsert(st, steps, x, '插入 ' + x, KL);
        return { steps: steps, state: st };
      }
      if (key === 'find' || key === 'search') {
        x = parseInt(arg, 10);
        if (!isFinite(x)) {
          push(steps, [1], '查找失败：请在「值」输入框中填写一个整数。', slSnap(st, {}, null, '跳表', '输入非法'));
          return { steps: steps, state: st };
        }
        slSearch(st, steps, x, '查找 ' + x, KL, false);
        return { steps: steps, state: st };
      }
      if (key === 'delete') {
        x = parseInt(arg, 10);
        if (!isFinite(x)) {
          push(steps, [15], '删除失败：请在「值」输入框中填写一个整数。', slSnap(st, {}, null, '跳表', '输入非法'));
          return { steps: steps, state: st };
        }
        slDelete(st, steps, x, '删除 ' + x, KL);
        return { steps: steps, state: st };
      }
      a = DSV.nums(v.init, 10).sort(function (p, q) { return p - q; });
      a = DSV.uniq(a);
      st = slState();
      push(steps, [0], '开始建表：依次插入 ' + a.join(' → '), slSnap(st, {}, { i: -1, lv: MAXL - 1 }, '跳表 · 建表', '初始序列：' + a.join(', ')));
      for (i = 0; i < a.length; i++) { slInsert(st, steps, a[i], '建表：插入 ' + a[i], KL); }
      push(steps, [0], '建表完成', slSnap(st, {}, { i: -1, lv: MAXL - 1 }, '跳表 · 建表完成', '元素数 ' + a.length));
      return { steps: steps, state: st };
    },
    render: function (kr, s) {
      if (!s) {
        kr.html('__empty', S.text(500, 250, '尚未开始：点击「建表」或「插入」开始演示。', 'vs'));
        kr.end();
        return;
      }
      var keys = s.keys || [], n = keys.length, i, lv;
      kr.html('__t', S.text(500, 24, s.title || '跳表', 'vt'));
      if (s.sub) { kr.html('__sub', S.text(500, 45, s.sub, 'vs')); }
      if (!n) {
        kr.html('__empty', S.text(500, 250, '（跳表为空：请点击「建表」或用「插入」添加元素）', 'vs'));
        kr.end();
        return;
      }
      var cols = n + 1;
      var cw = Math.min(64, Math.floor((1000 - 150) / cols));
      var x0 = 112, bw = cw - 16, bh = 30;
      function cx(ci) { return x0 + ci * cw + cw / 2; }
      function cy(l) { return 424 - l * 74; }

      for (lv = 0; lv < MAXL; lv++) { kr.html('__ln' + lv, S.textL(44, cy(lv), '第 ' + lv + ' 层', 'vs')); }

      /* 头结点塔（每一层都有一个格子）；「头结点」标签移到塔底下方，避免与搜索指针重叠 */
      var hIn = S.textL(-bw / 2, cy(0) + 26, '头结点', 'tag');
      for (lv = 0; lv < MAXL; lv++) {
        hIn += S.rect(-bw / 2, cy(lv) - bh / 2, bw, bh, 'cell') + S.text(0, cy(lv), '－∞', 'cell-txt');
        if (lv < MAXL - 1) { hIn += S.line(0, cy(lv) - bh / 2, 0, cy(lv + 1) + bh / 2, 'edge tree'); }
      }
      kr.g('__H', 'translate(' + cx(0) + ',0)', 'k', hIn);

      /* 每个元素的塔：第 0 … lv-1 层各一个格子，竖线相连 */
      for (i = 0; i < n; i++) {
        var k = keys[i], inner = '', cls = s.hl[k.id] || '';
        for (lv = 0; lv < k.lv; lv++) {
          inner += S.rect(-bw / 2, cy(lv) - bh / 2, bw, bh, 'cell ' + cls) + S.text(0, cy(lv), k.v, 'cell-txt');
          if (lv < k.lv - 1) { inner += S.line(0, cy(lv) - bh / 2, 0, cy(lv + 1) + bh / 2, 'edge tree'); }
        }
        kr.g('k_' + k.id, 'translate(' + cx(i + 1) + ',0)', 'k', inner);
      }

      /* 同层的水平指针：只连接该层实际存在的结点 */
      for (lv = 0; lv < MAXL; lv++) {
        var prevCol = 0, prevKey = -1, edges = '';
        for (i = 0; i < n; i++) {
          if (keys[i].lv <= lv) { continue; }
          var ecls = (s.hlE && s.hlE['e' + lv + '_' + prevKey]) || 'tree';
          edges += S.line(cx(prevCol) + bw / 2, cy(lv), cx(i + 1) - bw / 2, cy(lv), 'edge ' + ecls);
          prevCol = i + 1; prevKey = i;
        }
        kr.html('__se' + lv, edges);
      }

      /* 当前位置指针 */
      if (s.cur) {
        var ci = s.cur.i == null ? -1 : s.cur.i;
        var lvv = s.cur.lv == null ? 0 : s.cur.lv;
        kr.g('__cur', 'translate(' + cx(ci + 1) + ',' + (cy(lvv) - 26) + ')', 'k',
          S.text(0, 0, '▼', 'ptr') + S.text(0, -20, '当前', 'ptr'));
      }
      kr.html('__lg', S.text(500, 478, '查找 / 插入时从第 ' + (MAXL - 1) + ' 层开始：在本层向右比较，下一个结点 ≥ 目标就下降一层', 'vs'));
      kr.end();
    }
  });

})();
