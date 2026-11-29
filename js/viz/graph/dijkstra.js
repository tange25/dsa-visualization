/* ============================================================
   图算法 · Dijkstra 最短路径（dijkstra）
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
      drawGraph = H.drawGraph, base = H.base, drawRow = H.drawRow, randomEdges = H.randomEdges,
      G6 = H.G6, G3 = H.G3, G5 = H.G5, inEdges = H.inEdges, inStart = H.inStart, rndVal = H.rndVal;

  DSV.register({
    id: 'dijkstra', name: 'Dijkstra 最短路径', category: CAT,
    desc: '贪心：反复从未确定集合中取出 dist 最小的顶点并「确定」它，再用它的所有出边松弛邻接点的距离。要求边权非负。用数组实现时时间 O(V²+E)，二叉堆实现 O((V+E)logV)。',
    viewBox: '0 0 1000 740',
    code: [
      'Dijkstra(G, s):',
      '  for v in V: dist[v] = ∞; prev[v] = null',
      '  dist[s] = 0',
      '  while 存在未确定顶点:',
      '    u = 未确定顶点中 dist 最小的那个',
      '    确定 u（加入集合 S）',
      '    for (u, v, w) in adj[u]:',
      '      if dist[u] + w < dist[v]:',
      '        dist[v] = dist[u] + w; prev[v] = u',
      '  return dist, prev'
    ],
    inputs: [inEdges(G6), inStart('A')],
    samples: [
      { label: '示例：6 顶点有权图', values: { edges: G6, start: 'A' } },
      { label: '示例：三角形小图', values: { edges: G3, start: 'A' } },
      { label: '示例：5 顶点有权图', values: { edges: G5, start: 'A' } }
    ],
    random: function () { return rndVal(false); },
    run: function (v) {
      var g = parseGraph(v.edges, false);
      if (!g.verts.length) { return []; }
      var st = [], n = g.verts.length, vi = vmap(g.verts), m = g.edges.length, i;
      var start = (v.start && vi[v.start] != null) ? v.start : g.verts[0];
      var dist = [], prev = [], done = [], treeEdge = [];
      var vc = clsArr(n), curEdge = -1, curCls = '';
      for (i = 0; i < n; i++) { dist.push(INF()); prev.push(null); done.push(false); treeEdge.push(-1); }
      dist[vi[start]] = 0;
      function ecArr() {
        var e = clsArr(m);
        for (var t = 0; t < n; t++) { if (treeEdge[t] >= 0) { e[treeEdge[t]] = 'path'; } }
        if (curEdge >= 0) { e[curEdge] = curCls || 'hl'; }
        return e;
      }
      function snap(sub) {
        var vs = [], heads = [], ds = [], ps = [];
        for (var t = 0; t < n; t++) {
          vs[t] = dist[t] === INF() ? '∞' : String(dist[t]);
          heads.push({ v: g.verts[t], cls: done[t] ? 'done' : (vc[t] || '') });
          ds.push({ v: distTxt(dist[t]), cls: done[t] ? 'done' : (vc[t] || ''), m: g.verts[t] });
          ps.push({ v: prev[t] === null ? '—' : g.verts[prev[t]], cls: done[t] ? 'done' : '', m: g.verts[t] });
        }
        return {
          verts: g.verts, edges: g.edges, vc: vc.slice(), ec: ecArr(), vsub: vs,
          directed: false, weighted: true, title: 'Dijkstra 最短路径（源点 ' + start + '，边权非负）',
          sub: sub || '', warn: '', heads: heads, ds: ds, ps: ps
        };
      }
      push(st, [0, 1, 2], '初始化：除源点 ' + start + ' 的 dist = 0 外，其余顶点 dist = ∞，前驱为空',
        snap('初始化 dist 数组'));
      for (var it = 0; it < n; it++) {
        var u = -1, best = INF();
        for (i = 0; i < n; i++) { if (!done[i] && dist[i] < best) { best = dist[i]; u = i; } }
        if (u < 0) {
          push(st, [3], '剩余未确定顶点的 dist 都是 ∞（与源点不连通），提前结束', snap('剩余顶点不可达'));
          break;
        }
        vc[u] = 'active';
        push(st, [3, 4], '在未确定顶点中扫描 dist：选中最小者 ' + g.verts[u] + '（dist = ' + distTxt(dist[u]) + '）',
          snap('选中 dist 最小的顶点 ' + g.verts[u]));
        done[u] = true; vc[u] = 'done';
        push(st, [5], '确定顶点 ' + g.verts[u] + '，它的最短距离已最终确定，加入已确定集合 S',
          snap(g.verts[u] + ' 已确定'));
        var nb = g.adj[g.verts[u]] || [];
        for (var t2 = 0; t2 < nb.length; t2++) {
          var w = nb[t2].v, wt = nb[t2].w, ei = nb[t2].i, wi = vi[w];
          curEdge = ei; curCls = 'hl';
          if (done[wi]) {
            push(st, [6], '边 ' + g.verts[u] + '—' + w + '（权 ' + wt + '）：' + w + ' 已确定，无需松弛',
              snap(w + ' 已确定，跳过'));
            curEdge = -1;
            continue;
          }
          vc[wi] = 'compare';
          var nd = dist[u] + wt;
          var better = nd < dist[wi];
          push(st, [7], '松弛边 ' + g.verts[u] + '—' + w + '（权 ' + wt + '）：dist[' + g.verts[u] + ']+w = ' +
            distTxt(dist[u]) + '+' + wt + ' = ' + distTxt(nd) + '，与 dist[' + w + '] = ' + distTxt(dist[wi]) + ' 比较：' +
            (better ? '更小，可以更新' : '不更小，保持原值'), snap('松弛 ' + g.verts[u] + '—' + w));
          if (better) {
            dist[wi] = nd; prev[wi] = u; treeEdge[wi] = ei;
            vc[wi] = 'swap'; curCls = 'swap';
            push(st, [8], '更新 dist[' + w + '] = ' + nd + '，前驱 prev[' + w + '] = ' + g.verts[u] +
              '，边 ' + g.verts[u] + '—' + w + ' 进入最短路径树', snap('更新 ' + w + ' 的距离'));
            curCls = 'path';
          }
          vc[wi] = '';
          curEdge = -1;
        }
      }
      var res = [];
      for (i = 0; i < n; i++) { res.push(g.verts[i] + '=' + distTxt(dist[i])); }
      push(st, [9], '全部顶点处理完毕。从 ' + start + ' 到各顶点的最短距离：' + res.join('，') +
        '（∞ 表示不可达）', snap('最短路求解完成'));
      return st;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__e', S.text(500, 300, '（尚未开始，点击「开始演示」运行 Dijkstra）', 'vs')); kr.end(); return; }
      base(kr, s, 508);
      drawRow(kr, '__h', '顶点', s.heads, 552, { cw: 44 });
      drawRow(kr, '__d', 'dist：源点到该顶点当前已知的最短距离', s.ds, 628, { cw: 44 });
      drawRow(kr, '__p', 'prev：最短路径上的前驱顶点', s.ps, 704, { cw: 44 });
      kr.end();
    }
  });

})();
