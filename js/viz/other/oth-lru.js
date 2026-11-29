/* ============================================================
   其他 · LRU 缓存（oth-lru）
   自原 js/viz-other.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.other;
  var push = H.push;

  DSV.register({
    id: 'oth-lru', name: 'LRU 缓存', category: '其他',
    desc: 'LRU（最近最少使用）：缓存容量固定，访问时命中就把该 key 移到最前（head 侧），未命中就插入到最前；装满时把链表最后（最久未用）的 key 淘汰。用哈希表 O(1) 定位结点 + 双向链表 O(1) 移动/删除，单次访问均摊 O(1)。',
    viewBox: '0 0 1000 620',
    code: [
      'LRUCache(cap):',
      '  list = 空（head ↔ tail）',
      'get(key):',
      '  if 命中: 把结点移到最前(head)',
      '  else: 在最前插入新结点;',
      '        若超长: 删除尾部结点(淘汰)'
    ],
    inputs: [
      { key: 'cap', label: '缓存容量', def: '3', hint: '整数，例如 3' },
      { key: 'ops', label: '建缓存时自动执行的访问序列（空格分隔 key）', def: 'A B C D B A C', hint: '例如 A B C D B A；留空则只建空缓存' }
    ],
    actions: [
      { key: 'build', label: '建空缓存', primary: true },
      { key: 'access', label: '访问 key', arg: { label: 'key', def: 'A' } }
    ],
    samples: [
      { label: '示例：容量 3', values: { cap: '3' } },
      { label: '示例：容量 2', values: { cap: '2' } },
      { label: '示例：容量 4', values: { cap: '4' } }
    ],
    random: function () {
      return { cap: String(DSV.ri(2, 4)) };
    },
    run: function (v, action, state) {
      var st = [];
      var key = (action && action.key) || 'build';
      var cap = Math.floor(Number(v.cap));
      if (!isFinite(cap) || cap < 1) { cap = 3; }
      function snapIt(info, warn) {
        return {
          title: 'LRU 缓存（容量 ' + state.cap + '）',
          sub: info || '', warn: warn || '',
          cap: state.cap,
          order: state.order.slice(),      // 左=head 最近使用，右=tail 最久未用
          evicted: state.evicted,
          hits: state.hits, misses: state.misses
        };
      }

      function accessOne(k) {
        var idx = state.order.indexOf(k);
        if (idx >= 0) {
          state.order.splice(idx, 1);
          state.order.unshift(k);
          state.hits++;
          push(st, [2, 3], '访问 "' + k + '"：命中！它现在位于链表第 ' + (idx + 1) + ' 位（从最近端数）。' +
            '把它摘下来移到最前面 head 侧（最近刚用过）。当前缓存：' + state.order.join(' ↔ '),
            snapIt('命中 "' + k + '"，移到最前'));
        } else {
          state.misses++;
          state.order.unshift(k);
          var ev = '';
          if (state.order.length > state.cap) {
            ev = state.order.pop();
            state.evicted = ev;
            push(st, [4, 5], '访问 "' + k + '"：未命中，插入到链表最前。但容量已满（' + state.cap +
              ' 个），淘汰最久未用的尾部 "' + ev + '"（灰色标记）。当前缓存：' + state.order.join(' ↔ '),
              snapIt('未命中 "' + k + '"，淘汰 "' + ev + '"'));
          } else {
            push(st, [4], '访问 "' + k + '"：未命中，插入到链表最前（head）。容量还没满，不淘汰。当前缓存：' +
              state.order.join(' ↔ '), snapIt('未命中 "' + k + '"，直接插入'));
          }
        }
        push(st, [1], '统计：命中 ' + state.hits + ' 次，未命中 ' + state.misses + ' 次。哈希表负责 O(1) 定位结点，' +
          '双向链表负责 O(1) 移动 / 删除尾部', snapIt('命中 ' + state.hits + ' / 未命中 ' + state.misses));
      }

      /* ---------- 建空缓存（顺带自动执行演示访问序列） ---------- */
      if (key === 'build') {
        state = { cap: cap, order: [], evicted: '', hits: 0, misses: 0 };
        push(st, [0, 1], '建立一个容量为 ' + cap + ' 的空 LRU 缓存：双向链表为空，head 与 tail 都还没有结点。' +
          '左=最近使用（head），右=最久未用（tail）', snapIt('空缓存就绪'));
        var keys = String(v.ops || '').split(/[\s,，]+/).filter(Boolean).slice(0, 10);
        for (var oi = 0; oi < keys.length; oi++) {
          accessOne(keys[oi]);
        }
        return { steps: st, state: DSV.clone(state) };
      }

      if (!state || !state.order) {
        push(st, [0], '还没有建缓存：请先点「建空缓存」', snapIt('请先建缓存'));
        return { steps: st, state: state || null };
      }
      state = { cap: state.cap, order: state.order.slice(), evicted: state.evicted, hits: state.hits, misses: state.misses };

      /* ---------- 单次访问 ---------- */
      var k = String((action && action.arg) || '').trim();
      if (!k) {
        push(st, [2], '请在参数框里填要访问的 key，例如 A', snapIt('key 为空'));
        return { steps: st, state: state };
      }
      accessOne(k);
      return { steps: st, state: state };
    },
    render: function (kr, s) {
      kr.html('__t', S.text(500, 26, s ? s.title : 'LRU 缓存', 'vt'));
      if (!s || !s.order) {
        kr.html('__e', S.text(500, 300, '点击「建空缓存」，再用「访问 key」模拟缓存读写', 'vs'));
        kr.end();
        return;
      }
      kr.html('__st', S.text(500, 48, s.sub + '　·　左 = head（最近使用），右 = tail（最久未用）', 'vs'));
      var n = s.order.length;
      var cw = 76, gap = 26, total = n * cw + (n - 1) * gap;
      var x0 = (1000 - total) / 2, y = 250, i;
      kr.html('__hd', S.text(x0 + cw / 2, 190, 'head（最近使用）', 'vs'));
      kr.html('__tl', S.text(x0 + total - cw / 2, 190, 'tail（最久未用）', 'vs'));
      for (i = 0; i < n; i++) {
        var x = x0 + i * (cw + gap);
        kr.g('ln' + i, 'translate(' + (x + cw / 2) + ',' + y + ')', 'k nd compare',
          '<rect x="' + (-cw / 2) + '" y="-24" width="' + cw + '" height="48" rx="6"/>' +
          S.text(0, 0, s.order[i], 'cell-txt'));
        if (i < n - 1) {
          kr.html('ar' + i, S.line(x + cw / 2 + 6, y, x + cw + gap - cw / 2 - 6, y, 'edge',
            ' marker-end="url(#arrow)"'));
        }
      }
      if (!n) { kr.html('__emp', S.text(500, y, '（空）', 'vs')); }
      kr.html('__defs', S.arrowDefs());
      kr.html('__ev', S.text(500, 360, '最近淘汰：' + (s.evicted ? s.evicted : '（无）') +
        '　·　命中 ' + s.hits + ' 次 / 未命中 ' + s.misses + ' 次 / 容量 ' + s.cap, 'vs'));
      kr.end();
    }
  });

})();
