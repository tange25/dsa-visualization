/* ============================================================
   图算法 · Kruskal 最小生成树（kruskal）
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
      drawRow = H.drawRow, randomEdges = H.randomEdges, G6 = H.G6, G3 = H.G3, G5 = H.G5,
      inEdges = H.inEdges, rndVal = H.rndVal;

  DSV.register({
    id: 'kruskal', name: 'Kruskal 最小生成树', category: CAT,
    desc: '把所有边按权值升序排序，用并查集逐条判断：两端不在同一集合就加入最小生成树并合并集合，否则丢弃（否则会形成环）。时间 O(E logE)，空间 O(V)。',
    viewBox: '0 0 1000 700',
    code: [
      'Kruskal(G):',
      '  把 E 中所有边按权值 w 升序排序',
      '  初始化并查集：每个顶点各自成一个集合',
      '  MST = []; total = 0',
      '  for (u, v, w) in 已排序边列表:',
      '    if find(u) != find(v):',
      '      MST.add((u,v,w)); union(u,v); total += w',
      '    else: 舍弃（两端已连通，加入会形成环）',
      '  return MST, total'
    ],
    inputs: [inEdges(G6)],
    samples: [
      { label: '示例：6 顶点有权图', values: { edges: G6 } },
      { label: '示例：5 顶点有权图', values: { edges: G5 } },
      { label: '示例：三角形小图', values: { edges: G3 } }
    ],
    random: function () { return rndVal(false); },
    run: function (v) {
      var g = parseGraph(v.edges, false);
      if (!g.verts.length) { return []; }
      var st = [], n = g.verts.length, vi = vmap(g.verts), m = g.edges.length, i;
      var par = [], mst = [], total = 0;
      var vc = clsArr(n), ec = clsArr(m), curEdge = -1, curCls = '';
      for (i = 0; i < n; i++) { par.push(i); }
      function find(x) { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; }
      var list = [];
      for (i = 0; i < m; i++) { list.push(i); }
      list.sort(function (a, b) { return g.edges[a].w - g.edges[b].w; });
      function snap(sub) {
        var e = ec.slice();
        if (curEdge >= 0) { e[curEdge] = curCls || 'hl'; }
        var vs = [];
        for (var t = 0; t < n; t++) { vs[t] = '∈' + g.verts[find(t)]; }
        return {
          verts: g.verts, edges: g.edges, vc: vc.slice(), ec: e, vsub: vs,
          directed: false, weighted: true, title: 'Kruskal 最小生成树（并查集 + 边按权升序）',
          sub: sub || '', warn: '',
          list: list.map(function (ei, k) {
            var cls = ec[ei];
            if (k === curEdge) { cls = curCls || 'hl'; }
            else if (mst.indexOf(ei) >= 0) { cls = 'path'; }
            else if (ec[ei].indexOf('dead') >= 0) { cls = 'dead'; }
            return { v: g.edges[ei].u + '-' + g.edges[ei].v, cls: cls, m: String(g.edges[ei].w) };
          }),
          mstRow: mst.map(function (ei) { return { v: g.edges[ei].u + '-' + g.edges[ei].v, cls: 'path', m: String(g.edges[ei].w) }; }),
          total: total
        };
      }
      push(st, [0, 1], '把所有 ' + m + ' 条边按权值升序排序：' +
        list.map(function (ei) { return g.edges[ei].u + '-' + g.edges[ei].v + '(' + g.edges[ei].w + ')'; }).join('，'),
        snap('边已排序'));
      push(st, [2, 3], '初始化并查集：' + n + ' 个顶点各自成一个集合，最小生成树为空，总权值 0',
        snap('并查集初始化'));
      for (i = 0; i < list.length; i++) {
        var ei = list[i], e = g.edges[ei], iu = vi[e.u], iv = vi[e.v];
        curEdge = i; curCls = 'hl'; vc[iu] = 'active'; vc[iv] = 'active';
        push(st, [4], '考虑第 ' + (i + 1) + ' 条边 ' + e.u + '—' + e.v + '（权 ' + e.w + '）',
          snap('检查边 ' + e.u + '—' + e.v));
        var ru = find(iu), rv = find(iv);
        if (ru === rv) {
          vc[iu] = ''; vc[iv] = '';
          push(st, [7], 'find(' + e.u + ') = ' + g.verts[ru] + ' 与 find(' + e.v + ') = ' + g.verts[rv] +
            ' 相同，两端已在同一集合，加入会形成环，舍弃这条边', snap('舍弃 ' + e.u + '—' + e.v));
          ec[ei] = 'dead dim'; curCls = 'dead';
          push(st, [7], '边 ' + e.u + '—' + e.v + '（权 ' + e.w + '）被丢弃（画面中变灰）', snap('已丢弃'));
        } else {
          push(st, [5, 6], 'find(' + e.u + ') = ' + g.verts[ru] + '，find(' + e.v + ') = ' + g.verts[rv] +
            '，两者不同：加入最小生成树并合并两个集合，总权值 ' + total + ' + ' + e.w + ' = ' + (total + e.w),
            snap('加入 ' + e.u + '—' + e.v));
          mst.push(ei); total += e.w; ec[ei] = 'path'; curCls = 'path';
          par[rv] = ru;
          vc[iu] = 'path'; vc[iv] = 'path';
          push(st, [6], '边 ' + e.u + '—' + e.v + ' 已加入（紫色），当前生成树有 ' + mst.length + ' 条边，总权值 = ' + total,
            snap('已加入 ' + mst.length + ' 条边'));
        }
        vc[iu] = ''; vc[iv] = '';
        curEdge = -1;
      }
      for (i = 0; i < n; i++) { if (mst.length >= 0) { vc[i] = 'path'; } }
      if (mst.length < n - 1) {
        var s2 = snap('最小生成森林');
        s2.warn = '图不连通：只得到 ' + mst.length + ' 条边的最小生成森林（连通图应为 ' + (n - 1) + ' 条）';
        push(st, [8], '处理完所有边，但只加入了 ' + mst.length + ' 条（连通图应有 ' + (n - 1) +
          ' 条），说明原图不连通，得到的是最小生成森林，总权值 = ' + total, s2);
      } else {
        push(st, [8], '最小生成树构造完成：共 ' + (n - 1) + ' 条边，总权值 = ' + total + '：' +
          mst.map(function (x) { return g.edges[x].u + '-' + g.edges[x].v + '(' + g.edges[x].w + ')'; }).join('，'),
          snap('最小生成树完成'));
      }
      return st;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__e', S.text(500, 300, '（尚未开始，点击「开始演示」运行 Kruskal）', 'vs')); kr.end(); return; }
      base(kr, s, 508);
      drawRow(kr, '__el', '已按权值升序排序的边列表（格子下方为权值）', s.list, 552, { cw: 52 });
      drawRow(kr, '__ms', '最小生成树 MST 已选边', s.mstRow, 640, { cw: 52 });
      kr.html('__tt', S.text(500, 686, '当前总权值 = ' + s.total, 'vt'));
      kr.end();
    }
  });

})();
