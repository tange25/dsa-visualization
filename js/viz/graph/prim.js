/* ============================================================
   图算法 · Prim 最小生成树（prim）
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
      base = H.base, drawRow = H.drawRow, randomEdges = H.randomEdges, G6 = H.G6, G3 = H.G3,
      G5 = H.G5, inEdges = H.inEdges, inStart = H.inStart, rndVal = H.rndVal;

  DSV.register({
    id: 'prim', name: 'Prim 最小生成树', category: CAT,
    desc: '从起点开始，每次在所有「一端已在树中、另一端不在树中」的跨切边里挑权值最小的一条加入生成树，直到含全部顶点。时间 O(V·E)（数组实现），二叉堆可优化到 O(E logV)。',
    viewBox: '0 0 1000 700',
    code: [
      'Prim(G, s):',
      '  inTree[s] = true; MST = []; total = 0',
      '  while |MST| < |V| - 1:',
      '    在所有 u∈树、v∉树 的边中找权值最小的 (u,v,w)',
      '    if 找不到: 图不连通，结束',
      '    MST.add((u,v,w)); inTree[v] = true; total += w',
      '  return MST, total'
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
      var inTree = [], vc = clsArr(n), ec = clsArr(m), mst = [], total = 0;
      var curEdge = -1, curCls = '';
      for (i = 0; i < n; i++) { inTree.push(false); }
      function snap(sub) {
        var e = ec.slice();
        if (curEdge >= 0) { e[curEdge] = curCls || 'hl'; }
        return {
          verts: g.verts, edges: g.edges, vc: vc.slice(), ec: e, vsub: [],
          directed: false, weighted: true, title: 'Prim 最小生成树（起点 ' + start + '）',
          sub: sub || '', warn: '',
          edgesRow: mst.map(function (ei) { return { v: g.edges[ei].u + '-' + g.edges[ei].v, cls: 'path', m: String(g.edges[ei].w) }; }),
          total: total
        };
      }
      inTree[vi[start]] = true; vc[vi[start]] = 'path';
      push(st, [0, 1], '初始化：把起点 ' + start + ' 放入已选集合（紫色），生成树边集为空，总权值 0',
        snap('已选集合 = {' + start + '}'));
      var round = 0;
      while (mst.length < n - 1) {
        round++;
        var best = -1, bw = INF(), cnt = 0;
        push(st, [2], '第 ' + round + ' 轮：已选集合 = {' + g.verts.filter(function (x, k) { return inTree[k]; }).join('，') +
          '}，开始扫描所有跨切边', snap('第 ' + round + ' 轮：扫描跨切边'));
        for (i = 0; i < m; i++) {
          var e = g.edges[i], iu = vi[e.u], iv = vi[e.v];
          var tu = inTree[iu], tv = inTree[iv];
          if (tu === tv) {
            curEdge = i; curCls = '';
            push(st, [3], '检查边 ' + e.u + '—' + e.v + '（权 ' + e.w + '）：两端' +
              (tu ? '都在树内' : '都不在树内') + '，不是跨切边，跳过', snap('跳过 ' + e.u + '—' + e.v));
            curEdge = -1;
            continue;
          }
          cnt++;
          curEdge = i; curCls = 'hl';
          push(st, [3], '检查跨切边 ' + e.u + '—' + e.v + '（权 ' + e.w + '）：候选最小 = ' +
            (bw === INF() ? '—' : bw) + ' → ' + (e.w < bw ? ('更新为 ' + e.w) : ('仍为 ' + bw)),
            snap('检查 ' + e.u + '—' + e.v + '（权 ' + e.w + '）'));
          if (e.w < bw) { bw = e.w; best = i; }
          curEdge = -1;
        }
        if (best < 0 || cnt === 0) {
          push(st, [4], '没有找到任何跨切边：图不连通，只能得到最小生成森林（已加入 ' + mst.length + ' 条边）',
            snap('图不连通'));
          break;
        }
        var be = g.edges[best];
        var bu = inTree[vi[be.u]] ? be.u : be.v;
        var bv = inTree[vi[be.u]] ? be.v : be.u;
        curEdge = best; curCls = 'swap'; vc[vi[bv]] = 'swap';
        push(st, [3], '第 ' + round + ' 轮选中权值最小的跨切边 ' + be.u + '—' + be.v + '（权 ' + be.w +
          '），把新顶点 ' + bv + ' 接入生成树', snap('选中 ' + be.u + '—' + be.v + '（权 ' + be.w + '）'));
        mst.push(best); ec[best] = 'path'; inTree[vi[bv]] = true; vc[vi[bv]] = 'path'; total += be.w;
        curEdge = best; curCls = 'path';
        push(st, [5], '边 ' + be.u + '—' + be.v + ' 已加入最小生成树，已选集合 = {' +
          g.verts.filter(function (x, k) { return inTree[k]; }).join('，') + '}，当前总权值 = ' + total,
          snap('已加入 ' + mst.length + ' 条边，总权值 ' + total));
        curEdge = -1;
      }
      push(st, [6], '最小生成树构造完成：共 ' + mst.length + ' 条边，总权值 = ' + total + '：' +
        mst.map(function (ei) { return g.edges[ei].u + '-' + g.edges[ei].v + '(' + g.edges[ei].w + ')'; }).join('，'),
        snap('最小生成树完成'));
      return st;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__e', S.text(500, 300, '（尚未开始，点击「开始演示」构造最小生成树）', 'vs')); kr.end(); return; }
      base(kr, s, 508);
      drawRow(kr, '__mst', '已加入生成树的边（格子下方为权值）', s.edgesRow, 570, { cw: 52 });
      kr.html('__tt', S.text(500, 640, '当前总权值 = ' + s.total, 'vt'));
      kr.end();
    }
  });

})();
