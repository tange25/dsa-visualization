/* ============================================================
   其他 · 稀疏表 RMQ（oth-sparse-table）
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
    id: 'oth-sparse-table', name: '稀疏表 RMQ', category: '其他',
    desc: '预处理：st[k][i] = 区间 a[i .. i+2ᵏ-1] 的最小值，用 st[k][i] = min(st[k-1][i], st[k-1][i+2ᵏ⁻¹]) 自底向上建表。查询 [l,r] 时取 k=floor(log2(长度))，用两个重叠块 min(st[k][l], st[k][r-2ᵏ+1]) 覆盖整个区间。建表 O(n log n)，查询 O(1)，空间 O(n log n)。',
    viewBox: '0 0 1000 700',
    code: [
      'build:',
      '  st[0][i] = a[i]',
      '  for k=1..floor(log n):',
      '    st[k][i] = min(st[k-1][i], st[k-1][i + 2^(k-1)])',
      'query(l, r):',
      '  k = floor(log2(r-l+1))',
      '  return min(st[k][l], st[k][r - 2^k + 1])'
    ],
    inputs: [
      { key: 'vals', label: '数组 a', def: '5,3,8,1,9,2,7,4', hint: '逗号分隔，例如 5,3,8,1,9,2,7,4（最多 10 个）' }
    ],
    actions: [
      { key: 'build', label: '建表', primary: true },
      { key: 'query', label: '区间查询 [l,r]', arg: { label: '[l, r]', def: '2,6' } }
    ],
    samples: [
      { label: '示例：8 元素', values: { vals: '5,3,8,1,9,2,7,4' } },
      { label: '示例：6 元素', values: { vals: '4,9,2,6,1,5' } },
      { label: '示例：5 元素', values: { vals: '10,3,6,2,8' } }
    ],
    random: function () {
      var n = DSV.ri(6, 10);
      return { vals: DSV.randArr(n, 1, 20).join(',') };
    },
    run: function (v, action, state) {
      var st = [];
      var key = (action && action.key) || 'build';
      var a = DSV.nums(v.vals, 10);
      if (a.length < 2) { a = [5, 3, 8, 1, 9, 2, 7, 4]; }
      function snapIt(hlCells, sub, ans) {
        var rows = [];
        for (var k = 0; k < state.rows.length; k++) {
          rows.push(state.rows[k].slice());
        }
        return {
          title: '稀疏表 RMQ（区间最小值）',
          sub: sub || '', warn: '',
          n: state.n, K: state.K, rows: rows,
          hl: hlCells || [], ans: ans == null ? '' : String(ans)
        };
      }

      /* ---------- 建表 ---------- */
      if (key === 'build') {
        state = { n: a.length, rows: [a.slice()] };
        state.K = Math.floor(Math.log(state.n) / Math.LN2);
        push(st, [1], '第 0 行（k=0）：长度 2⁰=1 的区间，st[0][i] = a[i] = [' + a.join(', ') + ']',
          snapIt([], '初始化第 0 行'));
        for (var k = 1; k <= state.K; k++) {
          var row = [], half = 1 << (k - 1), len = 1 << k;
          for (var i = 0; i + len <= state.n; i++) {
            row.push(Math.min(state.rows[k - 1][i], state.rows[k - 1][i + half]));
          }
          state.rows.push(row);
          push(st, [2, 3], '第 ' + k + ' 行（k=' + k + '）：区间长度 2^' + k + '=' + len +
            '，st[' + k + '][i] = min(st[' + (k - 1) + '][i], st[' + (k - 1) + '][i+' + half + ']) = [' +
            row.join(', ') + ']', snapIt([], '建第 ' + k + ' 行'));
        }
        push(st, [3], '建表完成：共 ' + (state.K + 1) + ' 行（k=0..' + state.K + '）。建表代价 O(n log n)。' +
          '之后任意区间查询都只需 O(1)', snapIt([], '建表完成'));
        return { steps: st, state: DSV.clone(state) };
      }

      if (!state || !state.rows) {
        push(st, [1], '还没有表：请先点「建表」', snapIt([], '请先建表'));
        return { steps: st, state: state || null };
      }
      state = { n: state.n, K: state.K, rows: state.rows.map(function (r) { return r.slice(); }) };

      /* ---------- 查询 ---------- */
      var lr = DSV.nums(action && action.arg, 2);
      if (lr.length < 2) {
        push(st, [5], '请在参数框里填查询区间 [l, r]，例如 2,6（0 下标）', snapIt([], '参数不足'));
        return { steps: st, state: state };
      }
      var L = lr[0], R = lr[1];
      if (L < 0) { L = 0; }
      if (R > state.n - 1) { R = state.n - 1; }
      if (L > R) { var tt = L; L = R; R = tt; }
      var len = R - L + 1;
      var k2 = Math.floor(Math.log(len) / Math.LN2);
      var block1 = state.rows[k2][L];
      var start2 = R - (1 << k2) + 1;
      var block2 = state.rows[k2][start2];
      var ans = Math.min(block1, block2);
      var hl = [];
      for (var c = L; c <= L + (1 << k2) - 1; c++) { hl.push([k2, c]); }
      push(st, [5], '查询区间 [l,r] = [' + L + ',' + R + ']，长度 = ' + len + '。k = floor(log2(' + len + ')) = ' + k2 +
        '，2^k = ' + (1 << k2), snapIt([], '计算 k = ' + k2));
      push(st, [6], '第一块：st[' + k2 + '][' + L + '] 覆盖 [' + L + ',' + (L + (1 << k2) - 1) + ']，最小值 = ' + block1,
        snapIt(hl, '第一块覆盖 [' + L + ',' + (L + (1 << k2) - 1) + '] = ' + block1));
      var hl2 = [];
      for (var c2 = start2; c2 <= start2 + (1 << k2) - 1; c2++) { hl2.push([k2, c2]); }
      push(st, [6], '第二块：st[' + k2 + '][' + start2 + '] 覆盖 [' + start2 + ',' + R + ']，最小值 = ' + block2 +
        '。两块首尾重叠但合起来正好覆盖 [' + L + ',' + R + ']，重叠不影响最小值',
        snapIt(hl.concat(hl2), '两块合并'));
      push(st, [6], '查询完成：min = (' + block1 + ', ' + block2 + ') = ' + ans +
        '。整个查询只查两行两格，O(1)', snapIt(hl.concat(hl2), '区间最小值 = ' + ans, ans));
      return { steps: st, state: state };
    },
    render: function (kr, s) {
      kr.html('__t', S.text(500, 26, s ? s.title : '稀疏表 RMQ', 'vt'));
      if (!s || !s.rows) {
        kr.html('__e', S.text(500, 300, '点击「建表」按数组 a 建立稀疏表，再做区间最小值查询', 'vs'));
        kr.end();
        return;
      }
      kr.html('__st', S.text(500, 48, s.sub + (s.ans !== '' ? '　·　答案 = ' + s.ans : ''), 'vs'));
      var cw = 64, ch = 36, x0 = 500 - (s.n * cw) / 2, y0 = 110, i, j;
      kr.html('__rl', S.textL(30, y0 + ch / 2, 'k 行', 'vs'));
      for (j = 0; j < s.n; j++) {
        kr.g('hc' + j, 'translate(' + (x0 + j * cw + cw / 2) + ',' + (y0 - 14) + ')', 'k',
          S.text(0, 0, 'i=' + j, 'vs'));
      }
      for (i = 0; i < s.rows.length; i++) {
        kr.g('rk' + i, 'translate(' + (x0 - 24) + ',' + (y0 + i * ch + ch / 2) + ')', 'k',
          S.text(0, 0, 'k=' + i + ' (2^' + i + ')', 'vs'));
        for (j = 0; j < s.rows[i].length; j++) {
          var on = false;
          for (var t = 0; t < s.hl.length; t++) { if (s.hl[t][0] === i && s.hl[t][1] === j) { on = true; break; } }
          kr.g('c' + i + '_' + j, 'translate(' + (x0 + j * cw + cw / 2) + ',' + (y0 + i * ch + ch / 2) + ')', 'k',
            '<rect class="cell ' + (on ? 'compare' : '') + '" x="' + (-cw / 2 + 3) + '" y="' + (-ch / 2 + 2) +
            '" width="' + (cw - 6) + '" height="' + (ch - 4) + '" rx="4"/>' +
            S.text(0, 0, s.rows[i][j], 'cell-txt'));
        }
      }
      kr.end();
    }
  });

})();
