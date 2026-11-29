/* ============================================================
   图算法 · 连通分量（connected）
   自原 js/viz-graph.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.graph;
  var CAT = H.CAT, push = H.push, clsArr = H.clsArr, isNumTok = H.isNumTok,
      parseGraph = H.parseGraph, layout = H.layout, drawGraph = H.drawGraph, base = H.base,
      drawLines = H.drawLines, randomEdges = H.randomEdges, G6 = H.G6, inEdges = H.inEdges,
      rndVal = H.rndVal;

  DSV.register({
    id: 'connected', name: '连通分量', category: CAT,
    desc: '对每个尚未归类的顶点做一次 BFS/DFS，把它能到达的所有顶点染成同一个连通分量，直到所有顶点都有分量编号。时间 O(V+E)，空间 O(V)。',
    viewBox: '0 0 1000 740',
    code: [
      'connectedComponents(G):',
      '  for v in V: comp[v] = -1',
      '  c = 0',
      '  for s in V:',
      '    if comp[s] != -1: continue',
      '    comp[s] = c                       // 新分量',
      '    从 s 出发 BFS，把所有可达顶点 v 的 comp[v] 置为 c',
      '    c = c + 1',
      '  return comp, c'
    ],
    inputs: [inEdges('A B 4\nA C 2\nB C 1\nD E 3\nE F 1\nG H 2')],
    samples: [
      { label: '示例：3 个连通分量', values: { edges: 'A B 4\nA C 2\nB C 1\nD E 3\nE F 1\nG H 2' } },
      { label: '示例：整体连通', values: { edges: G6 } },
      { label: '示例：含孤立顶点', values: { edges: 'A B\nB C\nD E\nF G\nG H' } }
    ],
    random: function () { return rndVal(false); },
    run: function (v) {
      var g = parseGraph(v.edges, false);
      if (!g.verts.length) { return []; }
      var st = [], n = g.verts.length, m = g.edges.length;
      var PAL = ['active', 'compare', 'path', 'done', 'swap', 'active', 'compare', 'path'];
      var comp = [], vc = clsArr(n), ec = clsArr(m), i;
      for (i = 0; i < n; i++) { comp.push(-1); }
      function snap(sub, lines) {
        var vs = [];
        for (var t = 0; t < n; t++) { vs[t] = comp[t] >= 0 ? ('#' + (comp[t] + 1)) : ''; }
        return {
          verts: g.verts, edges: g.edges, vc: vc.slice(), ec: ec.slice(), vsub: vs,
          directed: false, weighted: g.weighted, title: '连通分量（' + n + ' 个顶点，' + m + ' 条边）',
          sub: sub || '', warn: '', lines: lines || []
        };
      }
      function lines() {
        var out = [], seen = {};
        for (var t = 0; t < n; t++) {
          var c = comp[t];
          if (c < 0 || seen[c]) { continue; }
          seen[c] = 1;
          var mem = [];
          for (var k = 0; k < n; k++) { if (comp[k] === c) { mem.push(g.verts[k]); } }
          out.push('分量 #' + (c + 1) + '（' + mem.length + ' 个顶点）：' + mem.join('，'));
        }
        if (!out.length) { out.push('（还没有确定任何分量）'); }
        return out;
      }
      push(st, [0, 1, 2], '初始化：' + n + ' 个顶点分量编号全为 -1（未归类），分量计数器 c = 0',
        snap('所有顶点未归类', lines()));
      var c = 0;
      for (i = 0; i < n; i++) {
        var s = g.verts[i];
        if (comp[i] !== -1) {
          push(st, [4], '顶点 ' + s + ' 已属于分量 #' + (comp[i] + 1) + '，跳过', snap('跳过 ' + s, lines()));
          continue;
        }
        comp[i] = c; vc[i] = PAL[c % PAL.length];
        push(st, [3, 5, 6], '发现未归类顶点 ' + s + '，开启新分量 #' + (c + 1) + '，从它出发做一次 BFS',
          snap('开始分量 #' + (c + 1), lines()));
        var q = [i], head = 0;
        while (head < q.length) {
          var u = q[head++], un = g.verts[u];
          var nb = g.adj[un] || [];
          for (var t2 = 0; t2 < nb.length; t2++) {
            var w = nb[t2].v, ei = nb[t2].i, wi = g.verts.indexOf(w);
            ec[ei] = 'hl';
            if (comp[wi] === -1) {
              comp[wi] = c; vc[wi] = PAL[c % PAL.length]; q.push(wi);
              push(st, [6], '从 ' + un + ' 到达未归类顶点 ' + w + '，把它并入分量 #' + (c + 1) +
                '，边 ' + un + '—' + w + ' 属于该分量', snap('并入 ' + w, lines()));
              ec[ei] = 'path';
            } else {
              push(st, [6], '邻接点 ' + w + ' 已属于分量 #' + (comp[wi] + 1) + '，无需处理', snap('跳过 ' + w, lines()));
              ec[ei] = (comp[wi] === c) ? 'path' : '';
            }
          }
        }
        push(st, [7], '分量 #' + (c + 1) + ' 遍历完毕，共 ' + (function () {
          var kk = 0; for (var k2 = 0; k2 < n; k2++) { if (comp[k2] === c) { kk++; } } return kk;
        })() + ' 个顶点，c 增加到 ' + (c + 1), snap('分量 #' + (c + 1) + ' 完成', lines()));
        c++;
      }
      push(st, [8], '所有顶点都已归类：共 ' + c + ' 个连通分量', snap('共 ' + c + ' 个连通分量', lines()));
      return st;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__e', S.text(500, 300, '（尚未开始，点击「开始演示」求连通分量）', 'vs')); kr.end(); return; }
      base(kr, s, 508);
      kr.html('__lt', S.text(500, 552, '分量列表', 'vs'));
      drawLines(kr, '__ls', s.lines || [], 578, 22, 7);
      kr.end();
    }
  });

})();
