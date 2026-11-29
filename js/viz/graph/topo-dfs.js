/* ============================================================
   图算法 · 拓扑排序（DFS 法）（topo-dfs）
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
    id: 'topo-dfs', name: '拓扑排序（DFS 法）', category: CAT,
    desc: '本算法固定按有向图处理：每条 "u v" 解释为一条有向边 u → v。对有向无环图做深度优先搜索，按完成时间 f 递减（即逆后序）输出即为拓扑序；DFS 中遇到灰色结点说明有回边、图中存在环。时间 O(V+E)。',
    viewBox: '0 0 1000 700',
    code: [
      'topoSortByDFS(G):',
      '  S = 空栈                          // 结果栈',
      '  for s in V: if color[s] == 白: DFS-Visit(s)',
      '  依次弹出 S 得到拓扑序（f 从大到小）',
      '',
      'DFS-Visit(u):',
      '  color[u] = 灰',
      '  for v in adj[u]:                  // u → v',
      '    if color[v] == 灰: 发现回边，存在环',
      '    if color[v] == 白: DFS-Visit(v)',
      '  color[u] = 黑; f[u] = ++time',
      '  S.push(u)                         // 完成后压栈'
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
      var color = {}, d = {}, f = {}, stack = [], rstack = [], order = [];
      var vc = clsArr(n), ec = clsArr(m), timer = 0, hasCycle = false;
      for (i = 0; i < n; i++) { color[g.verts[i]] = 'white'; d[g.verts[i]] = 0; f[g.verts[i]] = 0; }
      function snap(sub) {
        var vs = [];
        for (var t = 0; t < n; t++) {
          var x = g.verts[t];
          vs[t] = 'f=' + (f[x] ? f[x] : '·');
        }
        return {
          verts: g.verts, edges: g.edges, vc: vc.slice(), ec: ec.slice(), vsub: vs,
          directed: true, weighted: g.weighted, title: '拓扑排序 · DFS 法（按完成时间 f 递减输出）',
          sub: sub || '', warn: '',
          stack: stack.map(function (x, k) { return { v: x, cls: k === stack.length - 1 ? 'active' : 'compare' }; }),
          rstack: rstack.map(function (x) { return { v: x, cls: 'path' }; }),
          order: order.map(function (x) { return { v: x, cls: 'done' }; })
        };
      }
      function dfs(u) {
        color[u] = 'gray'; d[u] = ++timer; stack.push(u); vc[vi[u]] = 'active';
        push(st, [5], '进入 ' + u + '：置为灰色并压入递归栈，栈 = [' + stack.join(' ') + ']', snap('递归深入 ' + u));
        var nb = g.adj[u] || [];
        for (var t = 0; t < nb.length; t++) {
          var w = nb[t].v, ei = nb[t].i;
          ec[ei] = 'hl';
          if (color[w] === 'gray') {
            hasCycle = true; ec[ei] = 'swap';
            var s2 = snap('发现回边');
            s2.warn = '发现回边 ' + u + ' → ' + w + '：图中存在环，无法拓扑排序！';
            push(st, [8], '检查有向边 ' + u + ' → ' + w + '：' + w + ' 仍是灰色（在递归栈中），这是回边，说明图中存在环', s2);
          } else if (color[w] === 'white') {
            push(st, [9], '检查有向边 ' + u + ' → ' + w + '：' + w + ' 尚未访问，递归进入 ' + w, snap('递归进入 ' + w));
            ec[ei] = 'path';
            dfs(w);
          } else {
            push(st, [7], '检查有向边 ' + u + ' → ' + w + '：' + w + ' 已完成（黑色），是前向边或横叉边，直接跳过',
              snap('跳过已完成的 ' + w));
            ec[ei] = '';
          }
        }
        color[u] = 'black'; f[u] = ++timer; vc[vi[u]] = 'done'; stack.pop(); rstack.push(u);
        push(st, [10, 11], u + ' 的所有后继处理完：置为黑色，完成时间 f[' + u + '] = ' + f[u] + '，把 ' + u + ' 压入结果栈',
          snap(u + ' 完成并压入结果栈'));
      }
      push(st, [0, 1], '初始化：结果栈为空，所有顶点为白色，准备逐个做深度优先搜索', snap('初始化'));
      for (i = 0; i < n; i++) {
        if (color[g.verts[i]] === 'white') {
          push(st, [2], '顶点 ' + g.verts[i] + ' 仍是白色，从它开始一次深度优先搜索', snap('从 ' + g.verts[i] + ' 开始'));
          dfs(g.verts[i]);
        }
      }
      if (hasCycle) {
        var s4 = snap('存在环，无法拓扑排序');
        s4.warn = '图中存在环，无法拓扑排序！';
        push(st, [3], '深度优先搜索中发现了回边，图中存在环，无法得到拓扑序列', s4);
        return st;
      }
      push(st, [3], '深度优先搜索全部结束，结果栈（栈底→栈顶）= [' + rstack.join('，') + ']，开始依次弹出',
        snap('开始弹出结果栈'));
      for (i = rstack.length - 1; i >= 0; i--) {
        order.push(rstack[i]);
        var s3 = snap('弹出 ' + rstack[i]);
        s3.rstack = rstack.slice(0, i).map(function (x) { return { v: x, cls: 'path' }; });
        push(st, [3], '弹出栈顶 ' + rstack[i] + '（f = ' + f[rstack[i]] + '），加入拓扑序列：' + order.join(' → '), s3);
      }
      push(st, [3], '拓扑排序完成：' + order.join(' → '), snap('拓扑排序完成'));
      return st;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__e', S.text(500, 300, '（尚未开始，点击「开始演示」运行拓扑排序）', 'vs')); kr.end(); return; }
      base(kr, s, 508);
      drawRow(kr, '__st', '递归栈（右端为栈顶 = 当前顶点）', s.stack, 550, { cw: 44 });
      drawRow(kr, '__rs', '结果栈（左端为栈底，右端为栈顶）', s.rstack, 628, { cw: 44 });
      drawRow(kr, '__od', '拓扑序列（按 f 递减依次弹出）', s.order, 686, { cw: 44 });
      kr.end();
    }
  });

})();
