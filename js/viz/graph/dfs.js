/* ============================================================
   图算法 · 深度优先搜索（dfs）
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
      drawRow = H.drawRow, randomEdges = H.randomEdges, G6 = H.G6, G3 = H.G3, GT = H.GT,
      inEdges = H.inEdges, inStart = H.inStart, rndVal = H.rndVal;

  DSV.register({
    id: 'dfs', name: '深度优先搜索', category: CAT,
    desc: '从起点出发沿着一条路一直走到底，再回溯继续。用递归（显式递归栈）实现，记录每个顶点的发现时间 d[] 与完成时间 f[]，树边为紫色、回边为红色。时间 O(V+E)，空间 O(V)。',
    viewBox: '0 0 1000 700',
    code: [
      'DFS(G):',
      '  for v in V: color[v] = 白; time = 0',
      '  for s in V: if color[s] == 白: DFS-Visit(s)',
      '',
      'DFS-Visit(u):',
      '  color[u] = 灰; d[u] = ++time            // 发现',
      '  for v in adj[u]:',
      '    if color[v] == 白:',
      '      tree(u,v); DFS-Visit(v)',
      '    else if color[v] == 灰: 记录回边 (u,v)',
      '  color[u] = 黑; f[u] = ++time            // 完成'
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
      var color = {}, d = {}, f = {}, par = {}, stack = [], fin = [];
      var vc = clsArr(n), ec = clsArr(m), timer = 0, i;
      for (i = 0; i < n; i++) { color[g.verts[i]] = 'white'; d[g.verts[i]] = 0; f[g.verts[i]] = 0; }
      function snap(sub) {
        var vs = [];
        for (var t = 0; t < n; t++) {
          var x = g.verts[t];
          vs[t] = (d[x] ? String(d[x]) : '·') + '/' + (f[x] ? String(f[x]) : '·');
        }
        return {
          verts: g.verts, edges: g.edges, vc: vc.slice(), ec: ec.slice(), vsub: vs,
          directed: false, weighted: g.weighted, title: '深度优先搜索 DFS（d/f 时间戳，起点 ' + start + '）',
          sub: sub || '', warn: '',
          stack: stack.map(function (x, k) { return { v: x, cls: k === stack.length - 1 ? 'active' : 'compare' }; }),
          fin: fin.map(function (x) { return { v: x, cls: 'done' }; })
        };
      }
      function dfs(u) {
        color[u] = 'gray'; d[u] = ++timer; stack.push(u); vc[vi[u]] = 'active';
        push(st, [5], '进入 ' + u + '：置为灰色（已发现），发现时间 d[' + u + '] = ' + d[u] +
          '，递归栈 = [' + stack.join(' ') + ']', snap('递归深入 ' + u));
        var nb = g.adj[u] || [];
        for (var t = 0; t < nb.length; t++) {
          var w = nb[t].v, ei = nb[t].i;
          ec[ei] = 'hl';
          if (color[w] === 'white') {
            push(st, [7, 8], u + ' → ' + w + '：' + w + ' 是白色未发现顶点，边 (' + u + ',' + w + ') 是树边，递归进入 ' + w,
              snap('沿树边进入 ' + w));
            ec[ei] = 'path';
            par[w] = u;
            dfs(w);
          } else if (color[w] === 'gray') {
            if (!g.directed && par[u] === w) {
              push(st, [9], u + ' → ' + w + '：' + w + ' 是自己的父结点（无向边的反向），忽略', snap('忽略父边'));
              ec[ei] = '';
            } else {
              ec[ei] = 'swap';
              push(st, [9], u + ' → ' + w + '：' + w + ' 仍是灰色（在递归栈中），边 (' + u + ',' + w + ') 是回边' +
                (g.directed ? '，说明有向图中存在环' : '，说明图中存在环'), snap('发现回边 ' + u + '→' + w));
            }
          } else {
            push(st, [7], u + ' → ' + w + '：' + w + ' 已是黑色（已完成），是已处理过的边，跳过', snap('跳过已完成顶点'));
            ec[ei] = '';
          }
        }
        color[u] = 'black'; f[u] = ++timer; vc[vi[u]] = 'done'; stack.pop(); fin.push(u);
        push(st, [10], u + ' 的邻接点全部处理完：置为黑色，完成时间 f[' + u + '] = ' + f[u] + '，弹出递归栈',
          snap(u + ' 完成，回溯'));
      }
      push(st, [0, 1], '初始化：所有顶点置为白色，时间戳 time = 0，从起点 ' + start + ' 开始', snap('全部顶点为白色'));
      dfs(start);
      var rest = [];
      for (i = 0; i < n; i++) { if (color[g.verts[i]] === 'white') { rest.push(g.verts[i]); } }
      for (i = 0; i < rest.length; i++) {
        push(st, [2], '顶点 ' + rest[i] + ' 仍是白色（与起点不连通），从它继续深度优先搜索', snap('处理未访问顶点 ' + rest[i]));
        dfs(rest[i]);
      }
      push(st, [2], '所有顶点均为黑色，深度优先搜索结束。完成序：' + fin.join(' → '), snap('搜索完成'));
      return st;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__e', S.text(500, 300, '（尚未开始，点击「开始演示」运行深度优先搜索）', 'vs')); kr.end(); return; }
      base(kr, s, 508);
      drawRow(kr, '__st', '递归栈（右端为栈顶 = 当前所在顶点）', s.stack, 570, { cw: 46 });
      drawRow(kr, '__fn', '完成顺序（按 f 从小到大，顶点下方 d/f）', s.fin, 655, { cw: 46 });
      kr.end();
    }
  });

})();
