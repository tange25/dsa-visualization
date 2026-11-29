/* ============================================================
   字符串算法 · 哈夫曼编码（huffman）
   自原 js/viz-strings.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.strings;
  var push = H.push, drawRow = H.drawRow, edgeBox = H.edgeBox;

  /* ---------------- 本主题私有助手 ---------------- */
  function parseSyms(str) {
    var out = [];
    String(str == null ? '' : str).split(/[\s,，;；]+/).forEach(function (t) {
      if (!t) { return; }
      var p = t.split(':');
      var name = p[0];
      if (!name) { return; }
      var w = p.length > 1 ? Number(p[1]) : NaN;
      if (!isFinite(w) || w <= 0) { w = 1; }
      out.push({ name: name, w: w });
    });
    return out.slice(0, 10);
  }

  function drawBin(kr, root, opt) {
    if (!root) { return null; }
    var dx = opt.dx || 48, dy = opt.dy || 64, top = opt.top || 0;
    var nodeSize = opt.nodeSize || 48, gap = (opt.gap == null) ? 8 : opt.gap;
    var r = opt.r || 21;
    var lay = DSV.treeLayout(root, { dx: dx, dy: dy, top: top, w: 1e6, nodeSize: nodeSize, gap: gap });
    var pos = lay.pos, C = 5e5, ox = opt.ox || 0, oy = opt.oy || 0;
    var ge = kr.g('__hfe', 'translate(0,0)', 'k'), gn = kr.g('__hfn', 'translate(0,0)', 'k');
    var placedLbl = [];
    (function we(n) {
      if (!n) { return; }
      we(n.left); we(n.right);
      var p = pos[n.id], px = ox + p.x - C, py = oy + p.y;
      var slb = null;
      ['left', 'right'].forEach(function (side) {
        var c = n[side];
        if (!c || !pos[c.id]) { return; }
        var cp = pos[c.id], cx2 = ox + cp.x - C, cy2 = oy + cp.y;
        var ecls = opt.edge ? opt.edge(n, c, side) : 'tree';
        kr.html('he_' + n.id + '_' + side, S.line(px, py, cx2, cy2, 'edge ' + ecls));
        if (opt.edgeLabel) {
          var t = opt.edgeLabel(n, c, side);
          if (t) {
            var ex = cx2 - px, ey = cy2 - py, EL = Math.sqrt(ex * ex + ey * ey) || 1;
            var ux = ex / EL, uy = ey / EL;
            var seg = Math.max(0, EL - 2 * r);
            var mid = r + seg / 2;
            var hw = 15, hh = 15;
            function hcl(x, y) {
              if (Math.abs(x - px) < hw + r && Math.abs(y - py) < hh + r) { return true; }
              if (Math.abs(x - cx2) < hw + r && Math.abs(y - cy2) < hh + r) { return true; }
              if (slb && Math.abs(x - slb[0]) < hw + hw - 2 && Math.abs(y - slb[1]) < hh + hh - 2) { return true; }
              for (var pi = 0; pi < placedLbl.length; pi++) {
                if (Math.abs(x - placedLbl[pi][0]) < hw + hw - 2 && Math.abs(y - placedLbl[pi][1]) < hh + hh - 2) { return true; }
              }
              for (var oid in pos) {
                if (oid === n.id || oid === c.id) { continue; }
                var op2 = pos[oid];
                if (!op2) { continue; }
                if (Math.abs(x - (ox + op2.x - C)) < hw + r && Math.abs(y - (oy + op2.y)) < hh + r) { return true; }
              }
              return false;
            }
            var lx, ly;
            if (seg >= 40) { lx = px + ux * mid; ly = py + uy * mid; }
            else {
              var off = hw + r + 2;
              var cand = [
                [px + ux * mid - uy * off, py + uy * mid + ux * off],
                [px + ux * mid + uy * off, py + uy * mid - ux * off],
                [px + ux * mid, py + uy * mid]
              ];
              lx = cand[0][0]; ly = cand[0][1];
              for (var ci = 0; ci < cand.length; ci++) {
                if (!hcl(cand[ci][0], cand[ci][1])) { lx = cand[ci][0]; ly = cand[ci][1]; break; }
              }
            }
            if (side === 'left') { slb = [lx, ly]; }
            placedLbl.push([lx, ly]);
            kr.g('hl_' + n.id + '_' + side, 'translate(' + lx + ',' + ly + ')', 'k', edgeBox(t, ecls === 'path' ? 'path' : ''));
          }
        }
      });
    })(root);
    (function wn(n) {
      if (!n) { return; }
      var p = pos[n.id];
      if (!p) { return; }
      var d = opt.node ? opt.node(n, p) : { cls: '', inner: '' };
      kr.g('hn_' + n.id, 'translate(' + (ox + p.x - C) + ',' + (oy + p.y) + ')', 'k nd ' + (d.cls || ''), d.inner);
      wn(n.left); wn(n.right);
    })(root);
    return lay;
  }

  DSV.register({
    id: 'huffman', name: '哈夫曼编码', category: '字符串算法',
    desc: '贪心构造：每次从最小堆里取出权值最小的两棵树合并（左记 0、右记 1），直到只剩一棵树，再从根到叶读出 0/1 路径即得编码。时间复杂度 O(n log n)，产生的编码是前缀码且带权路径长度 WPL 最小。',
    viewBox: '0 0 1000 660',
    code: [
      'huffman(symbols):',
      '  为每个字符建立叶子结点，权值 = 频率',
      '  把所有结点按权值放入最小堆 H',
      '  while |H| > 1:',
      '    x = H.popMin(); y = H.popMin()       // 取权值最小的两个',
      '    z = new Node(w = x.w + y.w)',
      '    z.left = x; z.right = y              // 左分支记 0，右分支记 1',
      '    H.push(z)                            // 合并后的新树重新入堆',
      '  root = H.popMin()                      // 哈夫曼树构造完成',
      '  // 从根向下分配编码',
      '  dfs(node, code):',
      '    if node 是叶子: table[node.ch] = code; return',
      '    dfs(node.left, code + "0"); dfs(node.right, code + "1")',
      '  WPL = Σ w_i × |code_i|'
    ],
    inputs: [{ key: 'symbols', label: '字符与权值', def: 'a:45,b:13,c:12,d:16,e:9,f:5', hint: '格式：字符:权值，逗号分隔，最多 10 个' }],
    actions: [{ key: 'run', label: '开始构造', primary: true }],
    samples: [
      { label: '示例：经典权值 a:45,b:13,c:12,d:16,e:9,f:5', values: { symbols: 'a:45,b:13,c:12,d:16,e:9,f:5' } },
      { label: '示例：8 个字符', values: { symbols: 'x:7,y:19,z:2,w:6,u:32,v:3,t:21,r:10' } },
      { label: '示例：3 个字符', values: { symbols: 'A:20,B:5,C:10' } }
    ],
    random: function () {
      var letters = 'abcdefghij', n = DSV.ri(4, 7), out = [];
      for (var i = 0; i < n; i++) { out.push(letters.charAt(i) + ':' + DSV.ri(1, 60)); }
      return { symbols: out.join(',') };
    },
    run: function (v) {
      var syms = parseSyms(v.symbols);
      if (!syms.length) {
        return [{ code: [0], desc: '输入无效：请按「字符:权值」的格式填写，例如 a:45,b:13。',
          snap: { msg: '输入无效：请按「字符:权值」的格式填写（例如 a:45,b:13,c:12）。', warn: true } }];
      }
      var st = [], nodes = [], seq = 0, id = 0;
      function cmp(a, b) { if (a.w !== b.w) { return a.w - b.w; } return a.seq - b.seq; }

      function charsOf(n) {
        if (!n) { return ''; }
        if (!n.left && !n.right) { return n.ch; }
        return charsOf(n.left) + charsOf(n.right);
      }
      function sn(o) {
        o = o || {};
        var sel = o.sel || [];
        return {
          forest: DSV.clone(nodes),
          queue: nodes.map(function (nd) {
            return { top: charsOf(nd), sub: nd.w, cls: sel.indexOf(nd.id) >= 0 ? 'swap' : '' };
          }),
          hl: DSV.clone(o.hl || {}), msg: o.msg || '', warn: !!o.warn,
          codes: o.codes ? DSV.clone(o.codes) : null,
          wpl: o.wpl == null ? null : o.wpl
        };
      }

      push(st, [0], '开始构造哈夫曼树：共读入 ' + syms.length + ' 个字符及其权值，' +
        syms.map(function (sy) { return sy.name + '(' + sy.w + ')'; }).join('、') + '。',
        sn({ msg: '读入 ' + syms.length + ' 个字符' }));
      syms.forEach(function (sy, si) {
        var nd = { id: 'h' + (id++), ch: sy.name, w: sy.w, seq: seq++, left: null, right: null };
        nodes.push(nd);
        var h = {}; h[nd.id] = 'swap';
        push(st, [1], '为字符 “' + sy.name + '” 建立一个叶子结点，权值 w = ' + sy.w + '（第 ' + (si + 1) + ' / ' + syms.length + ' 个）。',
          sn({ sel: [nd.id], hl: h, msg: '建立叶子 “' + sy.name + '”(' + sy.w + ')' }));
      });
      nodes.sort(cmp);
      push(st, [2], '把所有叶子结点按权值从小到大放入最小堆（队首永远是权值最小的结点）：' +
        nodes.map(function (nd) { return nd.ch + '(' + nd.w + ')'; }).join('、') + '。',
        sn({ msg: '入堆完成，共 ' + nodes.length + ' 棵树' }));

      var guard = 0;
      while (nodes.length > 1 && guard++ < 40) {
        var x = nodes.shift(), y = nodes.shift();
        var h1 = {}; h1[x.id] = 'active'; h1[y.id] = 'active';
        push(st, [4], '取出权值最小的两个结点：' + charsOf(x) + '(' + x.w + ') 与 ' + charsOf(y) + '(' + y.w + ')。',
          sn({ sel: [x.id, y.id], hl: h1, msg: '取出最小的两个：' + x.w + ' 与 ' + y.w }));
        var z = { id: 'h' + (id++), ch: '', w: x.w + y.w, seq: seq++, left: x, right: y };
        var h2 = {}; h2[z.id] = 'swap';
        push(st, [5, 6], '把它们合并为新结点，权值 = ' + x.w + ' + ' + y.w + ' = ' + z.w +
          '；权值较小的 ' + charsOf(x) + ' 作为左孩子（走 0），' + charsOf(y) + ' 作为右孩子（走 1）。',
          sn({ sel: [x.id, y.id], hl: h2, msg: '合并为权值 ' + z.w + ' 的新结点' }));
        nodes.push(z);
        nodes.sort(cmp);
        var h3 = {}; h3[z.id] = 'swap';
        push(st, [7], '把新结点按权值 ' + z.w + ' 重新插入队列（小根堆），当前队列：' +
          nodes.map(function (nd) { return charsOf(nd) + '(' + nd.w + ')'; }).join('、') + '。',
          sn({ sel: [z.id], hl: h3, msg: '新结点入堆，剩余 ' + nodes.length + ' 棵树' }));
      }

      var root = nodes[0];
      if (!root) { return []; }
      var h4 = {}; h4[root.id] = 'active';
      push(st, [8], '队列中只剩一棵树，哈夫曼树构造完成，根结点权值 = ' + root.w + '（等于所有字符权值之和）。',
        sn({ hl: h4, msg: '哈夫曼树构造完成，根权值 = ' + root.w }));

      /* ---------- 分配编码 ---------- */
      var codes = {}, wpl = 0;
      push(st, [10], '从根开始向下遍历分配编码：往左走记 0，往右走记 1，走到叶子就得到该字符的编码。',
        sn({ hl: h4, codes: {}, wpl: 0, msg: '开始分配 0/1 编码' }));

      (function walk(n, code, path, epath) {
        var hl = {};
        path.forEach(function (pid) { hl[pid] = 'path'; });
        epath.forEach(function (ek) { hl[ek] = 'path'; });
        hl[n.id] = 'active';
        if (!n.left && !n.right) {
          var c = code || '0';
          codes[n.ch] = c;
          wpl += n.w * c.length;
          push(st, [11], '到达叶子 “' + n.ch + '”（权值 ' + n.w + '）：从根到它的路径是 ' + c +
            '，长度 ' + c.length + '，于是编码 ' + n.ch + ' = ' + c + '，对 WPL 的贡献为 ' + n.w + '×' + c.length + ' = ' + (n.w * c.length) + '。',
            sn({ hl: hl, codes: codes, wpl: wpl, msg: n.ch + ' → ' + c + '（长度 ' + c.length + '）' }));
          return;
        }
        push(st, [12], '内部结点（权值 ' + n.w + '）不是叶子，继续向下分配：先走左孩子，编码追加 0。',
          sn({ hl: hl, codes: codes, wpl: wpl, msg: '内部结点 ' + n.w + '：向左记 0' }));
        var p2 = path.concat([n.id]);
        if (n.left) { walk(n.left, code + '0', p2, epath.concat([n.id + '_left'])); }
        if (n.right) {
          push(st, [12], '回到内部结点（权值 ' + n.w + '）：再走右孩子，编码追加 1，得到 ' + code + '1。',
            sn({ hl: hl, codes: codes, wpl: wpl, msg: '内部结点 ' + n.w + '：向右记 1' }));
          walk(n.right, code + '1', p2, epath.concat([n.id + '_right']));
        }
      })(root, '', [], []);

      var tbl = Object.keys(codes).map(function (ch) { return ch + '=' + codes[ch]; }).join('，');
      push(st, [13], '编码完成：' + tbl + '。带权路径长度 WPL = Σ 权值×码长 = ' + wpl + '（哈夫曼编码保证 WPL 最小）。',
        sn({ hl: {}, codes: codes, wpl: wpl, msg: '完成：WPL = ' + wpl }));
      return st;
    },
    render: function (kr, s) {
      if (!s || !s.forest) {
        kr.html('__t', S.text(500, 300, (s && s.msg) || '哈夫曼编码：输入「字符:权值」后点击「开始构造」', s && s.warn ? 'vwarn' : 'vs'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 26, '哈夫曼编码（每次合并权值最小的两棵树）', 'vt'));
      kr.html('__m', S.text(500, 50, s.msg || '', s.warn ? 'vwarn' : 'vs'));

      /* 森林：每棵树一个小二叉树（先量自然宽度、按宽度分配槽位，避免树间挤压与结点重叠） */
      var k = s.forest.length, MINW = 46;
      var wids = [], sumW = 0;
      for (var t = 0; t < k; t++) {
        var lyT = DSV.treeLayout(s.forest[t], { dx: 48, dy: 52, top: 0, w: 1e6, nodeSize: 48, gap: 8 });
        var wT = Math.max(MINW, lyT.width + 24);
        wids.push(wT); sumW += wT;
      }
      var sc = Math.min(1, 920 / Math.max(1, sumW)), cur = 40;
      for (var t2 = 0; t2 < k; t2++) {
        var slot = Math.max(MINW, Math.round(wids[t2] * sc));
        drawBin(kr, s.forest[t2], {
          ox: cur + slot / 2, oy: 76, dx: 48, dy: 52, nodeSize: 48, r: 21,
          node: function (n) {
            var cls = (s.hl && s.hl[n.id]) || '';
            var leaf = (!n.left && !n.right);
            var inner = S.circle(0, 0, 21) +
              (leaf ? S.text(0, -6, n.ch) + S.text(0, 14, n.w, 'nd-label')
                : S.text(0, -6, n.w) + S.text(0, 14, '∑', 'nd-label'));
            return { inner: inner, cls: cls };
          },
          edge: function (p, c, side) {
            var ek = p.id + '_' + side;
            return (s.hl && s.hl[ek]) ? 'path' : 'tree';
          },
          edgeLabel: function (p, c, side) { return side === 'left' ? '0' : '1'; }
        });
        cur += slot;
      }

      /* 结点队列（最小堆） */
      drawRow(kr, 'Q', '最小堆 / 结点队列（上排为包含的字符，下排为权值；红色为本次取出的两个最小结点）',
        s.queue, 408, { cw: 58 });

      /* 编码表与 WPL */
      if (s.codes) {
        var ks = Object.keys(s.codes);
        drawRow(kr, 'C', '哈夫曼编码表（前缀码：任一编码都不是另一个编码的前缀）',
          ks.map(function (ch) { return { top: ch, sub: s.codes[ch] || '—', cls: 'done' }; }), 490, { cw: 62 });
        if (s.wpl != null) { kr.html('__w', S.text(500, 552, '带权路径长度 WPL = Σ 权值 × 码长 = ' + s.wpl, 'vs')); }
      }
      kr.end();
    }
  });

})();
