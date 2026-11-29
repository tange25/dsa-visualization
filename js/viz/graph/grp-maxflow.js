/* ============================================================
   图算法 · 最大流（Edmonds-Karp）（grp-maxflow）
   自原 js/viz-graph.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.graph;
  var CAT = H.CAT, push = H.push, clsArr = H.clsArr, vmap = H.vmap, isNumTok = H.isNumTok,
      INF = H.INF, parseGraph = H.parseGraph, layout = H.layout, drawGraph = H.drawGraph,
      base = H.base, drawLines = H.drawLines, randomEdges = H.randomEdges, inEdges = H.inEdges,
      inStart = H.inStart, inEnd = H.inEnd;

  DSV.register({
    id: 'grp-maxflow', name: '最大流（Edmonds-Karp）', category: CAT,
    desc: '把每条边看成「正向剩余容量 c−f」与「反向退流容量 f」：反复用 BFS 在残留网络里找源 s 到汇 t 的增广路，取路上剩余容量的最小值（瓶颈）增广流量；找不到增广路时总流量即最大流。时间 O(V·E²)，空间 O(V+E)。',
    viewBox: '0 0 1000 740',
    code: [
      'EdmondsKarp(G, s, t):',
      '  残留网络：正向 c-f，反向 f',
      '  while BFS 在残留网络中找到 s→t 的路:',
      '    bottleneck = 路上最小剩余容量',
      '    沿增广路 f += bottleneck（反向即退流）',
      '    总流量 += bottleneck',
      '  总流量 = 最大流（= 最小割容量）'
    ],
    inputs: [inEdges('A B 3\nA C 2\nB C 1\nB D 3\nC E 4\nD E 1\nD F 2\nE F 3'), inStart('A'), inEnd('F')],
    samples: [
      { label: '示例：8 边流网络', values: { edges: 'A B 3\nA C 2\nB C 1\nB D 3\nC E 4\nD E 1\nD F 2\nE F 3', start: 'A', end: 'F' } },
      { label: '示例：小图', values: { edges: 'A B 5\nA C 4\nB C 2\nB D 3\nC D 5', start: 'A', end: 'D' } },
      { label: '示例：两条并联路', values: { edges: 'A B 2\nA C 3\nB D 2\nC D 3', start: 'A', end: 'D' } }
    ],
    random: function () {
      var edges = randomEdges(true);
      var g = parseGraph(edges, true);
      return { edges: edges, start: g.verts[0], end: g.verts[g.verts.length - 1] };
    },
    run: function (v) {
      var g = parseGraph(v.edges, true);
      if (!g.verts.length) { return []; }
      var st = [], n = g.verts.length, vi = vmap(g.verts), m = g.edges.length, i;
      var start = (v.start && vi[v.start] != null) ? v.start : g.verts[0];
      var end = (v.end && vi[v.end] != null) ? v.end : g.verts[n - 1];
      var flow = [];
      for (i = 0; i < m; i++) { flow.push(0); }
      var total = 0, augs = [], curPath = [];
      function snap(sub) {
        var es = g.edges.map(function (e, k) { return { u: e.u, v: e.v, w: flow[k] + '/' + e.w }; });
        var ec2 = clsArr(m);
        for (var k = 0; k < m; k++) {
          if (curPath.indexOf(k) >= 0) { ec2[k] = 'path'; }
          else if (flow[k] > 0) { ec2[k] = 'done'; }
        }
        return {
          verts: g.verts, edges: es, vc: clsArr(n), ec: ec2, vsub: [],
          directed: true, weighted: true, title: '最大流 Edmonds-Karp（源 ' + start + ' → 汇 ' + end + '，标签=流量/容量）',
          sub: sub || '', warn: '', total: total,
          lines: augs.map(function (a, k) { return '第 ' + (k + 1) + ' 条增广路：' + a.path.join(' → ') + '，瓶颈 ' + a.bn; })
        };
      }
      push(st, [0, 1], '初始化：所有边流量 f=0，残留网络正方向剩余容量=原容量，反方向退流容量=0。画面边标签显示「当前流量/容量」',
        snap('初始残留网络'));
      var guard = 0;
      while (guard++ < 60) {
        /* ---- 在残留网络上 BFS ---- */
        var vis = [], prevV = [], prevE = [];
        for (i = 0; i < n; i++) { vis.push(false); prevV.push(-1); prevE.push(-1); }
        var q = [vi[start]]; vis[vi[start]] = true;
        while (q.length) {
          var u = q.shift();
          var nb = g.adj[g.verts[u]] || [];
          for (var t = 0; t < nb.length; t++) {
            var e = nb[t], ei = e.i, wi = vi[e.v];
            var fwd = g.edges[ei].w - flow[ei];
            if (!vis[wi] && fwd > 0) { vis[wi] = true; prevV[wi] = u; prevE[wi] = ei * 2; q.push(wi); }
          }
          for (i = 0; i < m; i++) {
            var e2 = g.edges[i];
            if (vi[e2.v] === u && flow[i] > 0 && !vis[vi[e2.u]]) {
              vis[vi[e2.u]] = true; prevV[vi[e2.u]] = u; prevE[vi[e2.u]] = i * 2 + 1; q.push(vi[e2.u]);
            }
          }
        }
        if (!vis[vi[end]]) {
          curPath = [];
          push(st, [2], 'BFS 从 ' + start + ' 出发，残留网络里已经走不到 ' + end + '，不存在更多增广路，算法结束',
            snap('无增广路，结束'));
          break;
        }
        /* ---- 回溯增广路 ---- */
        var pathV = [], pathE = [], dirs = [];
        var cur = vi[end];
        while (cur !== vi[start]) {
          var pe = prevE[cur];
          pathE.unshift(Math.floor(pe / 2));
          dirs.unshift(pe % 2);
          pathV.unshift(g.verts[cur]);
          cur = prevV[cur];
        }
        pathV.unshift(start);
        var bn = INF();
        for (i = 0; i < pathE.length; i++) {
          var ei = pathE[i];
          var r = dirs[i] ? flow[ei] : (g.edges[ei].w - flow[ei]);
          if (r < bn) { bn = r; }
        }
        curPath = pathE.slice();
        push(st, [2, 3], 'BFS 在残留网络中找到一条增广路：' + pathV.join(' → ') +
          '（BFS 保证这是经过边数最少的路）', snap('增广路：' + pathV.join(' → ')));
        push(st, [3], '计算瓶颈：路上各边剩余容量取最小值 = ' + bn + '，本次增广最多推进 ' + bn + ' 个单位流量',
          snap('瓶颈 = ' + bn));
        for (i = 0; i < pathE.length; i++) {
          if (dirs[i]) { flow[pathE[i]] -= bn; }   // 反向边：退流
          else { flow[pathE[i]] += bn; }
        }
        total += bn;
        augs.push({ path: pathV.slice(), bn: bn });
        push(st, [4, 5], '沿增广路增广 ' + bn + ' 个单位：总流量 = ' + total + '。各边标签更新为「流量/容量」',
          snap('增广后总流量 = ' + total));
        curPath = [];
      }
      push(st, [6], '最大流 = ' + total + '（即源点 ' + start + ' 的总流出）。共进行 ' + augs.length +
        ' 轮增广。根据最大流-最小割定理，这个值也是把 s 与 t 分开的最小割容量。时间 O(V·E²)。', snap('最大流 = ' + total));
      return st;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__e', S.text(500, 300, '（尚未开始，点击「开始演示」求最大流）', 'vs')); kr.end(); return; }
      base(kr, s, 706);
      kr.html('__tt', S.text(500, 552, '当前总流量 = ' + s.total, 'vt'));
      kr.html('__lt', S.text(500, 576, '各轮增广记录（下方为瓶颈值）', 'vs'));
      drawLines(kr, '__ls', s.lines || [], 602, 22, 5);
      kr.end();
    }
  });

})();
