/* ============================================================
   图算法 · Floyd-Warshall 全源最短路（floyd）
   自原 js/viz-graph.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.graph;
  var CAT = H.CAT, push = H.push, clsArr = H.clsArr, vmap = H.vmap, isNumTok = H.isNumTok,
      INF = H.INF, distTxt = H.distTxt, parseGraph = H.parseGraph, layout = H.layout,
      drawGraph = H.drawGraph, base = H.base, randomEdges = H.randomEdges, G6 = H.G6, G3 = H.G3,
      G5 = H.G5, inEdges = H.inEdges;

  DSV.register({
    id: 'floyd', name: 'Floyd-Warshall 全源最短路', category: CAT,
    desc: '动态规划：三重循环 k、i、j，尝试用顶点 k 作中转点来缩短 i 到 j 的距离，即判断 D[i][k]+D[k][j] < D[i][j]。可处理负权边（不能有负权环）。时间 O(V³)，空间 O(V²)。为保证动画可读，顶点数请 ≤ 6。',
    viewBox: '0 0 1000 700',
    code: [
      'Floyd-Warshall(D):',
      '  初始化：D[i][i] = 0，有边则 D[u][v] = w，其余为 ∞',
      '  for k = 0 to n-1:',
      '    for i = 0 to n-1:',
      '      for j = 0 to n-1:',
      '        if D[i][k] + D[k][j] < D[i][j]:',
      '          D[i][j] = D[i][k] + D[k][j]',
      '  return D'
    ],
    inputs: [inEdges(G5)],
    samples: [
      { label: '示例：5 顶点有权图', values: { edges: G5 } },
      { label: '示例：6 顶点有权图', values: { edges: G6 } },
      { label: '示例：三角形小图', values: { edges: G3 } }
    ],
    random: function () {
      // 顶点数控制在 6 以内，保证矩阵与步骤数可读
      var lines = randomEdges(false).split('\n'), keep = {}, out = [], i;
      var lim = ['A', 'B', 'C', 'D', 'E', 'F'];
      for (i = 0; i < lines.length && out.length < 10; i++) {
        var t = lines[i].split(/\s+/);
        if (lim.indexOf(t[0]) >= 0 && lim.indexOf(t[1]) >= 0) {
          var k = t[0] < t[1] ? t[0] + '-' + t[1] : t[1] + '-' + t[0];
          if (!keep[k]) { keep[k] = 1; out.push(lines[i]); }
        }
      }
      return { edges: out.join('\n') };
    },
    run: function (v) {
      var g = parseGraph(v.edges, false);
      if (!g.verts.length) { return []; }
      var n = g.verts.length;
      if (n > 6) {
        return [{
          code: [1],
          desc: '当前图有 ' + n + ' 个顶点，Floyd-Warshall 需要 O(V³) = ' + (n * n * n) +
            ' 次判断，动画步骤过多。请把顶点数控制在 6 个以内（例如只保留 A…F）。',
          snap: {
            verts: [], edges: [], vc: [], ec: [], directed: false, weighted: false,
            title: 'Floyd-Warshall 全源最短路', sub: '', warn: '',
            tooBig: '顶点数 = ' + n + ' > 6，无法演示：请把顶点数控制在 6 个以内再运行'
          }
        }];
      }
      var st = [], vi = vmap(g.verts), m = g.edges.length, i, j, k;
      var D = [];
      for (i = 0; i < n; i++) {
        D.push([]);
        for (j = 0; j < n; j++) { D[i].push(i === j ? 0 : INF()); }
      }
      g.edges.forEach(function (e) {
        var a = vi[e.u], b = vi[e.v];
        if (e.w < D[a][b]) { D[a][b] = e.w; D[b][a] = e.w; }
      });
      var vc = clsArr(n), ec = clsArr(m);
      function snap(kk, ii, jj, upd) {
        var cp = [];
        for (var a = 0; a < n; a++) { cp.push(D[a].slice()); }
        return {
          verts: g.verts, edges: g.edges, vc: vc.slice(), ec: ec.slice(), vsub: [],
          directed: false, weighted: true, title: 'Floyd-Warshall 全源最短路（n = ' + n + '）',
          sub: '', warn: '', D: cp, k: kk, ci: ii, cj: jj, upd: !!upd,
          round: kk >= 0 ? ('第 ' + (kk + 1) + ' / ' + n + ' 轮：中转点 k = ' + g.verts[kk]) : '初始化距离矩阵'
        };
      }
      push(st, [0, 1], '初始化距离矩阵：对角线 D[i][i] = 0，每条边的权值填入 D[u][v] 与 D[v][u]，其余为 ∞',
        snap(-1, -1, -1, false));
      for (k = 0; k < n; k++) {
        vc = clsArr(n); vc[k] = 'active';
        push(st, [2], '第 ' + (k + 1) + ' 轮：以顶点 ' + g.verts[k] + ' 作为中转点 k，检查全部 ' + (n * n) + ' 个 (i, j) 组合',
          snap(k, -1, -1, false));
        for (i = 0; i < n; i++) {
          for (j = 0; j < n; j++) {
            var via = D[i][k] + D[k][j], cur = D[i][j], upd = false;
            if (i === k || j === k || i === j) {
              push(st, [5], '(' + g.verts[i] + ',' + g.verts[j] + ')：' +
                (i === k ? 'i 就是中转点 k' : (j === k ? 'j 就是中转点 k' : 'i == j，对角线恒为 0')) +
                '，D[i][k]+D[k][j] = ' + distTxt(via) + ' 不会小于 ' + distTxt(cur) + '，跳过',
                snap(k, i, j, false));
              continue;
            }
            if (via < cur) { D[i][j] = via; upd = true; }
            vc = clsArr(n); vc[k] = 'active'; vc[i] = 'compare'; vc[j] = 'compare';
            push(st, [5, 6], '(' + g.verts[i] + ',' + g.verts[j] + ')：D[' + g.verts[i] + '][' + g.verts[k] + '] + D[' +
              g.verts[k] + '][' + g.verts[j] + '] = ' + distTxt(D[i][k]) + ' + ' + distTxt(D[k][j]) + ' = ' + distTxt(via) +
              '，与 D[' + g.verts[i] + '][' + g.verts[j] + '] = ' + distTxt(cur) + ' 比较：' +
              (upd ? '更小，更新为 ' + distTxt(via) + '（即 ' + g.verts[i] + ' → … → ' + g.verts[k] + ' → … → ' + g.verts[j] + ' 更近）'
                : '不小于原值，保持不变'),
              snap(k, i, j, upd));
          }
        }
      }
      vc = clsArr(n);
      var txt = [];
      for (i = 0; i < n; i++) {
        var row = [];
        for (j = 0; j < n; j++) { row.push(distTxt(D[i][j])); }
        txt.push(g.verts[i] + ' → [' + row.join(', ') + ']');
      }
      push(st, [7], '全部 ' + n + ' 轮处理完毕，得到全源最短距离矩阵：' + txt.join('；'),
        snap(-1, -1, -1, false));
      return st;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__e', S.text(500, 300, '（尚未开始，点击「开始演示」运行 Floyd-Warshall）', 'vs')); kr.end(); return; }
      if (s.tooBig) {
        kr.html('__t', S.text(500, 26, s.title || 'Floyd-Warshall', 'vt'));
        kr.html('__w', S.text(500, 300, s.tooBig, 'vwarn'));
        kr.end();
        return;
      }
      base(kr, s, 508);
      var n = s.verts.length, cw = 54, ch = 30, i, j;
      var x0 = 500 - (n * cw) / 2, y0 = 512;
      kr.html('__rt', S.textL(56, 486, s.round || '', 'vs'));
      kr.html('__ml', S.textL(x0 - 52, y0 - 18, 'D[i][j]', 'vs'));
      for (j = 0; j < n; j++) {
        kr.g('hc' + j, 'translate(' + (x0 + j * cw + cw / 2) + ',' + (y0 - 18) + ')', 'k',
          S.text(0, 0, s.verts[j], 'vs'));
      }
      for (i = 0; i < n; i++) {
        kr.g('hr' + i, 'translate(' + (x0 - 20) + ',' + (y0 + i * ch + ch / 2) + ')', 'k',
          S.text(0, 0, s.verts[i], 'vs'));
        for (j = 0; j < n; j++) {
          var cls = '';
          if (i === s.ci && j === s.cj) { cls = s.upd ? 'swap' : 'active'; }
          else if (i === s.k) { cls = 'compare'; }
          else if (j === s.k) { cls = 'compare'; }
          else if (i === j) { cls = 'done'; }
          kr.g('m' + i + '_' + j, 'translate(' + (x0 + j * cw + cw / 2) + ',' + (y0 + i * ch + ch / 2) + ')', 'k',
            '<rect class="cell ' + cls + '" x="' + (-cw / 2 + 3) + '" y="' + (-ch / 2 + 2) +
            '" width="' + (cw - 6) + '" height="' + (ch - 4) + '" rx="4"/>' +
            S.text(0, 0, distTxt(s.D[i][j]), 'cell-txt'));
        }
      }
      kr.end();
    }
  });

})();
