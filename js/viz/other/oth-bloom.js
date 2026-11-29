/* ============================================================
   其他 · 布隆过滤器（oth-bloom）
   自原 js/viz-other.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.other;
  var push = H.push, drawRow = H.drawRow;

  DSV.register({
    id: 'oth-bloom', name: '布隆过滤器', category: '其他',
    desc: '用 m 位的位数组 + k 个哈希函数表示集合：插入 x 时把 k(x) 个位置置 1；查询 y 时若 k(y) 位不全为 1 则「一定不在」，全为 1 则「可能在」——有一定概率误报（假阳性），但绝不会漏报。插入 O(k)，查询 O(k)，空间 O(m)。',
    viewBox: '0 0 1000 600',
    code: [
      'BloomFilter(m):',
      '  bits[0..m-1] = 0',
      'insert(x):',
      '  for h in {h1,h2,h3}: bits[h(x)] = 1',
      'query(x):',
      '  for h in {h1,h2,h3}:',
      '    if bits[h(x)] == 0: return 一定不在',
      '  return 可能在（有误报概率）'
    ],
    inputs: [
      { key: 'm', label: '位数组长度 m', def: '11', hint: '整数，例如 11' },
      { key: 'words', label: '建过滤器时自动插入的元素（逗号分隔）', def: 'apple,banana,cat', hint: '留空则只建空过滤器' }
    ],
    actions: [
      { key: 'build', label: '初始化空过滤器', primary: true },
      { key: 'insert', label: '插入元素', arg: { label: '元素', def: 'apple' } },
      { key: 'query', label: '查询元素', arg: { label: '元素', def: 'banana' } }
    ],
    samples: [
      { label: '示例：m=11', values: { m: '11' } },
      { label: '示例：m=7', values: { m: '7' } },
      { label: '示例：m=15', values: { m: '15' } }
    ],
    random: function () {
      return { m: String(DSV.ri(7, 15)) };
    },
    run: function (v, action, state) {
      var st = [];
      var key = (action && action.key) || 'build';
      var m = Math.floor(Number(v.m));
      if (!isFinite(m) || m < 3) { m = 11; }
      m = Math.min(m, 16);
      /* 三个固定哈希函数（便于手算演示） */
      function hsum(w) { var s = 0; for (var k = 0; k < w.length; k++) { s += w.charCodeAt(k); } return s; }
      function h1(w) { return hsum(w) % m; }
      function h2(w) { return (hsum(w) + 17 * w.length) % m; }
      function h3(w) { return (hsum(w) * 13 + w.length * w.length) % m; }
      function snapIt(hl, sub, warn) {
        var cells = [];
        for (var i = 0; i < state.m; i++) {
          cells.push({ v: state.bits[i] ? '1' : '0', m: String(i), cls: hl.indexOf(i) >= 0 ? (hl[hl.length - 1] === i ? 'active' : 'compare') : (state.bits[i] ? 'done' : '') });
        }
        return {
          title: '布隆过滤器（m = ' + state.m + ' 位，3 个哈希函数）',
          sub: sub || '', warn: warn || '',
          m: state.m, bits: state.bits.slice(), cells: cells,
          list: state.list.slice()
        };
      }

      /* ---------- 初始化（顺带自动插入默认演示元素） ---------- */
      if (key === 'build') {
        state = { m: m, bits: [], list: [] };
        for (var i = 0; i < m; i++) { state.bits.push(0); }
        push(st, [0, 1], '初始化：位数组 bits[0..' + (m - 1) + '] 全部清零。三个哈希函数（手算演示版）：' +
          'h1(x)=Σcode mod m，h2(x)=(Σcode+17·len) mod m，h3(x)=(Σcode·13+len²) mod m',
          snapIt([], '空过滤器就绪'));
        /* 自动插入演示元素 */
        var ws = String(v.words || '').split(/[,，;；\s]+/).filter(Boolean).slice(0, 4);
        for (var wi = 0; wi < ws.length; wi++) {
          var wx = ws[wi];
          var wp1 = h1(wx), wp2 = h2(wx), wp3 = h3(wx);
          push(st, [2], '自动插入 "' + wx + '"：三个哈希位置 h1=' + wp1 + '，h2=' + wp2 + '，h3=' + wp3,
            snapIt([], '自动插入 "' + wx + '"'));
          state.bits[wp1] = 1;
          push(st, [3], 'h1("' + wx + '") = ' + wp1 + '：把 bits[' + wp1 + '] 置 1', snapIt([wp1], '置位 bits[' + wp1 + ']'));
          state.bits[wp2] = 1;
          push(st, [3], 'h2("' + wx + '") = ' + wp2 + '：把 bits[' + wp2 + '] 置 1', snapIt([wp1, wp2], '置位 bits[' + wp2 + ']'));
          state.bits[wp3] = 1;
          push(st, [3], 'h3("' + wx + '") = ' + wp3 + '：把 bits[' + wp3 + '] 置 1。"' + wx + '" 插入完成',
            snapIt([wp1, wp2, wp3], '"' + wx + '" 插入完成'));
          if (state.list.indexOf(wx) < 0) { state.list.push(wx); }
        }
        return { steps: st, state: DSV.clone(state) };
      }

      if (!state || !state.bits) {
        push(st, [0], '还没有初始化：请先点「初始化空过滤器」', snapIt([], '请先初始化'));
        return { steps: st, state: state || null };
      }
      state = { m: state.m, bits: state.bits.slice(), list: state.list.slice() };

      /* ---------- 插入 ---------- */
      if (key === 'insert') {
        var x = String((action && action.arg) || '').trim();
        if (!x) {
          push(st, [2], '请在参数框里填要插入的元素，例如 apple', snapIt([], '元素为空'));
          return { steps: st, state: state };
        }
        var p1 = h1(x), p2 = h2(x), p3 = h3(x);
        push(st, [2], '插入元素 "' + x + '"：分别计算三个哈希位置 h1=' + p1 + '，h2=' + p2 + '，h3=' + p3,
          snapIt([], '插入 "' + x + '"'));
        state.bits[p1] = 1;
        push(st, [3], 'h1("' + x + '") = ' + p1 + '：把 bits[' + p1 + '] 置 1', snapIt([p1], '置位 bits[' + p1 + ']'));
        state.bits[p2] = 1;
        push(st, [3], 'h2("' + x + '") = ' + p2 + '：把 bits[' + p2 + '] 置 1', snapIt([p1, p2], '置位 bits[' + p2 + ']'));
        state.bits[p3] = 1;
        push(st, [3], 'h3("' + x + '") = ' + p3 + '：把 bits[' + p3 + '] 置 1。插入完成（不存储元素本身）',
          snapIt([p1, p2, p3], '"' + x + '" 插入完成'));
        if (state.list.indexOf(x) < 0) { state.list.push(x); }
        return { steps: st, state: state };
      }

      /* ---------- 查询 ---------- */
      var y = String((action && action.arg) || '').trim();
      if (!y) {
        push(st, [5], '请在参数框里填要查询的元素，例如 banana', snapIt([], '元素为空'));
        return { steps: st, state: state };
      }
      var q1 = h1(y), q2 = h2(y), q3 = h3(y);
      push(st, [5], '查询元素 "' + y + '"：三个哈希位置分别是 h1=' + q1 + '，h2=' + q2 + '，h3=' + q3,
        snapIt([], '查询 "' + y + '"'));
      if (!state.bits[q1]) {
        push(st, [6, 7], 'bits[' + q1 + '] = 0：只要有一个哈希位是 0，元素一定不在集合中（绝无误判）',
          snapIt([q1], '"' + y + '" 一定不在'));
      } else if (!state.bits[q2]) {
        push(st, [6, 7], 'bits[' + q1 + '] = 1 但 bits[' + q2 + '] = 0：元素一定不在集合中',
          snapIt([q1, q2], '"' + y + '" 一定不在'));
      } else if (!state.bits[q3]) {
        push(st, [6, 7], 'bits[' + q1 + ']、bits[' + q2 + '] 都是 1，但 bits[' + q3 + '] = 0：元素一定不在集合中',
          snapIt([q1, q2, q3], '"' + y + '" 一定不在'));
      } else if (state.list.indexOf(y) >= 0) {
        push(st, [7], '三个位 bits[' + q1 + ']、bits[' + q2 + ']、bits[' + q3 + '] 全为 1，而且 "' + y + '" 确实是插入过的元素：在集合中',
          snapIt([q1, q2, q3], '"' + y + '" 在集合中'));
      } else {
        var s2 = snapIt([q1, q2, q3], '"' + y + '" 未插入过但查询通过');
        s2.warn = '误报（假阳性）！"' + y + '" 从未插入，却因为三个位恰好被别的元素置 1，被判为「可能在」';
        push(st, [7], '三个位 bits[' + q1 + ']、bits[' + q2 + ']、bits[' + q3 + '] 全为 1，但 "' + y +
          '" 从未插入过——这就是布隆过滤器的假阳性：它只会误报、不会漏报。位数越少误报率越高。', s2);
      }
      return { steps: st, state: state };
    },
    render: function (kr, s) {
      kr.html('__t', S.text(500, 26, s ? s.title : '布隆过滤器', 'vt'));
      if (!s || !s.bits) {
        kr.html('__e', S.text(500, 300, '点击「初始化空过滤器」建立位数组，再插入 / 查询元素', 'vs'));
        kr.end();
        return;
      }
      kr.html('__st', S.text(500, 48, s.sub, 'vs'));
      drawRow(kr, '__bits', '位数组 bits（格子下方是位下标）', s.cells, 200, { cw: 56 });
      kr.html('__f1', S.text(500, 300, 'h1(x)=Σcode(x) mod m　·　h2(x)=(Σcode+17·len) mod m　·　h3(x)=(Σcode·13+len²) mod m', 'vs'));
      kr.html('__lt', S.text(500, 340, '已插入的元素（布隆过滤器本身并不存储它们）', 'vs'));
      kr.html('__ll', S.text(500, 366, s.list.length ? s.list.join('，') : '（空）', 'vs'));
      kr.end();
    }
  });

})();
