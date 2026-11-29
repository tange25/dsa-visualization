/* ============================================================
   图算法 · A* 启发式搜索（astar）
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
      G6 = H.G6, inEdges = H.inEdges, inStart = H.inStart, inEnd = H.inEnd;

  /* ---------------- 本主题私有助手 ---------------- */
  function inHeur(def) {
    return {
      key: 'heuristic', label: '启发式 h(v)', multiline: true, def: def || '0',
      hint: '可选：0（退化为 Dijkstra）/ 直线距离（按画布坐标的欧氏距离，仅供直观演示）/ 自定义（每行"顶点 估值"，其余默认 0）'
    };
  }

  function buildHeuristic(g, hstr, end) {
    var lower = String(hstr == null ? '' : hstr).trim().toLowerCase();
    if (!lower || lower === '0' || lower === 'dijkstra' || lower === '无' || lower === '零') {
      return function () { return 0; };
    }
    if (lower.indexOf('直线') >= 0 || lower === 'line' || lower === 'euclid' || lower === '欧氏' || lower === 'euclidean') {
      var pos = layout(g.verts);
      var pe = pos[end] || { x: 0, y: 0 };
      return function (v) {
        var p = pos[v];
        if (!p) { return 0; }
        return Math.round(Math.sqrt((p.x - pe.x) * (p.x - pe.x) + (p.y - pe.y) * (p.y - pe.y)));
      };
    }
    // 自定义：逐行 "顶点 估值"
    var tbl = {}, toks = String(hstr).split(/[\s,，;；\n\r]+/).filter(function (t) { return t !== ''; });
    var j = 0;
    while (j + 1 < toks.length) {
      var vv = toks[j], hh = Number(toks[j + 1]);
      if (isFinite(hh) && hh >= 0 && g.verts.indexOf(vv) >= 0) { tbl[vv] = Math.round(hh); }
      j += 2;
    }
    return function (v) { return tbl[v] || 0; };
  }

  DSV.register({
    id: 'astar', name: 'A* 启发式搜索', category: CAT,
    desc: '在 Dijkstra 基础上引入启发式 h(v)：用 f(v)=g(v)+h(v) 作为优先估计，每次扩展开放列表中 f 最小的顶点，从而优先朝终点方向搜索、减少扩展节点数。h=0 时退化为 Dijkstra（必最优）；h 可采纳时同样最优但更快。时间 O(V·(V+E))（线性取最小）/ 二叉堆 O((V+E)logV)，空间 O(V+E)。终点不可达时返回 found=false。',
    viewBox: '0 0 1000 920',
    code: [
      'A*(G, s, t, h):',
      '  for v in V: g[v]=∞; f[v]=∞; prev[v]=null; closed=false',
      '  g[s]=0; f[s]=h(s); open={s}',
      '  while open 非空:',
      '    u = open 中 f 最小的顶点; 从 open 移除, 标记 closed',
      '    if u == t: return 回溯 prev 得到路径',
      '    for (u,v,w) in adj[u]:',
      '      if v 已 closed: continue',
      '      if g[u]+w < g[v]:',
      '        g[v]=g[u]+w; f[v]=g[v]+h(v); prev[v]=u; open.add(v)',
      '  return 终点不可达'
    ],
    inputs: [inEdges(G6), inStart('A'), inEnd('F'), inHeur('0')],
    samples: [
      { label: '示例：6 顶点图（h=0，等价于 Dijkstra）', values: { edges: G6, start: 'A', end: 'F', heuristic: '0' } },
      { label: '示例：6 顶点图（直线距离启发式，直观演示）', values: { edges: G6, start: 'A', end: 'F', heuristic: '直线距离' } },
      { label: '示例：终点不可达', values: { edges: 'A B 3\nA C 2\nB C 1\nX Y 4', start: 'A', end: 'Y', heuristic: '0' } }
    ],
    random: function () { return { edges: randomEdges(false), start: 'A', end: 'F' }; },
    run: function (v) {
      var g = parseGraph(v.edges, false);
      if (!g.verts.length) { return []; }
      var st = [], n = g.verts.length, vi = vmap(g.verts), m = g.edges.length, i;
      var start = (v.start && vi[v.start] != null) ? v.start : g.verts[0];
      var end = (v.end && vi[v.end] != null) ? v.end : g.verts[n - 1];
      var h = buildHeuristic(g, v.heuristic, end);
      var G = [], F = [], prev = [], inOpen = [], inClosed = [];
      var ec = clsArr(m), pathE = [];
      var curEdge = -1, curCls = '', curU = -1, curW = -1;
      for (i = 0; i < n; i++) { G.push(INF()); F.push(INF()); prev.push(null); inOpen.push(false); inClosed.push(false); }
      G[vi[start]] = 0; F[vi[start]] = h(start); inOpen[vi[start]] = true;
      var lastPath = [], found = false;
      function ecArr() {
        var e = ec.slice();
        for (var tp = 0; tp < n; tp++) { if (pathE[tp] >= 0) { e[pathE[tp]] = 'path'; } }
        if (curEdge >= 0) { e[curEdge] = curCls || 'hl'; }
        return e;
      }
      function snap(sub) {
        var ev = [];
        for (var t = 0; t < n; t++) {
          var c = '';
          if (inClosed[t]) { c = 'done'; }
          else if (inOpen[t]) { c = 'open'; }
          if (t === curU && !inClosed[t]) { c = 'active'; }
          if (t === curW && !inClosed[t] && c !== 'active') { c = 'compare'; }
          if (lastPath.length && lastPath.indexOf(g.verts[t]) >= 0) { c = 'path'; }
          ev[t] = c;
        }
        var openStr = [];
        for (var o = 0; o < n; o++) { if (inOpen[o]) { openStr.push(g.verts[o] + '(f=' + distTxt(F[o]) + ')'); } }
        return {
          verts: g.verts, edges: g.edges, vc: ev, ec: ecArr(), vsub: [],
          directed: false, weighted: true,
          title: 'A* 搜索（起点 ' + start + ' → 终点 ' + end + '）',
          sub: sub || '', warn: '',
          heads: g.verts.map(function (x, k) { return { v: x, cls: (inClosed[k] ? 'done' : (inOpen[k] ? 'open' : '')) }; }),
          gs: g.verts.map(function (x, k) { return { v: distTxt(G[k]), cls: (inClosed[k] ? 'done' : (inOpen[k] ? 'open' : '')), m: x }; }),
          fs: g.verts.map(function (x, k) { return { v: distTxt(F[k]), cls: (inClosed[k] ? 'done' : (inOpen[k] ? 'open' : '')), m: x }; }),
          hs: g.verts.map(function (x, k) { return { v: distTxt(h(x)), cls: (inClosed[k] ? 'done' : (inOpen[k] ? 'open' : '')), m: x }; }),
          ps: g.verts.map(function (x, k) { return { v: prev[k] === null ? '—' : g.verts[prev[k]], cls: (inClosed[k] ? 'done' : ''), m: x }; }),
          openStr: openStr
        };
      }
      push(st, [0, 1, 2], '初始化：g[' + start + ']=0，f[' + start + ']=g+h=' + distTxt(F[vi[start]]) +
        '；其余顶点 g=∞、f=∞。开放列表={ ' + start + ' }。g 是起点到该点的实际最小代价，h 是启发式估计的剩余代价。',
        snap('初始化 g/f，开放列表={ ' + start + ' }'));
      while (true) {
        var u = -1, bestF = INF();
        for (i = 0; i < n; i++) { if (inOpen[i] && F[i] < bestF) { bestF = F[i]; u = i; } }
        if (u < 0) {
          push(st, [3], '开放列表已空，仍未到达终点 ' + end + '：起点 ' + start + ' 与终点 ' + end +
            ' 不连通，搜索失败（返回 found=false，代价 ∞）', snap('开放列表空，终点不可达'));
          break;
        }
        curU = u; inOpen[u] = false; inClosed[u] = true;
        push(st, [3, 4], '从开放列表取出 f 最小的顶点 ' + g.verts[u] + '（f=' + distTxt(F[u]) +
          '），标记为已确定（closed），准备用它的出边松弛邻居', snap('展开 ' + g.verts[u] + '（f=' + distTxt(F[u]) + '）'));
        if (u === vi[end]) {
          // 回溯路径
          lastPath = []; var c = u;
          while (c !== null) { lastPath.unshift(g.verts[c]); c = prev[c]; }
          for (var pk = 1; pk < lastPath.length; pk++) {
            var pa = lastPath[pk - 1], pb = lastPath[pk];
            for (var ei2 = 0; ei2 < m; ei2++) {
              var e2 = g.edges[ei2];
              if ((e2.u === pa && e2.v === pb) || (!g.directed && e2.u === pb && e2.v === pa)) { pathE[ei2] = ei2; break; }
            }
          }
          curU = -1;
          push(st, [5], '到达终点 ' + end + '！沿 prev 回溯得到最优路径：' + lastPath.join(' → ') +
            '，总代价 = ' + G[vi[end]], snap('找到路径：' + lastPath.join(' → ')));
          found = true;
          break;
        }
        var nb = g.adj[g.verts[u]] || [];
        for (var k = 0; k < nb.length; k++) {
          var w = nb[k].v, wt = nb[k].w, wi = vi[w], ei = nb[k].i;
          curEdge = ei; curCls = 'hl'; curW = wi;
          if (inClosed[wi]) {
            push(st, [6], '检查边 ' + g.verts[u] + '—' + w + '（权 ' + wt + '）：' + w + ' 已确定（closed），跳过松弛',
              snap(w + ' 已确定，跳过'));
            curEdge = -1; curW = -1;
            continue;
          }
          var tg = G[u] + wt;
          var better = tg < G[wi];
          push(st, [6, 7], '松弛边 ' + g.verts[u] + '—' + w + '（权 ' + wt + '）：tentative g = g[' + g.verts[u] +
            ']+w = ' + distTxt(G[u]) + '+' + wt + ' = ' + distTxt(tg) + '，与 g[' + w + ']=' + distTxt(G[wi]) +
            ' 比较：' + (better ? '更小 → 更新并加入开放列表' : '不更小 → 保持原值'),
            snap('松弛 ' + g.verts[u] + '—' + w));
          if (better) {
            prev[wi] = u; G[wi] = tg; F[wi] = tg + h(w); inOpen[wi] = true;
            curCls = 'swap';
            push(st, [8, 9], '更新 g[' + w + ']=' + tg + '，f[' + w + ']=g+h=' + distTxt(tg) + '+h(' + w + ')=' +
              distTxt(F[wi]) + '，前驱 prev[' + w + ']=' + g.verts[u] + '，' + w + ' 进入开放列表',
              snap('更新 ' + w + '：g=' + tg + '，f=' + F[wi]));
            curCls = 'path';
          }
          curEdge = -1; curW = -1;
        }
        curU = -1;
      }
      if (found) {
        push(st, [10], 'A* 完成：从 ' + start + ' 到 ' + end + ' 的最优路径 = ' + lastPath.join(' → ') +
          '，总代价 = ' + G[vi[end]] + '（共 ' + (lastPath.length - 1) + ' 条边）。开放列表最终剩余：' +
          (snap('').openStr.length ? snap('').openStr.join('，') : '空'),
          snap('完成：' + lastPath.join(' → ')));
      } else {
        push(st, [10], 'A* 结束：终点 ' + end + ' 不可达（与起点 ' + start + ' 不连通），返回 found=false、路径为空、代价 = ∞',
          snap('终点不可达'));
      }
      return st;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__e', S.text(500, 320, '（尚未开始，点击「开始演示」运行 A*）', 'vs')); kr.end(); return; }
      base(kr, s, 508);
      drawRow(kr, '__h', '顶点', s.heads, 552, { cw: 44 });
      drawRow(kr, '__g', 'g：起点到该点的实际最小代价', s.gs, 628, { cw: 44 });
      drawRow(kr, '__f', 'f = g + h：A* 的优先估计（开放列表按 f 取最小）', s.fs, 704, { cw: 44 });
      drawRow(kr, '__hv', 'h：启发式估计（到终点的剩余代价）', s.hs, 780, { cw: 44 });
      drawRow(kr, '__p', 'prev：最短路径上的前驱顶点', s.ps, 856, { cw: 44 });
      if (s.openStr && s.openStr.length) {
        kr.html('__open', S.text(500, 876, '当前开放列表（按 f 排序）：' + s.openStr.join('，'), 'vs'));
      }
      kr.end();
    }
  });

})();
