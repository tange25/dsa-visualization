/* ============================================================
   图算法 · Bellman-Ford 最短路（grp-bellman-ford）
   自原 js/viz-graph.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.graph;
  var CAT = H.CAT, push = H.push, clsArr = H.clsArr, vmap = H.vmap, isNumTok = H.isNumTok,
      INF = H.INF, distTxt = H.distTxt, layout = H.layout, drawGraph = H.drawGraph, base = H.base,
      drawRow = H.drawRow, inEdges = H.inEdges, inStart = H.inStart;

  /* ---------------- 本主题私有助手 ---------------- */
  function parseBF(str) {
    var toks = String(str == null ? '' : str)
      .split(/[\s,，;；、\/|\n\r]+/).filter(function (t) { return t !== ''; });
    var edges = [], seen = {}, i = 0;
    while (i < toks.length && edges.length < 30) {
      var u = toks[i++];
      if (i >= toks.length) { break; }
      var v = toks[i++];
      var w = 1;
      if (i < toks.length && isNumTok(toks[i])) {
        var nw = Number(toks[i]);
        if (isFinite(nw)) { w = nw; i++; }
      }
      if (!u || !v) { continue; }
      var key = u + '>' + v;
      if (seen[key]) { continue; }
      seen[key] = 1;
      edges.push({ u: u, v: v, w: w });
    }
    var set = {};
    edges.forEach(function (e) { set[e.u] = 1; set[e.v] = 1; });
    var verts = Object.keys(set).sort();
    if (verts.length > 10) { verts = verts.slice(0, 10); }
    var keep = {};
    verts.forEach(function (x) { keep[x] = 1; });
    edges = edges.filter(function (e) { return keep[e.u] && keep[e.v]; });
    var adj = {};
    verts.forEach(function (x) { adj[x] = []; });
    edges.forEach(function (e, idx) { adj[e.u].push({ v: e.v, w: e.w, i: idx }); });
    return { verts: verts, edges: edges, adj: adj, directed: true };
  }

  function rndBF() {
    var n = DSV.ri(5, 7), verts = [], i;
    for (i = 0; i < n; i++) { verts.push(String.fromCharCode(65 + i)); }
    var ord = DSV.shuffle(verts), seen = {}, lines = [];
    function add(a, b) {
      if (a === b) { return; }
      var k = a + '>' + b;
      if (seen[k]) { return; }
      seen[k] = 1;
      lines.push(a + ' ' + b + ' ' + DSV.ri(-3, 9));
    }
    for (i = 1; i < n; i++) { add(ord[DSV.ri(0, i - 1)], ord[i]); }
    var guard = 0;
    while (lines.length < DSV.ri(8, 10) && guard++ < 200) {
      var a = DSV.ri(0, n - 1), b = DSV.ri(0, n - 1);
      if (a !== b) { add(ord[a], ord[b]); }
    }
    return lines.join('\n');
  }

  DSV.register({
    id: 'grp-bellman-ford', name: 'Bellman-Ford 最短路', category: CAT,
    desc: '与 Dijkstra 不同，Bellman-Ford 每轮都按边表顺序对全部边做松弛 dist[v]=min(dist[v], dist[u]+w)，重复 |V|-1 轮即可收敛（允许负权边）；再做一轮若仍能松弛，说明存在总权为负的环，最短路无下界。时间 O(V·E)，空间 O(V)。',
    viewBox: '0 0 1000 740',
    code: [
      'Bellman-Ford(G, s):',
      '  dist[s] = 0；其余 dist = ∞',
      '  for round = 1 to |V|-1:',
      '    for 每条边 (u,v,w):',
      '      if dist[u] + w < dist[v]:',
      '        dist[v] = dist[u] + w',
      '  再做一轮：仍能松弛 → 存在负权环'
    ],
    inputs: [inEdges('A B 4\nA C 5\nB C -3\nC D 2\nB D 6'), inStart('A')],
    samples: [
      { label: '示例：含负权边', values: { edges: 'A B 4\nA C 5\nB C -3\nC D 2\nB D 6', start: 'A' } },
      { label: '示例：存在负权环', values: { edges: 'A B 2\nB C -5\nC A 1\nC D 3', start: 'A' } },
      { label: '示例：三角形小图', values: { edges: 'A B 4\nB C -1\nA C 2', start: 'A' } }
    ],
    random: function () { return { edges: rndBF(), start: 'A' }; },
    run: function (v) {
      var g = parseBF(v.edges);
      if (!g.verts.length) { return []; }
      var st = [], n = g.verts.length, vi = vmap(g.verts), m = g.edges.length, i;
      var start = (v.start && vi[v.start] != null) ? v.start : g.verts[0];
      var dist = [], vc = clsArr(n), ec = clsArr(m);
      for (i = 0; i < n; i++) { dist.push(INF()); }
      dist[vi[start]] = 0;
      function snap(sub) {
        var ds = [];
        for (var t = 0; t < n; t++) {
          ds.push({ v: distTxt(dist[t]), cls: vc[t] || '', m: g.verts[t] });
        }
        return {
          verts: g.verts, edges: g.edges, vc: vc.slice(), ec: ec.slice(), vsub: [],
          directed: true, weighted: true, title: 'Bellman-Ford 最短路（源点 ' + start + '，允许负权边）',
          sub: sub || '', warn: '', dist: ds
        };
      }
      push(st, [0, 1], '初始化：dist[' + start + '] = 0，其余顶点 dist = ∞。共 ' + n + ' 个顶点，最多做 ' + (n - 1) + ' 轮松弛',
        snap('初始化 dist 数组'));
      var finished = false;
      for (var round = 1; round <= n - 1 && !finished; round++) {
        var upd = 0;
        push(st, [2, 3], '—— 第 ' + round + ' 轮松弛：按边表顺序依次检查全部 ' + m + ' 条边 ——', snap('第 ' + round + ' 轮开始'));
        for (i = 0; i < m; i++) {
          var e = g.edges[i], ui = vi[e.u], wi = vi[e.v];
          if (dist[ui] === INF()) {
            ec[i] = 'hl';
            push(st, [3], '边 ' + e.u + ' → ' + e.v + '（权 ' + e.w + '）：dist[' + e.u + '] = ∞（源点到不了），跳过',
              snap('跳过 ' + e.u + '→' + e.v));
            ec[i] = '';
            continue;
          }
          var nd = dist[ui] + e.w, old = dist[wi];
          ec[i] = 'hl'; vc[ui] = 'compare';
          if (nd < old) {
            vc[wi] = 'swap';
            push(st, [4, 5], '松弛边 ' + e.u + ' → ' + e.v + '（权 ' + e.w + '）：dist[' + e.u + ']+w = ' +
              distTxt(dist[ui]) + '+' + e.w + ' = ' + nd + ' < dist[' + e.v + '] = ' + distTxt(old) +
              '，于是更新 dist[' + e.v + '] = ' + nd, snap('更新 dist[' + e.v + '] = ' + nd));
            dist[wi] = nd; upd++; ec[i] = 'path';
          } else {
            push(st, [4], '松弛边 ' + e.u + ' → ' + e.v + '（权 ' + e.w + '）：' + distTxt(dist[ui]) + '+' + e.w + ' = ' +
              nd + ' ≥ dist[' + e.v + '] = ' + distTxt(old) + '，不更新', snap('dist[' + e.v + '] 不变'));
            ec[i] = '';
          }
          vc[ui] = ''; vc[wi] = '';
        }
        push(st, [2], '第 ' + round + ' 轮结束：本轮共松弛 ' + upd + ' 次。当前 dist：' +
          g.verts.map(function (x, k) { return x + '=' + distTxt(dist[k]); }).join('，'), snap('第 ' + round + ' 轮结束'));
        if (upd === 0) {
          push(st, [2], '本轮一条边都没能松弛，说明距离已全部收敛，提前结束（只跑了 ' + round + ' 轮）', snap('提前收敛'));
          finished = true;
        }
      }
      var cyc = null;
      for (i = 0; i < m; i++) {
        var e2 = g.edges[i];
        if (dist[vi[e2.u]] !== INF() && dist[vi[e2.u]] + e2.w < dist[vi[e2.v]]) { cyc = e2; ec[i] = 'swap'; break; }
      }
      if (cyc) {
        var s2 = snap('存在负权环！');
        s2.warn = '检测到负权环：还能继续松弛，最短距离无下界！';
        push(st, [6], '最后再检查一轮：边 ' + cyc.u + ' → ' + cyc.v + ' 仍能松弛（dist[' + cyc.u + ']+' + cyc.w +
          ' < dist[' + cyc.v + ']），说明图中存在总权为负的环，最短路无意义', s2);
      } else {
        push(st, [6], '最后一轮检查没有任何边能继续松弛，全部最短距离已求出（∞ 表示从源点不可达）：' +
          g.verts.map(function (x, k) { return x + '=' + distTxt(dist[k]); }).join('，'), snap('最短路求解完成'));
      }
      return st;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__e', S.text(500, 300, '（尚未开始，点击「开始演示」运行 Bellman-Ford）', 'vs')); kr.end(); return; }
      base(kr, s, 706);
      drawRow(kr, '__h', '顶点', s.verts.map(function (x) { return { v: x, cls: '' }; }), 556, { cw: 44 });
      drawRow(kr, '__d', 'dist：源点到该顶点当前已知最短距离', s.dist, 632, { cw: 44 });
      kr.html('__note', S.text(500, 694, '金色边 = 本轮发生松弛的边；负权边也能处理，但图中不能有负权环', 'vs'));
      kr.end();
    }
  });

})();
