/* ============================================================
   其他 · 树状数组（Fenwick）（oth-fenwick）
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
    id: 'oth-fenwick', name: '树状数组（Fenwick）', category: '其他',
    desc: '用长度 n+1 的数组 tree[] 维护前缀和：位置 i 管辖的长度为 lowbit(i)=i&(-i) 个元素。前缀和查询沿 i -= lowbit(i) 上跳累加；点更新沿 i += lowbit(i) 一路更新。两个操作都只跳 O(log n) 步，空间 O(n)。',
    viewBox: '0 0 1000 600',
    code: [
      'lowbit(i) = i & (-i)',
      'prefixSum(k):',
      '  s = 0; i = k',
      '  while i > 0:',
      '    s += tree[i]; i -= lowbit(i)',
      '  return s',
      'add(pos, delta):',
      '  i = pos',
      '  while i <= n:',
      '    tree[i] += delta; i += lowbit(i)'
    ],
    inputs: [
      { key: 'vals', label: '数组 a', def: '1,7,3,9,4,2,8,5', hint: '逗号分隔，例如 1,7,3,9,4,2,8,5（最多 12 个）' }
    ],
    actions: [
      { key: 'build', label: '建树', primary: true },
      { key: 'query', label: '前缀和查询', arg: { label: 'k', def: '5' } },
      { key: 'update', label: '点更新', arg: { label: '位置, 增量', def: '3,4' } }
    ],
    samples: [
      { label: '示例：8 元素', values: { vals: '1,7,3,9,4,2,8,5' } },
      { label: '示例：6 元素', values: { vals: '2,4,6,8,10,12' } },
      { label: '示例：5 元素', values: { vals: '5,2,7,1,9' } }
    ],
    random: function () {
      var n = DSV.ri(6, 10);
      return { vals: DSV.randArr(n, 1, 15).join(',') };
    },
    run: function (v, action, state) {
      var st = [];
      var key = (action && action.key) || 'build';
      var a = DSV.nums(v.vals, 12);
      if (a.length < 1) { a = [1, 7, 3, 9, 4, 2, 8, 5]; }
      var n = a.length;
      function lowbit(i) { return i & (-i); }
      function snapIt(path, info, warn) {
        var cells = [];
        for (var i = 1; i <= state.n; i++) {
          cells.push({ v: String(state.tree[i]), m: String(i), cls: path.indexOf(i) >= 0 ? path[path.length - 1] === i ? 'active' : 'compare' : '' });
        }
        return {
          title: '树状数组 Fenwick（前缀和）',
          sub: info || '', warn: warn || '',
          n: state.n, tree: state.tree.slice(), path: path.slice(),
          a: state.a.slice(), cells: cells
        };
      }

      /* ---------- 建树 ---------- */
      if (key === 'build') {
        state = { n: n, a: a.slice(), tree: [] };
        for (var i = 0; i <= n; i++) { state.tree.push(0); }
        push(st, [0], '开始建树：数组 a = [' + a.join(', ') + ']，共 ' + n + ' 个元素。先把 tree[1..' + n + '] 全部置 0',
          snapIt([], '初始化 tree 全 0'));
        for (i = 1; i <= n; i++) { state.tree[i] = state.a[i - 1]; }
        push(st, [7], '先把 tree[i] 初始化为 a[i-1]（第 i 个元素）', snapIt([], 'tree[i] = a[i-1]'));
        for (i = 1; i <= n; i++) {
          var j = i + lowbit(i);
          if (j <= n) {
            state.tree[j] += state.tree[i];
            push(st, [7, 8], 'i = ' + i + '：lowbit(' + i + ') = ' + lowbit(i) +
              '，于是 tree[' + i + '] += 兄弟链上的下一格 tree[' + j + ']，tree[' + j + '] = ' + state.tree[j],
              snapIt([i, j], '线性建树：传播到 tree[' + j + ']'));
          }
        }
        push(st, [8], '建树完成。tree[i] 管辖的区间长度 = lowbit(i)。查询与更新都沿 lowbit 跳跃，O(log n)',
          snapIt([], '建树完成'));
        return { steps: st, state: DSV.clone(state) };
      }

      if (!state || !state.tree) {
        push(st, [0], '还没有树：请先点「建树」', snapIt([], '请先建树'));
        return { steps: st, state: state || null };
      }
      state = { n: state.n, a: state.a.slice(), tree: state.tree.slice() };

      /* ---------- 前缀和查询 ---------- */
      if (key === 'query') {
        var k = Number((action && action.arg) || '');
        if (!isFinite(k) || k < 1) {
          push(st, [2], '请在参数框里填要查询的前缀长度 k（1~' + state.n + '）', snapIt([], '参数不足'));
          return { steps: st, state: state };
        }
        k = Math.min(k, state.n);
        var s = 0;
        push(st, [2, 3], '求前缀和 a[1..' + k + ']：从 i = ' + k + ' 出发，沿 i -= lowbit(i) 跳跃累加',
          snapIt([], '前缀和查询 k=' + k));
        var i2 = k;
        while (i2 > 0) {
          s += state.tree[i2];
          push(st, [4, 5], 'i = ' + i2 + '：累加 tree[' + i2 + '] = ' + state.tree[i2] +
            '，当前和 = ' + s + '；再 i -= lowbit(' + i2 + ') = -' + lowbit(i2) + '，跳到 ' + (i2 - lowbit(i2)),
            snapIt([i2], 'i -= lowbit(' + i2 + ')'));
          i2 -= lowbit(i2);
        }
        push(st, [5], 'i 跳到 0，累加结束：a[1..' + k + '] 的前缀和 = ' + s + '。共跳 ' +
          k.toString(2).length + ' 步，O(log n)', snapIt([], '前缀和 = ' + s));
        return { steps: st, state: state };
      }

      /* ---------- 点更新 ---------- */
      var uv = DSV.nums(action && action.arg, 2);
      if (uv.length < 2) {
        push(st, [6], '请在参数框里填「位置, 增量」，例如 3,4', snapIt([], '参数不足'));
        return { steps: st, state: state };
      }
      var pos = uv[0], delta = uv[1];
      if (pos < 1 || pos > state.n) {
        push(st, [6], '位置 ' + pos + ' 超出范围 1~' + state.n, snapIt([], '位置越界'));
        return { steps: st, state: state };
      }
      state.a[pos - 1] += delta;
      push(st, [6, 7], '点更新：a[' + pos + '] += ' + delta + '。从 i = ' + pos +
        ' 出发，沿 i += lowbit(i) 把增量传递到所有管辖它的格子', snapIt([], 'add(' + pos + ', ' + delta + ')'));
      var i3 = pos;
      while (i3 <= state.n) {
        state.tree[i3] += delta;
        push(st, [8, 9], 'i = ' + i3 + '：tree[' + i3 + '] += ' + delta + '，变为 ' + state.tree[i3] +
          '；再 i += lowbit(' + i3 + ') = +' + lowbit(i3) + '，跳到 ' + (i3 + lowbit(i3)),
          snapIt([i3], 'tree[' + i3 + '] += ' + delta));
        i3 += lowbit(i3);
      }
      push(st, [9], '更新结束：所有包含位置 ' + pos + ' 的 tree 格子都已加上 ' + delta + '。共 O(log n) 步',
        snapIt([], '更新完成'));
      return { steps: st, state: state };
    },
    render: function (kr, s) {
      kr.html('__t', S.text(500, 26, s ? s.title : '树状数组（Fenwick）', 'vt'));
      if (!s || !s.tree) {
        kr.html('__e', S.text(500, 300, '点击「建树」按数组 a 建立树状数组，再做前缀和查询 / 点更新', 'vs'));
        kr.end();
        return;
      }
      kr.html('__st', S.text(500, 48, s.sub + '　·　格子内=tree[i]，下方=下标 i', 'vs'));
      drawRow(kr, '__tr', 'tree 数组（1 下标）', s.cells, 220, { cw: 52 });
      var ac = [];
      for (var i = 0; i < s.n; i++) { ac.push({ v: String(s.a[i]), m: String(i + 1), cls: '' }); }
      drawRow(kr, '__aa', '原始数组 a', ac, 360, { cw: 52 });
      kr.html('__note', S.text(500, 470, '蓝色格 = 当前 lowbit 跳跃路径（查询 i -= lowbit(i)；更新 i += lowbit(i)）', 'vs'));
      kr.end();
    }
  });

})();
