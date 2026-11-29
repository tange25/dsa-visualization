/* ============================================================
   图算法 · 广度优先搜索（bfs）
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
      G6 = H.G6, G3 = H.G3, GT = H.GT, inEdges = H.inEdges, inStart = H.inStart, rndVal = H.rndVal;

  DSV.register({
    id: 'bfs', name: '广度优先搜索', category: CAT,
    desc: '从起点出发，用队列按「层」向外扩展：出队一个顶点，把它所有未访问的邻接点入队并标记，直到队列为空。可求无权图单源最短距离。时间 O(V+E)，空间 O(V)。',
    viewBox: '0 0 1000 700',
    code: [
      'BFS(G, s):',
      '  for v in V: visited[v] = false; d[v] = ∞',
      '  visited[s] = true; d[s] = 0; Q.enqueue(s)',
      '  while Q 非空:',
      '    u = Q.dequeue()',
      '    for v in adj[u]:',
      '      if not visited[v]:',
      '        visited[v] = true; d[v] = d[u] + 1; Q.enqueue(v)',
      '  return d'
    ],
    inputs: [inEdges(G6), inStart('A')],
    samples: [
      { label: '示例：6 顶点有权图', values: { edges: G6, start: 'A' } },
      { label: '示例：三角形小图', values: { edges: G3, start: 'A' } },
      { label: '示例：树形无权图', values: { edges: GT, start: 'A' } }
    ],
    random: function () { return rndVal(false); },
    run: function (v) {
      var g = parseGraph(v.edges, false);
      if (!g.verts.length) { return []; }
      var st = [], n = g.verts.length, vi = vmap(g.verts), m = g.edges.length;
      var start = (v.start && vi[v.start] != null) ? v.start : g.verts[0];
      var vis = {}, d = {}, q = [], order = [];
      var vc = clsArr(n), ec = clsArr(m);
      var i;
      for (i = 0; i < n; i++) { d[g.verts[i]] = INF(); }
      function snap(sub) {
        var vs = [];
        for (var t = 0; t < n; t++) { vs[t] = d[g.verts[t]] === INF() ? '' : 'd=' + d[g.verts[t]]; }
        return {
          verts: g.verts, edges: g.edges, vc: vc.slice(), ec: ec.slice(), vsub: vs,
          directed: false, weighted: g.weighted, title: '广度优先搜索 BFS（起点 ' + start + '）',
          sub: sub || '', warn: '',
          queue: q.map(function (x, k) { return { v: x, cls: k === 0 ? 'active' : 'compare', m: k === 0 ? '队首' : '' }; }),
          order: order.map(function (x) { return { v: x, cls: 'done' }; })
        };
      }
      push(st, [0, 1], '初始化：共 ' + n + ' 个顶点、' + m + ' 条边，全部置为未访问（白），距离 d = ∞',
        snap('未访问 ' + n + ' 个顶点'));
      vis[start] = true; d[start] = 0; q.push(start); order.push(start); vc[vi[start]] = 'compare';
      push(st, [2], '起点 ' + start + ' 标记已发现并入队，d[' + start + '] = 0，队列 = [' + q.join(', ') + ']',
        snap('起点入队'));
      var guard = 0;
      while (q.length && guard++ < 500) {
        var u = q.shift();
        vc[vi[u]] = 'active';
        push(st, [3, 4], '出队队首顶点 ' + u + '（d = ' + d[u] + '），准备遍历它的邻接点',
          snap('出队：' + u + '，队列剩余 ' + q.length + ' 个'));
        var nb = g.adj[u] || [];
        for (var t2 = 0; t2 < nb.length; t2++) {
          var w = nb[t2].v, ei = nb[t2].i;
          ec[ei] = 'hl';
          if (!vis[w]) {
            vis[w] = true; d[w] = d[u] + 1; q.push(w); order.push(w); vc[vi[w]] = 'compare';
            push(st, [6, 7], '邻接点 ' + w + ' 未访问：标记入队，d[' + w + '] = d[' + u + ']+1 = ' + d[w] +
              '，边 ' + u + '—' + w + ' 加入 BFS 树', snap('发现 ' + w + '，入队'));
            ec[ei] = 'path';
          } else {
            push(st, [6], '邻接点 ' + w + ' 已访问（' + (q.indexOf(w) >= 0 ? '仍在队列中' : '已出队') + '），跳过，边 ' + u + '—' + w + ' 不是树边',
              snap('跳过已访问的 ' + w));
            ec[ei] = '';
          }
        }
        vc[vi[u]] = 'done';
        push(st, [3], '顶点 ' + u + ' 的邻接点全部处理完，' + u + ' 完成（黑），队列 = [' + q.join(', ') + ']',
          snap(u + ' 处理完毕'));
      }
      push(st, [8], '队列为空，广度优先搜索结束。访问顺序：' + order.join(' → ') + '；各点层数 d：' +
        g.verts.map(function (x) { return x + '=' + distTxt(d[x]); }).join('，'), snap('搜索完成'));
      return st;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__e', S.text(500, 300, '（尚未开始，点击「开始演示」运行广度优先搜索）', 'vs')); kr.end(); return; }
      base(kr, s, 508);
      drawRow(kr, '__q', '队列（左端为队首，右端为队尾）', s.queue, 570, { cw: 46 });
      drawRow(kr, '__o', '访问顺序（已出队顶点）', s.order, 655, { cw: 46 });
      kr.end();
    }
  });

})();
