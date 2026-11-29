/* ============================================================
   图算法 · 章节公共助手
   挂在 DSV.h.graph，供本章 16 个主题解构使用
   ------------------------------------------------------------
   本文件由 topics.js 清单保证先于本章主题加载；请勿直接修改共享助手的行为。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;

  var CAT = '图算法';

  function push(steps, code, desc, snap) { steps.push({ code: code, desc: desc, snap: snap }); }

  function clsArr(n) { var a = []; for (var i = 0; i < n; i++) { a.push(''); } return a; }

  function vmap(verts) { var m = {}; verts.forEach(function (v, i) { m[v] = i; }); return m; }

  function isNumTok(t) { return t !== '' && isFinite(Number(t)); }

  function INF() { return Infinity; }

  function distTxt(v) { return v === Infinity ? '∞' : String(v); }

  function parseGraph(str, directed) {
    var toks = String(str == null ? '' : str)
      .split(/[\s,，;；、\/|\n\r]+/)
      .filter(function (t) { return t !== ''; });
    var edges = [], seen = {}, i = 0;
    while (i < toks.length && edges.length < 40) {
      var u = toks[i++];
      if (i >= toks.length) { break; }
      var v = toks[i++];
      var w = 1;
      if (i < toks.length && isNumTok(toks[i])) {
        var nw = Number(toks[i]);
        if (isFinite(nw) && nw >= 0) { w = nw; i++; }
      }
      if (!u || !v) { continue; }
      // 无向图把 (u,v) 与 (v,u) 视为同一条边，去重
      var key = directed ? (u + '>' + v) : (u < v ? u + '-' + v : v + '-' + u);
      if (seen[key]) { continue; }
      seen[key] = 1;
      edges.push({ u: u, v: v, w: w });
    }
    var set = {};
    edges.forEach(function (e) { set[e.u] = 1; set[e.v] = 1; });
    var verts = Object.keys(set).sort();
    if (verts.length > 16) {
      var keep = {};
      verts = verts.slice(0, 16);
      verts.forEach(function (x) { keep[x] = 1; });
      edges = edges.filter(function (e) { return keep[e.u] && keep[e.v]; });
    }
    var adj = {};
    verts.forEach(function (x) { adj[x] = []; });
    edges.forEach(function (e, idx) {
      adj[e.u].push({ v: e.v, w: e.w, i: idx });
      if (!directed) { adj[e.v].push({ v: e.u, w: e.w, i: idx }); }
    });
    var weighted = false;
    edges.forEach(function (e) { if (e.w !== 1) { weighted = true; } });
    return { verts: verts, edges: edges, adj: adj, directed: !!directed, weighted: weighted };
  }

  function layout(verts) {
    var n = verts.length, pos = {}, cx = 500, cy = 280, RR = 175;
    if (!n) { return pos; }
    if (n === 1) { pos[verts[0]] = { x: cx, y: cy }; return pos; }
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + 2 * Math.PI * i / n;
      pos[verts[i]] = { x: cx + RR * Math.cos(a), y: cy + RR * Math.sin(a) };
    }
    return pos;
  }

  function drawGraph(kr, s, opt) {
    opt = opt || {};
    var verts = s.verts || [], edges = s.edges || [], pos = layout(verts), R = 23;
    var ge = kr.g('__ge', 'translate(0,0)', 'k');
    var gw = kr.g('__gw', 'translate(0,0)', 'k');
    var gn = kr.g('__gn', 'translate(0,0)', 'k');
    var i, showW = opt.showW;
    for (i = 0; i < edges.length; i++) {
      var e = edges[i], p = pos[e.u], q = pos[e.v];
      if (!p || !q) { continue; }
      var dx = q.x - p.x, dy = q.y - p.y, L = Math.sqrt(dx * dx + dy * dy) || 1;
      var ux = dx / L, uy = dy / L;
      var tail = R + 2, head = R + (s.directed ? 9 : 2);
      var cls = (s.ec && s.ec[i]) ? s.ec[i] : '';
      kr.html('e' + i, S.line(p.x + ux * tail, p.y + uy * tail, q.x - ux * head, q.y - uy * head,
        'edge ' + cls, s.directed ? ' marker-end="url(#arrow)"' : ''), ge);
      if (showW) {
        // 边权标签放在两圆之间的自由段中点；自由段太短时垂直偏移到边旁，避免压顶点
        var seg = Math.max(0, L - tail - head);
        var mx = p.x + ux * (tail + seg / 2), my = p.y + uy * (tail + seg / 2);
        var off = (seg >= 34) ? 0 : (R + 6);
        var lx = mx - uy * off, ly = my + ux * off;
        kr.html('w' + i, '<rect class="cell" x="' + (lx - 14) + '" y="' + (ly - 11) + '" width="28" height="22" rx="3"/>' +
          S.text(lx, ly, e.w, 'cell-txt'), gw);
      }
    }
    for (i = 0; i < verts.length; i++) {
      var v = verts[i], pp = pos[v];
      var vcls = (s.vc && s.vc[i]) ? s.vc[i] : '';
      var sub = (s.vsub && s.vsub[i]) ? s.vsub[i] : '';
      kr.g('v_' + v, 'translate(' + pp.x + ',' + pp.y + ')', 'k nd ' + vcls,
        S.circle(0, 0, R) + S.text(0, 0, v, '') +
        (sub ? S.text(0, (pp.y > 290 ? -(R + 15) : R + 15), sub, 'tag') : ''), gn);
    }
  }

  function base(kr, s, warnY) {
    kr.html('__t', S.text(500, 26, s.title || '', 'vt'));
    if (s.sub) { kr.html('__s', S.text(500, 48, s.sub, 'vs')); }
    if (s.directed) { kr.html('__defs', S.arrowDefs()); }
    drawGraph(kr, s, { showW: s.weighted && s.showW !== false });
    if (s.warn) { kr.html('__w', S.text(500, warnY || 508, s.warn, 'vwarn')); }
  }

  function drawRow(kr, key, label, items, y, opt) {
    opt = opt || {};
    if (!items || !items.length) { return; }
    var cw = opt.cw || 42, gap = opt.gap || 5, n = items.length;
    var total = n * cw + (n - 1) * gap;
    var x0 = Math.max(30, (1000 - total) / 2), inner = '', i;
    if (label) { inner += S.text(500, y - 26, label, 'vs'); }
    for (i = 0; i < n; i++) {
      var it = items[i] || {}, x = x0 + i * (cw + gap);
      var v = (it.v === undefined || it.v === null) ? '' : String(it.v);
      inner += '<rect class="cell ' + (it.cls || '') + '" x="' + x + '" y="' + (y - 15) +
        '" width="' + cw + '" height="30" rx="4"/>' + S.text(x + cw / 2, y, v, 'cell-txt');
      if (it.m) { inner += S.text(x + cw / 2, y + 25, it.m, 'ptr'); }
    }
    kr.html(key, inner);
  }

  function drawLines(kr, key, lines, y, step, max) {
    var inner = '', n = Math.min(lines.length, max || 99);
    for (var i = 0; i < n; i++) { inner += S.text(500, y + i * (step || 22), lines[i], 'vs'); }
    if (lines.length > n) { inner += S.text(500, y + n * (step || 22), '…… 其余 ' + (lines.length - n) + ' 项已省略', 'vs'); }
    kr.html(key, inner);
  }

  function randomEdges(dag) {
    var n = DSV.ri(6, 8), verts = [], i;
    for (i = 0; i < n; i++) { verts.push(String.fromCharCode(65 + i)); }
    var m = Math.min(DSV.ri(8, 12), Math.floor(n * (n - 1) / 2));
    var ord = DSV.shuffle(verts);          // 随机排列，作为拓扑序
    var seen = {}, lines = [];
    function add(a, b) {
      if (a === b) { return false; }
      var k = dag ? (a + '>' + b) : (a < b ? a + '-' + b : b + '-' + a);
      if (seen[k]) { return false; }
      seen[k] = 1;
      lines.push(a + ' ' + b + ' ' + DSV.ri(1, 9));
      return true;
    }
    // 先连成一棵随机生成树，保证（弱）连通
    for (i = 1; i < n; i++) { add(ord[DSV.ri(0, i - 1)], ord[i]); }
    // 再补足到 m 条边
    var guard = 0;
    while (lines.length < m && guard++ < 400) {
      var a = DSV.ri(0, n - 1), b = DSV.ri(0, n - 1);
      if (a === b) { continue; }
      if (a > b) { var t = a; a = b; b = t; }
      add(ord[a], ord[b]);
    }
    return DSV.shuffle(lines).join('\n');
  }

  var G6 = 'A B 4\nA C 2\nB C 1\nB D 5\nC D 8\nC E 3\nD E 2\nD F 6\nE F 7';

  var G3 = 'A B 4\nA C 2\nB C 1';

  var GT = 'A B\nA C\nB D\nB E\nC F\nC G';

  var G5 = 'A B 3\nA C 8\nB C 2\nB D 5\nC D 4\nC E 6\nD E 9';

  var DAG1 = 'A B\nA C\nB D\nC D\nC E\nD F\nE F';

  var DAG2 = 'A C\nB C\nB D\nC E\nD E\nE F';

  var CYC = 'A B\nB C\nC A\nC D\nD E';

  function inEdges(def) {
    return { key: 'edges', label: '边表', def: def, multiline: true, hint: '一行一条边：u v w（w 可省略则默认 1），支持多行' };
  }

  function inStart(def) {
    return { key: 'start', label: '起点', def: def || 'A', hint: '顶点名，缺省取字典序第一个顶点' };
  }

  function inEnd(def) {
    return { key: 'end', label: '终点', def: def || 'F', hint: '顶点名，缺省取字典序最后一个顶点' };
  }

  function rndVal(dag) { return { edges: randomEdges(dag), start: 'A' }; }

  function aStar(graph, start, end, h) {
    var verts = graph.verts, vi = vmap(verts), n = verts.length;
    if (vi[start] == null || vi[end] == null) {
      return { found: false, path: [], cost: Infinity };
    }
    var g = [], f = [], prev = [], inOpen = [], inClosed = [], i;
    for (i = 0; i < n; i++) { g.push(INF()); f.push(INF()); prev.push(null); inOpen.push(false); inClosed.push(false); }
    var s = vi[start], t = vi[end];
    g[s] = 0; f[s] = h(start); inOpen[s] = true;
    while (true) {
      // 从开放列表中取出 f = g + h 最小的顶点（线性扫描；工程可用二叉堆 O(log n)）
      var u = -1, bestF = INF();
      for (i = 0; i < n; i++) { if (inOpen[i] && f[i] < bestF) { bestF = f[i]; u = i; } }
      if (u < 0) { break; }                                   // 开放列表空 → 终点不可达
      inOpen[u] = false; inClosed[u] = true;
      if (u === t) { break; }                                 // 到达终点
      var nb = graph.adj[verts[u]] || [];
      for (i = 0; i < nb.length; i++) {
        var w = nb[i].v, wt = nb[i].w, wi = vi[w];
        if (inClosed[wi]) { continue; }                       // 已确定最优，不再松弛
        var tg = g[u] + wt;                                   // 经过 u 到达 w 的 tentative 代价
        if (tg < g[wi]) {
          prev[wi] = u;
          g[wi] = tg;
          f[wi] = tg + h(w);
          inOpen[wi] = true;
        }
      }
    }
    if (g[t] === INF()) { return { found: false, path: [], cost: Infinity }; }
    // 沿前驱回溯路径
    var path = [], cur = t;
    while (cur !== null) { path.unshift(verts[cur]); cur = prev[cur]; }
    if (path[0] !== start) { return { found: false, path: [], cost: Infinity }; }
    return { found: true, path: path, cost: g[t] };
  }

  DSV.aStar = aStar;

  DSV.parseGraph = parseGraph;

  /* ---------------- 导出给本章主题 ---------------- */
  DSV.h.graph = {
    CAT: CAT,
    push: push,
    clsArr: clsArr,
    vmap: vmap,
    isNumTok: isNumTok,
    INF: INF,
    distTxt: distTxt,
    parseGraph: parseGraph,
    layout: layout,
    drawGraph: drawGraph,
    base: base,
    drawRow: drawRow,
    drawLines: drawLines,
    randomEdges: randomEdges,
    G6: G6,
    G3: G3,
    GT: GT,
    G5: G5,
    DAG1: DAG1,
    DAG2: DAG2,
    CYC: CYC,
    inEdges: inEdges,
    inStart: inStart,
    inEnd: inEnd,
    rndVal: rndVal,
    aStar: aStar
  };
})();
