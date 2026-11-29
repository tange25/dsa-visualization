/* ============================================================
   排序 · 计数排序（counting）
   自原 js/viz-sorting.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.sorting;
  var push = H.push, drawArr = H.drawArr, drawRow = H.drawRow;

  DSV.register({
    id: 'counting', name: '计数排序', category: '排序',
    desc: '非比较排序：统计每个值出现的次数，再用前缀和确定每个值的输出起始位置，最后稳定地回填。时间 O(n+k)，适合值域较小的整数。',
    code: [
      'countingSort(A, k):',
      '  C[0..k-1] = 0',
      '  for x in A: C[x] = C[x] + 1',
      '  for i = 1 to k-1: C[i] = C[i] + C[i-1]',
      '  for j = n-1 downto 0:',
      '    B[ C[A[j]] - 1 ] = A[j]',
      '    C[A[j]] = C[A[j]] - 1',
      '  return B'
    ],
    viewBox: '0 0 1000 660',
    inputs: [{ key: 'arr', label: '数组（0-9）', def: '4,2,2,8,3,3,1,5,7,0,6,5', hint: '0-9 的整数' }],
    samples: [
      { label: '示例：含重复值', values: { arr: '4,2,2,8,3,3,1,5,7,0,6,5' } },
      { label: '示例：全相同', values: { arr: '3,3,3,3,3' } }
    ],
    random: function () { return { arr: DSV.randArr(DSV.ri(10, 16), 0, 9).join(',') }; },
    run: function (v) {
      var a = DSV.nums(v.arr, 24), n = a.length;
      if (!n) { return []; }
      var K = 10, st = [], C = [], i;
      for (i = 0; i < K; i++) { C.push(0); }
      var B = [];
      for (i = 0; i < n; i++) { B.push(null); }
      function sn(sub, hc, hb) {
        hc = hc || {};
        return {
          a: a.slice(), c: (function () { var o = []; for (var t = 0; t < n; t++) { o[t] = (hc.i === t) ? 'active' : ''; } return o; })(),
          idx: (hc.i != null && hc.i >= 0) ? [{ i: hc.i, t: '扫描' }] : [], title: '计数排序（值域 0…9）', sub: sub || '',
          C: C.map(function (x, ci) { return { v: x, cls: (hc.c === ci) ? 'active' : 'done', m: String(ci) }; }),
          B: B.map(function (x, bi) { return { v: (x === null ? '' : x), cls: (hb != null && hb === bi) ? 'swap' : (x !== null ? 'done' : '') }; })
        };
      }
      push(st, [0, 1], '开始计数排序：n = ' + n + '，值域 0…9，计数数组 C 全置 0', sn('初始化'));
      for (i = 0; i < n; i++) {
        C[a[i]]++;
        push(st, [3], '统计 A[' + i + '] = ' + a[i] + '，C[' + a[i] + '] 变为 ' + C[a[i]], sn('统计第 ' + (i + 1) + ' 个元素', { i: i, c: a[i] }));
      }
      push(st, [4], '统计结束，C = [' + C.join(', ') + ']', sn('频次统计完成'));
      for (i = 1; i < K; i++) {
        C[i] = C[i] + C[i - 1];
        push(st, [4], '前缀和：C[' + i + '] += C[' + (i - 1) + '] → ' + C[i] + '（表示 ≤ ' + i + ' 的元素共 ' + C[i] + ' 个）', sn('累加前缀和', { c: i }));
      }
      push(st, [4], 'C 变为前缀和数组 [' + C.join(', ') + ']，C[v]-1 即值 v 的最后一个输出位置', sn('前缀和完成'));
      for (var j = n - 1; j >= 0; j--) {
        var val = a[j], pos = C[val] - 1;
        B[pos] = val; C[val]--;
        push(st, [6, 7], '从后往前取 A[' + j + ']=' + val + '：写入 B[' + pos + ']，然后 C[' + val + '] 减 1 → ' + C[val] + '（保证稳定性）',
          sn('回填 A[' + j + ']', { i: j, c: val }, pos));
      }
      push(st, [8], '排序完成：' + B.join(', '), sn('全部就位', null, -1));
      return st;
    },
    render: function (kr, s) {
      if (!s) { return; }
      drawArr(kr, { a: s.a, c: s.c, idx: s.idx, title: s.title, sub: s.sub }, { baseY: 250, topY: 70, cw: 40 });
      drawRow(kr, '__C', '计数数组 C（下标 = 值）', s.C, 368, { cw: 52 });
      drawRow(kr, '__B', '输出数组 B', s.B, 490, { cw: 52 });
    }
  });

})();
