/* ============================================================
   图算法 · 欧拉回路（Hierholzer）（grp-euler）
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
      inEdges = H.inEdges;

  DSV.register({
    id: 'grp-euler', name: '欧拉回路（Hierholzer）', category: CAT,
    desc: '无向图存在欧拉回路 ⟺ 连通且所有顶点度数为偶数；恰有两个奇度顶点时存在欧拉路径（从一个奇点走到另一个）。Hierholzer：从起点出发沿未走过的边一直走，走不动时把当前顶点拼到回路最前面并回溯，直到用完所有边。时间 O(V+E)。',
    viewBox: '0 0 1000 740',
    code: [
      'Hierholzer(G):',
      '  检查度数：全偶→回路；恰 2 奇度→路径',
      '  stack = [起点]',
      '  while stack 非空:',
      '    u = 栈顶；若还有未走的边 (u,v):',
      '      标记该边已用；push(v)',
      '    else:',
      '      pop(u)，把 u 拼到回路最前面'
    ],
    inputs: [inEdges('A B\nA C\nB C\nC D\nD E\nC E')],
    samples: [
      { label: '示例：存在欧拉回路', values: { edges: 'A B\nA C\nB C\nC D\nD E\nC E' } },
      { label: '示例：存在欧拉路径（两个奇点）', values: { edges: 'A B\nB C\nC D' } },
      { label: '示例：不连通（无解）', values: { edges: 'A B\nB C\nC A\nD E' } }
    ],
    random: function () {
      var n = DSV.ri(5, 7), verts = [], i;
      for (i = 0; i < n; i++) { verts.push(String.fromCharCode(65 + i)); }
      var lines = [];
      for (i = 0; i < n; i++) { lines.push(verts[i] + ' ' + verts[(i + 1) % n]); }
      var c = DSV.ri(1, 2);
      for (i = 0; i < c; i++) {
        var a = DSV.ri(0, n - 1), b = DSV.ri(0, n - 1);
        if (a !== b) { lines.push(verts[a] + ' ' + verts[b]); }
      }
      return { edges: lines.join('\n') };
    },
    run: function (v) {
      var g = parseGraph(v.edges, false);
      if (!g.verts.length) { return []; }
      var st = [], n = g.verts.length, vi = vmap(g.verts), m = g.edges.length, i;
      var deg = [];
      for (i = 0; i < n; i++) { deg.push(0); }
      g.edges.forEach(function (e) { deg[vi[e.u]]++; deg[vi[e.v]]++; });
      var vc = clsArr(n), ec = clsArr(m), used = [];
      for (i = 0; i < m; i++) { used.push(false); }
      function snap(sub) {
        var vs = [];
        for (var t = 0; t < n; t++) { vs[t] = '度 ' + deg[t]; }
        return {
          verts: g.verts, edges: g.edges, vc: vc.slice(), ec: ec.slice(), vsub: vs,
          directed: false, weighted: false, title: '欧拉回路 Hierholzer（无向图）',
          sub: sub || '', warn: ''
        };
      }
      /* ---- 度条件检查 ---- */
      var odd = [];
      for (i = 0; i < n; i++) { if (deg[i] % 2 === 1) { odd.push(i); vc[i] = 'compare'; } }
      push(st, [1], '第一步检查度数：' + g.verts.map(function (x, k) { return x + '=' + deg[k]; }).join('，') +
        '。奇度顶点有 ' + odd.length + ' 个：' + (odd.length ? odd.map(function (x) { return g.verts[x]; }).join('，') : '无'),
        snap('度数检查'));
      if (odd.length === 1 || odd.length > 2) {
        var s0 = snap('无解');
        s0.warn = '奇度顶点数 = ' + odd.length + '，既不是 0 也不是 2，不存在欧拉路径/回路！';
        push(st, [1], '奇度顶点数 = ' + odd.length + '，不满足「0 个或 2 个」的必要条件，图中不存在欧拉路径或回路', s0);
        return st;
      }
      if (odd.length === 2) {
        push(st, [1], '恰有 2 个奇度顶点（' + g.verts[odd[0]] + '、' + g.verts[odd[1]] + '），存在欧拉路径：' +
          '必须从其中一个奇点出发、另一个结束', snap('欧拉路径：从 ' + g.verts[odd[0]] + ' 出发'));
      } else {
        push(st, [1], '所有顶点度数都是偶数，存在欧拉回路：可从任意顶点出发（取字典序第一个 ' + g.verts[0] + '）',
          snap('欧拉回路'));
      }
      /* ---- 连通性粗检：从起点做一次 DFS ---- */
      var start = odd.length === 2 ? odd[0] : 0;
      var seen = {};
      (function flood(u) {
        if (seen[u]) { return; }
        seen[u] = true;
        (g.adj[u] || []).forEach(function (e) { flood(e.v); });
      })(g.verts[start]);
      for (i = 0; i < n; i++) {
        if (!seen[g.verts[i]]) {
          var s1 = snap('不连通');
          s1.warn = '图不连通：' + g.verts[i] + ' 与起点 ' + g.verts[start] + ' 不连通，无欧拉路径！';
          push(st, [1], '从起点 ' + g.verts[start] + ' 出发遍历不到顶点 ' + g.verts[i] +
            '：各边所在的连通块互相分离，即使度数满足条件也不存在欧拉路径', s1);
          return st;
        }
      }
      /* ---- Hierholzer ---- */
      var stack = [g.verts[start]], route = [];
      push(st, [2], '开始 Hierholzer：当前路径栈 = [' + g.verts[start] + ']，回路列表为空', snap('出发'));
      var guard = 0;
      while (stack.length && guard++ < 400) {
        var u = stack[stack.length - 1];
        /* 找一条未走过的关联边 */
        var found = -1;
        var nb = g.adj[u] || [];
        for (var t = 0; t < nb.length; t++) {
          if (!used[nb[t].i]) { found = nb[t].i; break; }
        }
        if (found >= 0) {
          var e = g.edges[found];
          var other = (e.u === u) ? e.v : e.u;
          used[found] = true; ec[found] = 'hl'; vc[vi[u]] = 'active'; vc[vi[other]] = 'compare';
          push(st, [4, 5], '从 ' + u + ' 沿未走过的边走到 ' + other + '，标记该边已用，' + other + ' 压入路径栈（栈 = [' +
            stack.concat(other).join(' ') + ']）', snap('边 ' + u + '—' + other + ' 已走'));
          stack.push(other);
          ec[found] = 'done';
        } else {
          stack.pop(); vc[vi[u]] = 'done';
          route.unshift(u);
          push(st, [6, 7], '到了 ' + u + '，它的边都走过了（死路）：把 ' + u + ' 拼到回路列表最前面。回退一步继续找',
            snap('死路：把 ' + u + ' 拼入回路'));
        }
      }
      /* 最终把走过的边标为 path */
      for (i = 0; i < m; i++) { ec[i] = used[i] ? 'path' : 'dead dim'; }
      vc = clsArr(n);
      push(st, [7], '全部边用完，Hierholzer 结束。得到' + (odd.length ? '欧拉路径' : '欧拉回路') + '：' +
        route.join(' → ') + (odd.length ? '' : ' → ' + route[0]) + '（共经过 ' + m + ' 条边）。金色边 = 回路中的边。',
        snap(odd.length ? '欧拉路径完成' : '欧拉回路完成'));
      return st;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__e', S.text(500, 300, '（尚未开始，点击「开始演示」求欧拉回路）', 'vs')); kr.end(); return; }
      base(kr, s, 706);
      kr.html('__note', S.text(500, 560, '顶点下方标注度数；金色边 = 欧拉路径上的边，灰色边 = 未使用（或图不连通部分）', 'vs'));
      kr.end();
    }
  });

})();
