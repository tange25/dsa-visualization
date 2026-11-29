/* ============================================================
   图算法 · 匈牙利算法（二分匹配）（grp-hungarian）
   自原 js/viz-graph.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.graph;
  var CAT = H.CAT, push = H.push, isNumTok = H.isNumTok, parseGraph = H.parseGraph,
      inEdges = H.inEdges;

  DSV.register({
    id: 'grp-hungarian', name: '匈牙利算法（二分匹配）', category: CAT,
    desc: '二分图两边顶点分两列。依次为左部每个顶点 u 找匹配：沿边试探右部 r——r 未匹配就直接配对；r 已匹配给别人，就尝试给那个人重新找一条出路（增广路）。找到增广路则匹配数 +1。时间 O(V·E)，空间 O(V+E)。',
    viewBox: '0 0 1000 640',
    code: [
      'Hungarian(G):',
      '  matchR[r] = null',
      '  for u in 左部:',
      '    visited = 空（右部本轮访问标记）',
      '    if tryMatch(u): 匹配数 +1',
      '',
      'tryMatch(u):',
      '  for r in adj[u]:',
      '    if r 未访问:',
      '      visited[r] = true',
      '      if matchR[r] == null or tryMatch(matchR[r]):',
      '        matchR[r] = u; return true',
      '  return false'
    ],
    inputs: [inEdges('A X\nA Y\nB X\nB Z\nC Y\nC Z')],
    samples: [
      { label: '示例：3×3 二分图', values: { edges: 'A X\nA Y\nB X\nB Z\nC Y\nC Z' } },
      { label: '示例：链式匹配', values: { edges: 'A X\nB X\nC X\nC Y' } },
      { label: '示例：完整匹配', values: { edges: 'A X\nA Z\nB Y\nC X\nC Z' } }
    ],
    random: function () {
      var L = ['A', 'B', 'C', 'D'], R = ['W', 'X', 'Y', 'Z'];
      var lines = [], i, j;
      for (i = 0; i < L.length; i++) {
        var k = DSV.ri(1, 2);
        var rr = DSV.shuffle(R);
        for (j = 0; j < k; j++) { lines.push(L[i] + ' ' + rr[j]); }
      }
      return { edges: lines.join('\n') };
    },
    run: function (v) {
      var g = parseGraph(v.edges, false);
      if (!g.verts.length) { return []; }
      /* 从边表分出左部/右部：按出现顺序，所有 "u" 当左部，"v" 当右部 */
      var left = [], right = {};
      g.edges.forEach(function (e) {
        if (left.indexOf(e.u) < 0) { left.push(e.u); }
        right[e.v] = 1;
      });
      var Rlist = Object.keys(right).sort();
      var st = [], matchR = {}, matchL = {}, i, j;
      left.forEach(function (l) { matchL[l] = null; });
      Rlist.forEach(function (r) { matchR[r] = null; });
      var visits = {};   // 本轮右部访问标记
      var curEdges = {}; // edge idx -> cls
      for (i = 0; i < g.edges.length; i++) { curEdges[i] = ''; }
      function posOf(x, isLeft) {
        var arr = isLeft ? left : Rlist;
        var k = arr.indexOf(x);
        var cnt = arr.length;
        var y = cnt === 1 ? 300 : 150 + k * (300 / (cnt - 1));
        return { x: isLeft ? 220 : 780, y: y };
      }
      function snap(sub) {
        var es = [];
        for (var k = 0; k < g.edges.length; k++) {
          var e = g.edges[k], pl = posOf(e.u, true), pr = posOf(e.v, false);
          es.push({ lx: pl.x, ly: pl.y, rx: pr.x, ry: pr.y, cls: curEdges[k] });
        }
        var ls = [], rs = [];
        for (var a = 0; a < left.length; a++) { ls.push({ name: left[a], x: posOf(left[a], true).x, y: posOf(left[a], true).y, cls: matchL[left[a]] ? 'path' : '' }); }
        for (var b = 0; b < Rlist.length; b++) { rs.push({ name: Rlist[b], x: posOf(Rlist[b], false).x, y: posOf(Rlist[b], false).y, cls: matchR[Rlist[b]] ? 'path' : '' }); }
        return {
          title: '匈牙利算法 · 二分图最大匹配（左部 ' + left.length + ' 个，右部 ' + Rlist.length + ' 个）',
          sub: sub || '', warn: '', left: ls, right: rs, edges: es,
          matched: left.filter(function (l) { return matchL[l]; }).map(function (l) { return l + '—' + matchL[l]; })
        };
      }
      function refreshEdges() {
        for (var k = 0; k < g.edges.length; k++) {
          var e = g.edges[k];
          curEdges[k] = (matchL[e.u] === e.v) ? 'path' : '';
        }
      }
      function tryMatch(u, depth) {
        var nb = g.adj[u] || [];
        for (var t = 0; t < nb.length; t++) {
          var r = nb[t].v, ei = nb[t].i;
          curEdges[ei] = 'hl';
          if (visits[r]) {
            push(st, [8, 9], u + ' → ' + r + '：' + r + ' 本轮已访问过（避免来回试探死循环），跳过',
              snap(depth + '跳过 ' + r));
            curEdges[ei] = matchL[u] === r ? 'path' : '';
            continue;
          }
          visits[r] = true;
          if (matchR[r] === null) {
            matchR[r] = u; matchL[u] = r;
            refreshEdges();
            push(st, [10, 11], u + ' → ' + 'r=' + r + '：右部顶点 ' + r + ' 还没匹配，直接配对成功！' +
              '现在 ' + u + ' — ' + r, snap('匹配成功 ' + u + '—' + r));
            return true;
          }
          push(st, [10], u + ' → ' + r + '：' + r + ' 已经匹配给 ' + matchR[r] +
            '，尝试为 ' + matchR[r] + ' 重新找另一条出路（增广）', snap('尝试增广'));
          var ok = tryMatch(matchR[r], depth + '  ');
          if (ok) {
            matchR[r] = u; matchL[u] = r;
            refreshEdges();
            push(st, [10, 11], '增广成功：把 ' + r + ' 改配给 ' + u + '（原来配它的 ' + matchR[r] +
              ' 已通过增广路找到新家）', snap('重配 ' + u + '—' + r));
            return true;
          }
          curEdges[ei] = '';
        }
        push(st, [12], u + ' 的所有右部邻居都试过了，找不到增广路：' + u + ' 本轮无法匹配', snap(u + ' 匹配失败'));
        return false;
      }
      push(st, [0, 1], '初始化：左部 ' + left.join('、') + '，右部 ' + Rlist.join('、') + '，匹配表 matchR 全空，匹配数 = 0。' +
        '接下来按左部顺序逐个尝试匹配', snap('初始化匹配为空'));
      for (i = 0; i < left.length; i++) {
        var u = left[i];
        visits = {};
        push(st, [2, 3], '—— 为左部顶点 ' + u + ' 找匹配（清空右部访问标记 visited）——', snap('尝试匹配 ' + u));
        var ok = tryMatch(u, '');
        if (!ok) {
          push(st, [2], u + ' 匹配失败，它保持未匹配状态，继续处理下一个左部顶点', snap(u + ' 未匹配'));
        }
      }
      push(st, [1], '全部左部顶点处理完。最大匹配 = ' + left.filter(function (l) { return matchL[l]; }).length +
        ' 对：' + (snap('').matched.length ? snap('').matched.join('，') : '（空）'), snap('最大匹配完成'));
      return st;
    },
    render: function (kr, s) {
      if (!s) { kr.html('__e', S.text(500, 300, '（尚未开始，点击「开始演示」求最大匹配）', 'vs')); kr.end(); return; }
      kr.html('__defs', S.arrowDefs());
      kr.html('__t', S.text(500, 26, s.title, 'vt'));
      kr.html('__s', S.text(500, 48, s.sub, 'vs'));
      kr.html('__lt', S.text(220, 96, '左部 L', 'vs'));
      kr.html('__rt', S.text(780, 96, '右部 R', 'vs'));
      var ge = kr.g('__he', 'translate(0,0)', 'k');
      var gn = kr.g('__hn', 'translate(0,0)', 'k');
      var i;
      for (i = 0; i < s.edges.length; i++) {
        var e = s.edges[i];
        kr.html('he' + i, S.line(e.lx, e.ly, e.rx, e.ry, 'edge ' + e.cls), ge);
      }
      for (i = 0; i < s.left.length; i++) {
        var l = s.left[i];
        kr.g('nl' + i, 'translate(' + l.x + ',' + l.y + ')', 'k nd ' + l.cls,
          S.circle(0, 0, 22) + S.text(0, 0, l.name), gn);
      }
      for (i = 0; i < s.right.length; i++) {
        var r = s.right[i];
        kr.g('nr' + i, 'translate(' + r.x + ',' + r.y + ')', 'k nd ' + r.cls,
          S.circle(0, 0, 22) + S.text(0, 0, r.name), gn);
      }
      kr.html('__mm', S.text(500, 560, '已匹配：' + (s.matched.length ? s.matched.join('，') : '（空）') +
        '　　金色边 = 当前匹配，高亮边 = 正在试探的增广路', 'vs'));
      kr.end();
    }
  });

})();
