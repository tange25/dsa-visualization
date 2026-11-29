/* ============================================================
   图算法 · 关键路径（AOE 网）（grp-aoe）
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
      drawRow = H.drawRow, randomEdges = H.randomEdges, CYC = H.CYC, inEdges = H.inEdges;

  DSV.register({
    id: 'grp-aoe', name: '关键路径（AOE 网）', category: CAT,
    desc: 'AOE 网是带权有向无环图：顶点=事件，边=活动，权=持续时间。ve[v]=事件 v 的最早发生时间（前驱 ve+权 的最大值），vl[v]=最迟发生时间（后继 vl−权 的最小值）；满足 ve[u]+w==vl[v] 的活动是关键活动，串联起来就是关键路径，其长度=工程最短工期。先拓扑排序，再双向递推，时间 O(V+E)，空间 O(V)。',
    viewBox: '0 0 1000 740',
    code: [
      'criticalPath(G):',
      '  求拓扑序 topo',
      '  ve[v] = 0；按 topo 正序：',
      '    ve[v] = max(ve[u] + w(u→v))',
      '  vl[v] = ve[终点]；按 topo 逆序：',
      '    vl[u] = min(vl[v] - w(u→v))',
      '  关键活动：ve[u] + w == vl[v]',
      '  关键路径长度 = ve[终点]'
    ],
    inputs: [inEdges('A B 3\nA C 2\nB D 5\nC D 1\nB E 4\nD F 2\nE F 6\nC G 3\nG F 1')],
    samples: [
      { label: '示例：7 事件 AOE 网', values: { edges: 'A B 3\nA C 2\nB D 5\nC D 1\nB E 4\nD F 2\nE F 6\nC G 3\nG F 1' } },
      { label: '示例：两条关键路径并列', values: { edges: 'A B 2\nA C 4\nB C 1\nB D 4\nC D 2' } },
      { label: '示例：含环（无法求关键路径）', values: { edges: CYC + '\nC D 2' } }
    ],
    random: function () { return { edges: randomEdges(true) }; },
    run: function (v) {
      var g = parseGraph(v.edges, true);
      if (!g.verts.length) { return []; }
      var st = [], n = g.verts.length, vi = vmap(g.verts), m = g.edges.length, i;
      var indeg = [];
      for (i = 0; i < n; i++) { indeg.push(0); }
      g.edges.forEach(function (e) { indeg[vi[e.v]]++; });
      var ve = [], vl = [], vc = clsArr(n), ec = clsArr(m);
      for (i = 0; i < n; i++) { ve.push(0); vl.push(0); }
      function snap(sub) {
        var vs = [];
        for (var t = 0; t < n; t++) { vs[t] = 've=' + ve[t] + ' / vl=' + vl[t]; }
        return {
          verts: g.verts, edges: g.edges, vc: vc.slice(), ec: ec.slice(), vsub: vs,
          directed: true, weighted: true, title: '关键路径 AOE（有向带权 DAG）',
          sub: sub || '', warn: '', ve: ve.slice(), vl: vl.slice()
        };
      }
      push(st, [0, 1], '初始化：共 ' + n + ' 个事件（顶点）、' + m + ' 项活动（边，权=持续时间），ve 全部置 0。第一步先求拓扑序',
        snap('第一步：求拓扑序'));
      var indeg2 = indeg.slice(), q = [], topo = [];
      for (i = 0; i < n; i++) { if (indeg2[i] === 0) { q.push(i); } }
      while (q.length) {
        var u = q.shift();
        topo.push(u); vc[u] = 'active';
        push(st, [1], '取入度为 0 的事件 ' + g.verts[u] + '，加入拓扑序列：' +
          topo.map(function (x) { return g.verts[x]; }).join(' → '), snap('输出事件 ' + g.verts[u]));
        vc[u] = 'done';
        var nb = g.adj[g.verts[u]] || [];
        for (var t = 0; t < nb.length; t++) {
          var w = nb[t].v, wi = vi[w], ei = nb[t].i;
          indeg2[wi]--; ec[ei] = 'done';
          push(st, [1], '删去活动 ' + g.verts[u] + ' → ' + w + '，事件 ' + w + ' 的入度变为 ' + indeg2[wi] +
            (indeg2[wi] === 0 ? '（变为 0，可以入队）' : ''), snap('删边 ' + g.verts[u] + '→' + w));
          if (indeg2[wi] === 0) { q.push(wi); }
        }
      }
      if (topo.length < n) {
        var cyc = [];
        for (i = 0; i < n; i++) { if (topo.indexOf(i) < 0) { cyc.push(g.verts[i]); vc[i] = 'dead'; } }
        var s0 = snap('存在环');
        s0.warn = '图中存在环，不是 AOE 网！剩余事件：' + cyc.join('，');
        push(st, [1], '队列已空但只排出 ' + topo.length + '/' + n + ' 个事件，剩余 ' + cyc.join('，') +
          ' 的入度始终不为 0，说明图中有环，无法求关键路径', s0);
        return st;
      }
      /* ---- 正向求 ve ---- */
      push(st, [2, 3], '拓扑序：' + topo.map(function (x) { return g.verts[x]; }).join(' → ') +
        '。开始按拓扑序正序求最早发生时间 ve[v] = max{ ve[u] + w(u→v) }，源点 ve=0', snap('第二步：求 ve[]'));
      for (var k = 0; k < topo.length; k++) {
        var u2 = topo[k]; vc[u2] = 'active';
        var nb2 = g.adj[g.verts[u2]] || [];
        for (var t2 = 0; t2 < nb2.length; t2++) {
          var e2 = nb2[t2], wi2 = vi[e2.v], ei2 = e2.i;
          var cand = ve[u2] + e2.w;
          ec[ei2] = 'hl';
          if (cand > ve[wi2]) {
            push(st, [3], '活动 ' + g.verts[u2] + ' → ' + e2.v + '（权 ' + e2.w + '）：ve[' + g.verts[u2] + ']+w = ' +
              ve[u2] + '+' + e2.w + ' = ' + cand + '，刷新 ve[' + e2.v + '] = ' + cand, snap('更新 ve[' + e2.v + ']=' + cand));
            ve[wi2] = cand; ec[ei2] = 'path';
          } else {
            push(st, [3], '活动 ' + g.verts[u2] + ' → ' + e2.v + '（权 ' + e2.w + '）：' + ve[u2] + '+' + e2.w + ' = ' +
              cand + ' ≤ ve[' + e2.v + '] = ' + ve[wi2] + '，不能提前，不刷新', snap('ve[' + e2.v + '] 保持 ' + ve[wi2]));
            ec[ei2] = '';
          }
        }
        vc[u2] = 'done';
      }
      /* ---- 逆向求 vl ---- */
      var sink = topo[topo.length - 1];
      for (i = 0; i < n; i++) { vl[i] = ve[sink]; }
      vc = clsArr(n); ec = clsArr(m);
      push(st, [4], '最早时间 ve 全部求出：工程终点 ' + g.verts[sink] + ' 的最早时间 = ' + ve[sink] +
        '。开始按拓扑序逆序求最迟时间 vl[u] = min{ vl[v] - w(u→v) }，先令所有 vl = ve[终点] = ' + ve[sink],
        snap('第三步：求 vl[]'));
      for (k = topo.length - 1; k >= 0; k--) {
        var u3 = topo[k]; vc[u3] = 'active';
        for (i = 0; i < m; i++) {
          var e3 = g.edges[i];
          if (vi[e3.v] !== u3) { continue; }
          var ui3 = vi[e3.u];
          ec[i] = 'hl';
          var cand2 = vl[u3] - e3.w;
          if (cand2 < vl[ui3]) {
            push(st, [5], '活动 ' + e3.u + ' → ' + e3.v + '（权 ' + e3.w + '）：vl[' + e3.v + ']-w = ' +
              vl[u3] + '-' + e3.w + ' = ' + cand2 + '，刷新 vl[' + e3.u + '] = ' + cand2, snap('更新 vl[' + e3.u + ']=' + cand2));
            vl[ui3] = cand2; ec[i] = 'swap';
          } else {
            push(st, [5], '活动 ' + e3.u + ' → ' + e3.v + '（权 ' + e3.w + '）：' + vl[u3] + '-' + e3.w + ' = ' +
              cand2 + ' ≥ vl[' + e3.u + '] = ' + vl[ui3] + '，不必推迟，不刷新', snap('vl[' + e3.u + '] 保持 ' + vl[ui3]));
            ec[i] = '';
          }
        }
        vc[u3] = 'done';
      }
      /* ---- 关键活动判定 ---- */
      var crit = [];
      for (i = 0; i < m; i++) {
        var e4 = g.edges[i];
        if (ve[vi[e4.u]] + e4.w === vl[vi[e4.v]]) { crit.push(i); ec[i] = 'path'; }
        else { ec[i] = ''; }
      }
      vc = clsArr(n);
      for (i = 0; i < n; i++) { if (ve[i] === vl[i]) { vc[i] = 'path'; } }
      push(st, [6, 7], 've 与 vl 都求完了。逐活动判断 ve[u]+w == vl[v]：关键活动 = ' +
        (crit.length ? crit.map(function (x) { return g.edges[x].u + '→' + g.edges[x].v; }).join('，') : '（没有）') +
        '。金色边=关键活动，金色事件=ve==vl；关键路径总工期 = ve[终点] = ' + ve[sink], snap('关键路径已标出'));
      return st;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__e', S.text(500, 300, '（尚未开始，点击「开始演示」求关键路径）', 'vs')); kr.end(); return; }
      base(kr, s, 706);
      var vr = [], lr = [];
      for (var i = 0; i < s.verts.length; i++) {
        vr.push({ v: String(s.ve[i]), cls: s.ve[i] === s.vl[i] ? 'path' : '', m: s.verts[i] });
        lr.push({ v: String(s.vl[i]), cls: s.ve[i] === s.vl[i] ? 'path' : '', m: s.verts[i] });
      }
      drawRow(kr, '__ve', 've：事件最早发生时间（格子下方是事件名）', vr, 556, { cw: 44 });
      drawRow(kr, '__vl', 'vl：事件最迟发生时间', lr, 632, { cw: 44 });
      kr.html('__cp', S.text(500, 694, '金色 = 关键活动 / 关键事件（ve[u]+w == vl[v]），关键路径长度 = 工程最短工期', 'vs'));
      kr.end();
    }
  });

})();
