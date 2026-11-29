/* ============================================================
   索引结构 · 章节公共助手
   挂在 DSV.h.indexing，供本章 16 个主题解构使用
   ------------------------------------------------------------
   本文件由 topics.js 清单保证先于本章主题加载；请勿直接修改共享助手的行为。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;

  function push(steps, code, desc, snap) { steps.push({ code: code, desc: desc, snap: snap }); }

  function one(id, cls) { var o = {}; if (id != null) { o[id] = cls; } return o; }

  function copyHL(hl) { var o = {}; for (var k in hl) { o[k] = hl[k]; } return o; }

  function pathHL(path, curId, curCls) {
    var hl = {}, i;
    for (i = 0; i < path.length; i++) { hl[path[i].id] = 'path'; }
    if (curId != null) { hl[curId] = curCls || 'compare'; }
    return hl;
  }

  function newState() { return { root: null, next: 1 }; }

  function mkNode(v, st, ext) {
    var n = { id: 'n' + st.next, v: v, left: null, right: null };
    st.next++;
    if (ext) { for (var k in ext) { n[k] = ext[k]; } }
    return n;
  }

  function mkSnap(st, hl, title, sub, hlE) {
    return { root: DSV.clone(st.root), hl: hl || {}, hlE: hlE || {}, title: title || '', sub: sub || '' };
  }

  function hOf(n) { return n ? (n.h || 1) : 0; }

  function updH(n) { n.h = Math.max(hOf(n.left), hOf(n.right)) + 1; return n.h; }

  function link(st, par, oldC, newC) {
    if (!par) { st.root = newC; return; }
    if (par.left && oldC && par.left.id === oldC.id) { par.left = newC; }
    else if (par.right && oldC && par.right.id === oldC.id) { par.right = newC; }
  }

  function findParent(root, target) {
    if (!root || !target || root.id === target.id) { return null; }
    var found = null;
    (function walk(n) {
      if (!n || found) { return; }
      if ((n.left && n.left.id === target.id) || (n.right && n.right.id === target.id)) { found = n; return; }
      walk(n.left); walk(n.right);
    })(root);
    return found;
  }

  function rotate(st, y, par, side) {
    var x = y[side];
    if (!x) { return y; }
    if (side === 'left') { y.left = x.right; x.right = y; }
    else { y.right = x.left; x.left = y; }
    updH(y); updH(x);
    if (!par) { st.root = x; }
    else if (par.left && par.left.id === y.id) { par.left = x; }
    else if (par.right && par.right.id === y.id) { par.right = x; }
    return x;
  }

  function rotName(side) { return side === 'left' ? '右旋' : '左旋'; }

  function sideName(side) { return side === 'left' ? '左' : '右'; }

  function insCore(st, steps, x, tag, L, ext) {
    if (!st.root) {
      st.root = mkNode(x, st, ext);
      push(steps, L.e, '树当前为空，直接创建根结点 ' + x, mkSnap(st, one(st.root.id, 'active'), tag, '新根结点 ' + x));
      return { node: st.root, path: [st.root], dup: false };
    }
    var p = st.root, path = [], i;
    while (p) {
      var hl = {}, hl2;
      for (i = 0; i < path.length; i++) { hl[path[i].id] = 'path'; }
      hl[p.id] = 'compare';
      if (x < p.v) {
        push(steps, [L.loop, L.left], '比较 ' + x + ' < ' + p.v + '，往左子树走', mkSnap(st, hl, tag, '当前结点 ' + p.v));
        path.push(p);
        if (!p.left) {
          p.left = mkNode(x, st, ext);
          hl2 = copyHL(hl); hl2[p.id] = 'path'; hl2[p.left.id] = 'active';
          push(steps, [L.attach], p.v + ' 的左孩子为空，把 ' + x + ' 作为它的左孩子插入', mkSnap(st, hl2, tag, '插入 ' + x));
          return { node: p.left, path: path.concat([p.left]), dup: false };
        }
        p = p.left;
      } else if (x > p.v) {
        push(steps, [L.loop, L.right], '比较 ' + x + ' > ' + p.v + '，往右子树走', mkSnap(st, hl, tag, '当前结点 ' + p.v));
        path.push(p);
        if (!p.right) {
          p.right = mkNode(x, st, ext);
          hl2 = copyHL(hl); hl2[p.id] = 'path'; hl2[p.right.id] = 'active';
          push(steps, [L.attach], p.v + ' 的右孩子为空，把 ' + x + ' 作为它的右孩子插入', mkSnap(st, hl2, tag, '插入 ' + x));
          return { node: p.right, path: path.concat([p.right]), dup: false };
        }
        p = p.right;
      } else {
        hl2 = copyHL(hl); hl2[p.id] = 'active';
        push(steps, [L.dup], '比较 ' + x + ' == ' + p.v + '，该值已存在，不重复插入', mkSnap(st, hl2, tag, '值 ' + x + ' 已存在'));
        return { node: p, path: path.concat([p]), dup: true };
      }
    }
    return { node: null, path: path, dup: false };
  }

  function findCore(st, steps, x, tag, L) {
    if (!st.root) {
      push(steps, [L.f[0]], '树为空，查找 ' + x + ' 失败', mkSnap(st, {}, tag, '空树'));
      return null;
    }
    var p = st.root, path = [], i;
    while (p) {
      var hl = {};
      for (i = 0; i < path.length; i++) { hl[path[i].id] = 'path'; }
      hl[p.id] = 'compare';
      if (p.v === x) {
        push(steps, [L.feq], '比较 ' + x + ' == ' + p.v + '：命中！找到目标结点', mkSnap(st, one(p.id, 'active'), tag, '命中 ' + x));
        return p;
      }
      var less = x < p.v;
      push(steps, [L.fleft], '比较 ' + x + (less ? ' < ' : ' > ') + p.v + '，往' + (less ? '左' : '右') + '子树走', mkSnap(st, hl, tag, '当前结点 ' + p.v));
      path.push(p);
      p = less ? p.left : p.right;
    }
    var hl2 = {};
    for (i = 0; i < path.length; i++) { hl2[path[i].id] = 'path'; }
    push(steps, [L.fnull], '走到空指针：树中不存在 ' + x + '，查找结束', mkSnap(st, hl2, tag, '未找到 ' + x));
    return null;
  }

  function removeBST(st, steps, x, tag, L) {
    var k, hl, i;
    if (!st.root) {
      push(steps, [L.dfind], '树为空，无法删除 ' + x, mkSnap(st, {}, tag, '空树'));
      return { ok: false, path: [] };
    }
    var p = st.root, par = null, path = [];
    while (p) {
      hl = {};
      for (i = 0; i < path.length; i++) { hl[path[i].id] = 'path'; }
      hl[p.id] = 'compare';
      if (x === p.v) { break; }
      if (x < p.v) {
        push(steps, [L.dfind], '比较 ' + x + ' < ' + p.v + '，往左子树继续查找待删结点', mkSnap(st, hl, tag, '查找 ' + x));
        path.push(p); par = p; p = p.left;
      } else {
        push(steps, [L.dfind], '比较 ' + x + ' > ' + p.v + '，往右子树继续查找待删结点', mkSnap(st, hl, tag, '查找 ' + x));
        path.push(p); par = p; p = p.right;
      }
    }
    if (!p) {
      hl = {};
      for (i = 0; i < path.length; i++) { hl[path[i].id] = 'path'; }
      push(steps, [L.dfind], '走到空指针：树中不存在 ' + x + '，删除结束', mkSnap(st, hl, tag, '未找到 ' + x));
      return { ok: false, path: path };
    }
    hl = {};
    for (i = 0; i < path.length; i++) { hl[path[i].id] = 'path'; }
    hl[p.id] = 'active';
    push(steps, [L.dfind], '找到待删结点 ' + p.v, mkSnap(st, hl, tag, '命中 ' + p.v));

    /* 情况三：两个孩子 —— 用中序后继顶替 */
    if (p.left && p.right) {
      push(steps, [L.dtwo], '结点 ' + p.v + ' 左右孩子都在（情况三）：要用它的中序后继（右子树最小结点）顶替', mkSnap(st, hl, tag, '情况三：两个孩子'));
      var sp = p, s = p.right, sPath = [p], h4;
      while (s.left) {
        h4 = copyHL(hl);
        for (k = 1; k < sPath.length; k++) { h4[sPath[k].id] = 'path'; }
        h4[s.id] = 'compare';
        push(steps, [L.dsucc], '进入右子树后一直往左走：' + s.v + ' 有左孩子，继续向左', mkSnap(st, h4, tag, '寻找中序后继'));
        sPath.push(s); sp = s; s = s.left;
      }
      var h5 = copyHL(hl);
      for (k = 1; k < sPath.length; k++) { h5[sPath[k].id] = 'path'; }
      h5[s.id] = 'active';
      push(steps, [L.dsucc], '中序后继 s = ' + s.v + '（右子树中的最小值，所以它至多只有一个右孩子）', mkSnap(st, h5, tag, '后继 = ' + s.v));
      var oldv = p.v, child = s.right;
      p.v = s.v;
      var h6 = copyHL(h5); h6[p.id] = 'swap'; h6[s.id] = 'dead';
      push(steps, [L.dcopy], '用后继的值 ' + s.v + ' 覆盖待删结点（原值 ' + oldv + '），问题转化为删除后继结点', mkSnap(st, h6, tag, '用后继顶替'));
      if (sp.left && sp.left.id === s.id) { sp.left = child; } else { sp.right = child; }
      if (child) { h6[child.id] = 'path'; }
      push(steps, [L.dcopy], '摘掉后继结点 ' + s.v + (child ? '，用它的右孩子 ' + child.v + ' 顶替该位置' : '，它是叶子，直接置空'), mkSnap(st, h6, tag, '删除后继'));
      return { ok: true, path: path.concat(sPath) };
    }
    /* 情况二：只有一个孩子 */
    if (p.left || p.right) {
      var c = p.left || p.right;
      var h7 = copyHL(hl); h7[p.id] = 'dead'; h7[c.id] = 'path';
      push(steps, [L.done], '结点 ' + p.v + ' 只有一个' + (p.left ? '左' : '右') + '孩子 ' + c.v + '（情况二）：让这个孩子顶替它的位置', mkSnap(st, h7, tag, '情况二：单个孩子'));
      link(st, par, p, c);
      push(steps, [L.done], '删除完成：' + c.v + ' 已接到原来 ' + p.v + ' 所在的位置', mkSnap(st, one(c.id, 'active'), tag, '删除 ' + x + ' 完成'));
      return { ok: true, path: path };
    }
    /* 情况一：叶子 */
    var h9 = copyHL(hl); h9[p.id] = 'dead';
    push(steps, [L.dleaf], '结点 ' + p.v + ' 是叶子（情况一）：直接把父结点的对应指针置空', mkSnap(st, h9, tag, '情况一：叶子'));
    link(st, par, p, null);
    push(steps, [L.dleaf], '删除完成：结点 ' + x + ' 已从树中移除', mkSnap(st, {}, tag, '删除 ' + x + ' 完成'));
    return { ok: true, path: path };
  }

  function drawTreeSnap(kr, s, opt) {
    opt = opt || {};
    kr.html('__t', S.text(500, 24, s.title || '', 'vt'));
    if (s.sub) { kr.html('__sub', S.text(500, 45, s.sub, 'vs')); }
    if (!s.root) {
      kr.html('__empty', S.text(500, 250, '（当前为空树：请点击「建树」或用「插入」添加结点）', 'vs'));
      return;
    }
    DSV.drawTree(kr, s.root, {
      top: opt.top || 86, dy: opt.dy || 74, dx: opt.dx || 46,
      node: opt.node,
      edge: function (pa, ch) { return (s.hlE && s.hlE[ch.id]) || 'tree'; }
    });
  }

  function toInsert(st, x) {
    if (!st.root) { st.root = mkNode(x, st); return st.root; }
    var p = st.root;
    while (true) {
      if (x < p.v) { if (!p.left) { p.left = mkNode(x, st); return p.left; } p = p.left; }
      else if (x > p.v) { if (!p.right) { p.right = mkNode(x, st); return p.right; } p = p.right; }
      else { return p; }
    }
  }

  function mod(x, m) { return ((x % m) + m) % m; }

  function toInt(v, def, lo, hi) {
    var n = parseInt(v, 10);
    if (!isFinite(n)) { n = def; }
    return Math.max(lo, Math.min(hi, n));
  }

  function fmt2(v) {
    var s = Math.round(v * 100) / 100;
    return String(s);
  }

  function firstNum(s) {
    var t = DSV.nums(s, 1);
    return t.length ? t[0] : null;
  }

  function msgSnap(msg) { return { empty: 1, msg: msg, title: '', sub: '' }; }

  function msgStep(msg) { return { code: [0], desc: msg, snap: msgSnap(msg) }; }

  function hmap() { return {}; }

  function hNode(h, id, c) {
    if (id == null) { return h; }
    h[id] = h[id] || {}; h[id].c = c; return h;
  }

  function hKey(h, id, i, c) {
    if (id == null) { return h; }
    h[id] = h[id] || {}; h[id].k = h[id].k || {}; h[id].k[i] = c; return h;
  }

  var M_LH = 96;      // 层高

  var M_TOP = 100;    // 根结点中心 y

  var M_GAP = 22;     // 同层相邻子树的最小间距

  var M_PS = 24;      // 孩子指针槽宽度

  var M_NH = 44;      // 结点高度

  var M_CW = 46;      // 关键字格宽度（会按总宽自适应缩小）

  function nodeWidth(n) {
    var k = Math.max(1, (n.keys || []).length);
    if (n.children && n.children.length) { return (k + 1) * M_PS + k * M_CW; }
    return k * M_CW + 26;
  }

  function measureTree(n) {
    if (!n) { return 0; }
    var own = nodeWidth(n);
    if (!n.children || !n.children.length) { return own; }
    var tot = 0;
    for (var i = 0; i < n.children.length; i++) {
      tot += measureTree(n.children[i]);
      if (i) { tot += M_GAP; }
    }
    return Math.max(own, tot);
  }

  function childAnchorOff(n, j) {
    var k = (n.keys || []).length;
    var W = (k + 1) * M_PS + k * M_CW;
    return -W / 2 + j * (M_PS + M_CW) + M_PS / 2;
  }

  function placeTree(n, cx, depth, out) {
    if (!n) { return; }
    out[n.id] = { x: cx, y: M_TOP + depth * M_LH, node: n };
    if (!n.children || !n.children.length) { return; }
    var ws = [], tot = 0, i;
    for (i = 0; i < n.children.length; i++) {
      ws.push(measureTree(n.children[i]));
      tot += ws[i];
      if (i) { tot += M_GAP; }
    }
    var s = cx - tot / 2;
    for (i = 0; i < n.children.length; i++) {
      placeTree(n.children[i], s + ws[i] / 2, depth + 1, out);
      s += ws[i] + M_GAP;
    }
  }

  function treeDepth(n) {
    if (!n) { return 0; }
    if (!n.children || !n.children.length) { return 1; }
    var mx = 0;
    for (var i = 0; i < n.children.length; i++) { mx = Math.max(mx, treeDepth(n.children[i])); }
    return mx + 1;
  }

  function makeTreeSnap(root, m, kind, hl) {
    hl = hl || {};
    var nh = hl.n || {};
    function conv(n) {
      if (!n) { return null; }
      var h = nh[n.id] || {};
      var out = {
        id: n.id, leaf: !!n.leaf, cls: h.c || '',
        keys: [], children: []
      };
      for (var i = 0; i < n.keys.length; i++) {
        out.keys.push({ v: n.keys[i], cls: (h.k && h.k[i]) || '' });
      }
      if (n.children && n.children.length) {
        for (var j = 0; j < n.children.length; j++) { out.children.push(conv(n.children[j])); }
      }
      return out;
    }
    var name = kind === 'B+' ? 'B+ 树' : 'B 树';
    var o = {
      empty: 0, msg: '', m: m, kind: kind, plus: (kind === 'B+'),
      maxK: m - 1, minK: Math.ceil(m / 2) - 1,
      root: conv(root),
      title: hl.title || (name + '：阶数 m = ' + m + '，每个结点最多 ' + (m - 1) + ' 个关键字'),
      sub: hl.sub || '', warn: hl.warn || '', note: hl.note || ''
    };
    return DSV.clone(o);
  }

  function nodeInner(n, isPlusLeaf) {
    var k = (n.keys || []).length, s = '', i, W, x;
    if (n.children && n.children.length) {
      W = (k + 1) * M_PS + k * M_CW;
      x = -W / 2;
      s += '<rect class="cell ' + (n.cls || '') + '" x="' + (-W / 2) + '" y="' + (-M_NH / 2) + '" width="' + W + '" height="' + M_NH + '" rx="4"/>';
      for (i = 0; i <= k; i++) {
        s += S.circle(x + M_PS / 2, 0, 3, '', ' fill="#7f9c8a"');
        x += M_PS;
        if (i < k) {
          var kc = n.keys[i];
          s += '<rect class="cell ' + (kc.cls || '') + '" x="' + (x + 2) + '" y="' + (-M_NH / 2 + 4) +
            '" width="' + (M_CW - 4) + '" height="' + (M_NH - 8) + '" rx="3"/>' +
            S.text(x + M_CW / 2, 0, kc.v, 'cell-txt');
          x += M_CW;
        }
      }
      return { inner: s, W: W };
    }
    W = k * M_CW + 26;
    x = -W / 2 + 13;
    s += '<rect class="cell ' + (n.cls || '') + '" x="' + (-W / 2) + '" y="' + (-M_NH / 2) + '" width="' + W + '" height="' + M_NH + '" rx="4"/>';
    for (i = 0; i < k; i++) {
      s += '<rect class="cell ' + (n.keys[i].cls || '') + '" x="' + (x + 2) + '" y="' + (-M_NH / 2 + 4) +
        '" width="' + (M_CW - 4) + '" height="' + (M_NH - 8) + '" rx="3"/>' +
        S.text(x + M_CW / 2, 0, n.keys[i].v, 'cell-txt');
      x += M_CW;
    }
    if (isPlusLeaf) { s += S.textL(W / 2 - 6, 0, '→', 'ptr'); }
    return { inner: s, W: W };
  }

  function edgeClsFor(c) {
    if (c === 'active') { return 'tree hl'; }
    if (c === 'path') { return 'tree path'; }
    if (c === 'done') { return 'tree done'; }
    if (c === 'dead') { return 'tree dim'; }
    return 'tree';
  }

  function renderMultiway(kr, s) {
    if (!s) { kr.end(); return; }
    if (s.empty) { kr.html('__m', S.text(500, 300, s.msg, 'vs')); kr.end(); return; }
    kr.html('__defs', S.arrowDefs());
    kr.html('__t', S.text(500, 26, s.title, 'vt'));
    if (s.sub) { kr.html('__st', S.text(500, 48, s.sub, 'vs')); }
    if (s.note) { kr.html('__nt', S.text(500, 68, s.note, 'vs')); }
    if (!s.root) {
      kr.html('__e', S.text(500, 300, '（树为空：请先用「按序列建树」或「插入」放入关键字）', 'vs'));
      kr.end();
      return;
    }
    // 关键字格宽自适应（树很宽时缩小）
    M_CW = 48;
    for (var tries = 0; tries < 12; tries++) {
      var w0 = measureTree(s.root);
      if (w0 <= 930 || M_CW <= 18) { break; }
      M_CW = Math.max(18, Math.round(M_CW * 930 / w0) - 2);
    }
    // 层高自适应（树很深时压缩）
    var d = treeDepth(s.root);
    M_TOP = 100;
    M_LH = d > 1 ? Math.min(96, (452 - M_TOP) / (d - 1)) : 96;

    var pos = {};
    placeTree(s.root, 500, 0, pos);

    var ge = kr.g('__edges', 'translate(0,0)', 'k');
    var gn = kr.g('__nodes', 'translate(0,0)', 'k');

    // 边
    (function walkE(n) {
      if (!n) { return; }
      var p = pos[n.id];
      if (n.children && n.children.length) {
        for (var i = 0; i < n.children.length; i++) {
          var c = n.children[i], cp = pos[c.id];
          if (!cp || !p) { continue; }
          var ax = p.x + childAnchorOff(n, i);
          kr.html('e_' + n.id + '_' + c.id,
            S.line(ax, p.y + M_NH / 2 - 2, cp.x, cp.y - M_NH / 2 + 2, 'edge ' + edgeClsFor(c.cls)), ge);
          walkE(c);
        }
      }
    })(s.root);

    // 结点
    (function walkN(n) {
      if (!n) { return; }
      var p = pos[n.id];
      if (p) {
        var d0 = nodeInner(n, s.plus && n.leaf);
        kr.g('n' + n.id, 'translate(' + p.x + ',' + p.y + ')', 'k', d0.inner, gn);
      }
      if (n.children && n.children.length) {
        for (var i = 0; i < n.children.length; i++) { walkN(n.children[i]); }
      }
    })(s.root);

    // B+ 树：叶子之间的横向链表
    if (s.plus) {
      var order = [];
      (function dfs(n) {
        if (!n) { return; }
        if (n.leaf) { order.push(n); return; }
        if (n.children) { for (var i = 0; i < n.children.length; i++) { dfs(n.children[i]); } }
      })(s.root);
      var gm = kr.g('__links', 'translate(0,0)', 'k');
      for (var q = 0; q < order.length; q++) {
        var a = order[q], pa = pos[a.id];
        if (!pa) { continue; }
        var aw = nodeWidth(a);
        var yb = pa.y + M_NH / 2 + 14;
        var next = order[q + 1];
        if (next) {
          var pb = pos[next.id];
          if (pb) {
            var x1 = pa.x + aw / 2 - 2, x2 = pb.x - nodeWidth(next) / 2 + 2;
            var dpath = 'M ' + x1 + ' ' + (pa.y + M_NH / 2 - 8) + ' L ' + x1 + ' ' + yb + ' L ' + x2 + ' ' + yb + ' L ' + x2 + ' ' + (pb.y + M_NH / 2 - 8);
            var mk = (a.cls === 'path' || a.cls === 'active') ? 'arrowHl' : 'arrow';
            kr.html('ln_' + a.id, S.path(dpath, 'edge ' + edgeClsFor(a.cls), ' marker-end="url(#' + mk + ')"'), gm);
          }
        } else {
          kr.html('ln_null', S.textL(pa.x + aw / 2 + 6, pa.y + 2, '→ ∅', 'idx-txt'), gm);
        }
      }
      kr.html('__lgl', S.text(500, 512, '叶子层之间有横向链表指针（范围查询时沿这条链扫描即可，不需要回到根）', 'vs'));
    }
    if (s.warn) { kr.html('__w', S.text(500, 500, s.warn, 'vwarn')); }
    kr.html('__gh', S.text(500, 620, '阶数 m = ' + s.m + '：每个结点最多 ' + s.maxK + ' 个关键字 / ' + s.m +
      ' 个孩子；除根外每个结点至少 ' + s.minK + ' 个关键字', 'vs'));
    kr.end();
  }

  /* ---------------- 导出给本章主题 ---------------- */
  DSV.h.indexing = {
    push: push,
    one: one,
    copyHL: copyHL,
    pathHL: pathHL,
    newState: newState,
    mkNode: mkNode,
    mkSnap: mkSnap,
    hOf: hOf,
    updH: updH,
    link: link,
    findParent: findParent,
    rotate: rotate,
    rotName: rotName,
    sideName: sideName,
    insCore: insCore,
    findCore: findCore,
    removeBST: removeBST,
    drawTreeSnap: drawTreeSnap,
    toInsert: toInsert,
    mod: mod,
    toInt: toInt,
    fmt2: fmt2,
    firstNum: firstNum,
    msgSnap: msgSnap,
    msgStep: msgStep,
    hmap: hmap,
    hNode: hNode,
    hKey: hKey,
    M_LH: M_LH,
    M_TOP: M_TOP,
    M_GAP: M_GAP,
    M_PS: M_PS,
    M_NH: M_NH,
    M_CW: M_CW,
    nodeWidth: nodeWidth,
    measureTree: measureTree,
    childAnchorOff: childAnchorOff,
    placeTree: placeTree,
    treeDepth: treeDepth,
    makeTreeSnap: makeTreeSnap,
    nodeInner: nodeInner,
    edgeClsFor: edgeClsFor,
    renderMultiway: renderMultiway
  };
})();
