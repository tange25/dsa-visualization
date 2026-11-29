/* ============================================================
   图算法 · 拓扑排序（入度数组法）（topo-indegree）
   自原 js/viz-graph.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.graph;
  var CAT = H.CAT, push = H.push, clsArr = H.clsArr, vmap = H.vmap, isNumTok = H.isNumTok,
      parseGraph = H.parseGraph, layout = H.layout, drawGraph = H.drawGraph, base = H.base,
      drawRow = H.drawRow, randomEdges = H.randomEdges, DAG1 = H.DAG1, DAG2 = H.DAG2, CYC = H.CYC,
      inEdges = H.inEdges;

  DSV.register({
    id: 'topo-indegree', name: '拓扑排序（入度数组法）', category: CAT,
    desc: '本算法固定按有向图处理：每条 "u v" 解释为一条有向边 u → v。先统计各顶点入度，把入度为 0 的顶点入队，反复出队输出并把后继入度减 1。时间 O(V+E)。若输出顶点数少于总顶点数，说明图中存在环。',
    viewBox: '0 0 1000 740',
    code: [
      'topoSortByIndegree(G):',
      '  统计所有顶点的入度 indeg[v]',
      '  Q = 所有 indeg[v] == 0 的顶点',
      '  while Q 非空:',
      '    u = Q.dequeue(); 输出 u',
      '    for v in adj[u]:            // u → v',
      '      indeg[v] = indeg[v] - 1',
      '      if indeg[v] == 0: Q.enqueue(v)',
      '  if 输出顶点数 < |V|: 图中存在环，无法拓扑排序'
    ],
    inputs: [inEdges(DAG1)],
    samples: [
      { label: '示例：有向无环图', values: { edges: DAG1 } },
      { label: '示例：另一个 DAG', values: { edges: DAG2 } },
      { label: '示例：含环（无法排序）', values: { edges: CYC } }
    ],
    random: function () { return { edges: randomEdges(true) }; },
    run: function (v) {
      var g = parseGraph(v.edges, true);
      if (!g.verts.length) { return []; }
      var st = [], n = g.verts.length, vi = vmap(g.verts), m = g.edges.length, i;
      var indeg = [], vc = clsArr(n), ec = clsArr(m), q = [], out = [];
      for (i = 0; i < n; i++) { indeg.push(0); }
      g.edges.forEach(function (e) { indeg[vi[e.v]]++; });
      function snap(sub) {
        var ig = [], vs = [];
        for (var t = 0; t < n; t++) {
          ig.push({ v: String(indeg[t]), cls: indeg[t] === 0 ? 'done' : '', m: g.verts[t] });
          vs[t] = '入' + indeg[t];
        }
        return {
          verts: g.verts, edges: g.edges, vc: vc.slice(), ec: ec.slice(), vsub: vs,
          directed: true, weighted: g.weighted, title: '拓扑排序 · 入度数组法（有向图 u → v）',
          sub: sub || '', warn: '',
          indeg: ig,
          queue: q.map(function (x, k) { return { v: g.verts[x], cls: k === 0 ? 'active' : 'compare', m: k === 0 ? '队首' : '' }; }),
          out: out.map(function (x) { return { v: g.verts[x], cls: 'done' }; })
        };
      }
      var degTxt = g.verts.map(function (x, k) { return x + ':' + indeg[k]; }).join('，');
      push(st, [0, 1], '统计各顶点入度（"u v" 表示 u → v，v 的入度加 1）：' + degTxt, snap('入度表已建立'));
      for (i = 0; i < n; i++) { if (indeg[i] === 0) { q.push(i); vc[i] = 'compare'; } }
      push(st, [2], '把所有入度为 0 的顶点入队：[' + q.map(function (x) { return g.verts[x]; }).join(', ') + ']',
        snap('入度 0 的顶点入队'));
      var guard = 0;
      while (q.length && guard++ < 500) {
        var u = q.shift();
        vc[u] = 'active';
        push(st, [3, 4], '出队队首顶点 ' + g.verts[u] + '（入度为 0），把它输出到拓扑序列',
          snap('输出 ' + g.verts[u]));
        out.push(u); vc[u] = 'done';
        var nb = g.adj[g.verts[u]] || [];
        for (var t2 = 0; t2 < nb.length; t2++) {
          var w = nb[t2].v, ei = nb[t2].i, wi = vi[w];
          ec[ei] = 'hl'; vc[wi] = 'compare';
          push(st, [5, 6], '处理有向边 ' + g.verts[u] + ' → ' + w + '：把它删去，入度 ' + indeg[wi] + ' 减为 ' + (indeg[wi] - 1),
            snap('松弛 ' + g.verts[u] + ' → ' + w));
          indeg[wi]--; ec[ei] = 'done';
          if (indeg[wi] === 0) {
            q.push(wi); vc[wi] = 'compare';
            push(st, [7], w + ' 的入度变为 0，入队：[' + q.map(function (x) { return g.verts[x]; }).join(', ') + ']',
              snap(w + ' 入队'));
          } else {
            vc[wi] = '';
            push(st, [7], w + ' 的入度还有 ' + indeg[wi] + '，暂时不能入队', snap(w + ' 入度 ' + indeg[wi]));
          }
        }
      }
      if (out.length < n) {
        var cyc = [];
        for (i = 0; i < n; i++) { if (out.indexOf(i) < 0) { cyc.push(g.verts[i]); vc[i] = 'dead'; } }
        var s2 = snap('存在环');
        s2.warn = '图中存在环，无法拓扑排序！剩余顶点：' + cyc.join('，');
        push(st, [8], '队列已空但只输出了 ' + out.length + '/' + n + ' 个顶点，剩余顶点 ' + cyc.join('，') +
          ' 的入度始终不为 0，说明图中存在环', s2);
      } else {
        push(st, [8], '拓扑排序完成，共输出 ' + n + ' 个顶点：' + out.map(function (x) { return g.verts[x]; }).join(' → '),
          snap('拓扑排序完成'));
      }
      return st;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__e', S.text(500, 300, '（尚未开始，点击「开始演示」运行拓扑排序）', 'vs')); kr.end(); return; }
      base(kr, s, 508);
      drawRow(kr, '__ig', '入度表（格子下方为顶点名）', s.indeg, 550, { cw: 44 });
      drawRow(kr, '__q', '队列（入度为 0 的顶点，左端为队首）', s.queue, 626, { cw: 44 });
      drawRow(kr, '__o', '输出序列（拓扑序）', s.out, 702, { cw: 44 });
      kr.end();
    }
  });

})();
