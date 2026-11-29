/* ============================================================
   图算法 · Tarjan 强连通分量（grp-tarjan）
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
      drawRow = H.drawRow, drawLines = H.drawLines, inEdges = H.inEdges;

  DSV.register({
    id: 'grp-tarjan', name: 'Tarjan 强连通分量', category: CAT,
    desc: '有向图中，互相可达的顶点构成一个强连通分量（SCC）。Tarjan 用一次 DFS：dfn[u]=发现时间，low[u]=从 u 的子孙出发、经一条回边能到达的最小 dfn；当 low[u]==dfn[u] 时，递归栈顶到 u 的全部顶点属于同一个 SCC。时间 O(V+E)，空间 O(V)。',
    viewBox: '0 0 1000 740',
    code: [
      'Tarjan(u):',
      '  dfn[u] = low[u] = ++time; 压入栈',
      '  for v in adj[u]:',
      '    if v 未访问: Tarjan(v); low[u]=min(low[u],low[v])',
      '    else if v 在栈中: low[u]=min(low[u],dfn[v])',
      '  if low[u] == dfn[u]:',
      '    弹出栈顶到 u，组成一个 SCC'
    ],
    inputs: [inEdges('A B\nB C\nC A\nC D\nD E\nE D\nE F')],
    samples: [
      { label: '示例：3 个 SCC', values: { edges: 'A B\nB C\nC A\nC D\nD E\nE D\nE F' } },
      { label: '示例：链式（每点一个 SCC）', values: { edges: 'A B\nB C\nC D' } },
      { label: '示例：两个双节点环', values: { edges: 'A B\nB A\nB C\nC D\nD C' } }
    ],
    random: function () {
      var n = DSV.ri(5, 7), verts = [], i;
      for (i = 0; i < n; i++) { verts.push(String.fromCharCode(65 + i)); }
      var ord = DSV.shuffle(verts), seen = {}, lines = [];
      function add(a, b) {
        if (a === b) { return; }
        var k = a + '>' + b;
        if (seen[k]) { return; }
        seen[k] = 1;
        lines.push(a + ' ' + b);
      }
      for (i = 1; i < n; i++) { add(ord[DSV.ri(0, i - 1)], ord[i]); }
      var guard = 0;
      while (lines.length < DSV.ri(8, 11) && guard++ < 200) {
        var a = DSV.ri(0, n - 1), b = DSV.ri(0, n - 1);
        if (a !== b) { add(verts[a], verts[b]); }
      }
      return { edges: lines.join('\n') };
    },
    run: function (v) {
      var g = parseGraph(v.edges, true);
      if (!g.verts.length) { return []; }
      var st = [], n = g.verts.length, vi = vmap(g.verts), m = g.edges.length, i;
      var dfn = [], low = [], onStk = {}, stack = [], sccs = [];
      var vc = clsArr(n), ec = clsArr(m), time = 0;
      for (i = 0; i < n; i++) { dfn.push(0); low.push(0); }
      var PAL = ['active', 'compare', 'path', 'done', 'swap'];
      function snap(sub) {
        var vs = [];
        for (var t = 0; t < n; t++) {
          vs[t] = dfn[t] ? (dfn[t] + '/' + low[t]) : '·';
        }
        return {
          verts: g.verts, edges: g.edges, vc: vc.slice(), ec: ec.slice(), vsub: vs,
          directed: true, weighted: false, title: 'Tarjan 强连通分量（顶点下方 dfn/low）',
          sub: sub || '', warn: '',
          stack: stack.map(function (x, k) { return { v: x, cls: k === stack.length - 1 ? 'active' : 'compare' }; }),
          lines: sccs.map(function (c, k) { return 'SCC #' + (k + 1) + '：' + c.join('，'); })
        };
      }
      function dfs(u) {
        var ui = vi[u];
        dfn[ui] = low[ui] = ++time;
        onStk[u] = true; stack.push(u); vc[ui] = 'active';
        push(st, [1], '发现顶点 ' + u + '：dfn[' + u + '] = low[' + u + '] = ' + time + '，压入递归栈（栈 = [' + stack.join(' ') + ']）',
          snap('发现 ' + u));
        var nb = g.adj[u] || [];
        for (var t = 0; t < nb.length; t++) {
          var w = nb[t].v, ei = nb[t].i, wi = vi[w];
          ec[ei] = 'hl';
          if (!dfn[wi]) {
            push(st, [3], '边 ' + u + ' → ' + w + '：' + w + ' 还未访问，这是树边，递归进入 ' + w, snap('递归进入 ' + w));
            ec[ei] = 'path';
            dfs(w);
            low[ui] = Math.min(low[ui], low[wi]);
            push(st, [4], '从 ' + w + ' 回溯到 ' + u + '：low[' + u + '] = min(low[' + u + '], low[' + w + ']=' + low[wi] + ') = ' + low[ui],
              snap('回溯更新 low[' + u + ']'));
          } else if (onStk[w]) {
            low[ui] = Math.min(low[ui], dfn[wi]);
            ec[ei] = 'swap';
            push(st, [5], '边 ' + u + ' → ' + w + '：' + w + ' 已访问且仍在栈中（回边/横叉边），low[' + u + '] = min(low[' + u + '], dfn[' + w + ']=' + dfn[wi] + ') = ' + low[ui],
              snap('用 dfn[' + w + '] 更新 low[' + u + ']'));
          } else {
            push(st, [3], '边 ' + u + ' → ' + w + '：' + w + ' 已访问且不在栈中（已输出为别的 SCC），跳过',
              snap('跳过已输出的 ' + w));
            ec[ei] = '';
          }
        }
        if (low[ui] === dfn[ui]) {
          var comp = [];
          while (true) {
            var x = stack.pop();
            onStk[x] = false;
            comp.push(x);
            if (x === u) { break; }
          }
          sccs.push(comp);
          var cid = sccs.length - 1;
          comp.forEach(function (x) { vc[vi[x]] = PAL[cid % PAL.length]; });
          push(st, [6], 'low[' + u + '] == dfn[' + u + ']（=' + dfn[ui] + '）：从栈顶弹到 ' + u + '，这些顶点互相可达，组成 SCC #' +
            (cid + 1) + '：{' + comp.join('，') + '}', snap('输出 SCC #' + (cid + 1) + '：{' + comp.join('，') + '}'));
        } else {
          vc[ui] = 'compare';
          push(st, [6], 'low[' + u + ']=' + low[ui] + ' < dfn[' + u + ']=' + dfn[ui] + '：' + u + ' 还在某个更大的 SCC 里，留在栈中',
            snap(u + ' 留在栈中'));
        }
      }
      push(st, [0], '初始化：所有顶点 dfn/low 为 0，递归栈为空，从字典序第一个顶点开始 DFS', snap('初始化'));
      for (i = 0; i < n; i++) {
        if (!dfn[i]) {
          push(st, [0], '顶点 ' + g.verts[i] + ' 尚未访问，从它开始一轮 DFS', snap('从 ' + g.verts[i] + ' 开始'));
          dfs(g.verts[i]);
        }
      }
      push(st, [6], 'DFS 全部结束：共求出 ' + sccs.length + ' 个强连通分量。把每个 SCC 缩成一个点后，得到的就是一个有向无环图。',
        snap('全部 SCC 求出'));
      return st;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__e', S.text(500, 300, '（尚未开始，点击「开始演示」求强连通分量）', 'vs')); kr.end(); return; }
      base(kr, s, 706);
      drawRow(kr, '__st', '递归栈（右端为栈顶 = 当前顶点）', s.stack, 556, { cw: 46 });
      kr.html('__lt', S.text(500, 596, '已求出的强连通分量', 'vs'));
      drawLines(kr, '__ls', s.lines || [], 622, 22, 4);
      kr.end();
    }
  });

})();
