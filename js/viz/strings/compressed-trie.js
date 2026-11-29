/* ============================================================
   字符串算法 · 压缩字典树（Radix Tree）（compressed-trie）
   自原 js/viz-strings.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.strings;
  var push = H.push, depthOf = H.depthOf, layoutNary = H.layoutNary, edgeBox = H.edgeBox;

  /* ---------------- 本主题私有助手 ---------------- */
  function mkCNode(id, label) { return { id: id, label: label, end: false, word: '', kids: [] }; }

  DSV.register({
    id: 'compressed-trie', name: '压缩字典树（Radix Tree）', category: '字符串算法',
    desc: '每条边上存一段字符串而不是单个字符，度为 1 且非单词结尾的中间结点会被合并进边，从而大幅减少结点数。查找 / 插入 O(L)；插入时若边只匹配了一部分，需要把这条边分裂成两段并引入中间结点。',
    viewBox: '0 0 1000 660',
    code: [
      'insert(w):',
      '  node = root; i = 0',
      '  while i < |w|:',
      '    rest = w[i..]; 在 node 的孩子中找以 rest[0] 开头的边 e',
      '    if 没有这样的边:',
      '      新建孩子，边标签 = rest，标记单词结尾; return',
      '    k = e.label 与 rest 的最长公共前缀长度',
      '    if k == |e.label|: node = e 指向的孩子; i += k; continue',
      '    else:                              // 边只匹配了一部分，需要分裂',
      '      新建中间结点 mid，边标签 = e.label[0..k)',
      '      e.label = e.label[k..]; 把 e 挂到 mid 下; 用 mid 替换 e',
      '      node = mid; i += k',
      '      if i == |w|: mid.end = true  else: 新建孩子，边标签 = w[i..]',
      '      return',
      '  node.end = true                      // w 是已有单词的前缀'
    ],
    inputs: [{ key: 'words', label: '单词序列', def: 'app,apple,application,ban,banana,band', hint: '逗号分隔，最多 8 个单词' }],
    actions: [
      { key: 'build', label: '按序列建树', primary: true },
      { key: 'insert', label: '插入单词', arg: { label: '单词', def: 'bandage' } },
      { key: 'find', label: '查找单词', arg: { label: '单词', def: 'banana' } },
      { key: 'prefix', label: '前缀查询', arg: { label: '前缀', def: 'ban' } }
    ],
    samples: [
      { label: '示例：分裂演示 app/apple/application', values: { words: 'app,apple,application,ban,banana,band' } },
      { label: '示例：do/dog/dogs/dot', values: { words: 'do,dog,dogs,dot,door' } }
    ],
    random: function () {
      var pool = ['app', 'apple', 'application', 'ban', 'banana', 'band', 'cat', 'cats', 'catch', 'do', 'dog', 'dogs', 'door', 'tea', 'ted', 'ten'];
      var w = DSV.shuffle(pool).slice(0, DSV.ri(4, 6));
      w.sort();
      return { words: w.join(',') };
    },
    run: function (v, action, state) {
      var words = DSV.toks(v.words).slice(0, 8).map(function (w) { return String(w).slice(0, 12); });
      var key = (action && action.key) || 'build';
      var arg = String((action && action.arg) == null ? '' : action.arg).replace(/\s+/g, '').slice(0, 12);
      if (!state || !state.root) { state = { next: 1, root: mkCNode('c0', '') }; }
      var st = [];

      function sn(hl, msg, warn) {
        hl = hl || {};
        return { tree: DSV.clone(state.root), nodeCls: DSV.clone(hl.node || {}), edgeCls: DSV.clone(hl.edge || {}), msg: msg || '', warn: !!warn };
      }
      function ekeyOf(p, c) { return p.id + '|' + c.id; }

      /* ---------- 插入 ---------- */
      function insert(word, inBuild) {
        var node = state.root, i = 0, guard = 0;
        var h0 = {}; h0[node.id] = 'active';
        push(st, [0, 1], '插入单词 “' + word + '”：从根结点出发，i = 0（i 是单词中尚未处理的位置）。',
          sn({ node: h0 }, '插入 “' + word + '”'));
        while (i < word.length && guard++ < 30) {
          var rest = word.slice(i), ch = rest.charAt(0);
          var idx = -1;
          for (var q = 0; q < node.kids.length; q++) {
            if (String(node.kids[q].label).charAt(0) === ch) { idx = q; break; }
          }
          var h1 = {}; h1[node.id] = 'active';
          if (idx < 0) {
            push(st, [3, 4], '当前待处理串 rest = “' + rest + '”，结点没有以 “' + ch + '” 开头的边。',
              sn({ node: h1 }, '缺少以 “' + ch + '” 开头的边'));
            var leaf = mkCNode('c' + (state.next++), rest);
            leaf.end = true; leaf.word = word;
            node.kids.push(leaf);
            var h2 = {}; h2[leaf.id] = 'swap';
            var e2 = {}; e2[ekeyOf(node, leaf)] = 'hl';
            push(st, [5], '新建叶结点，边标签直接就是整个剩余串 “' + rest + '”（压缩 Trie 一条边存一段字符串），并标记为单词结尾。',
              sn({ node: h2, edge: e2 }, '新建边 “' + rest + '”'));
            push(st, [5], '单词 “' + word + '” 插入完成。', sn({}, inBuild ? '已插入 “' + word + '”' : '“' + word + '” 插入完成'));
            return;
          }
          var c = node.kids[idx];
          var e1 = {}; e1[ekeyOf(node, c)] = 'hl';
          push(st, [3], '当前待处理串 rest = “' + rest + '”，找到以 “' + ch + '” 开头的边，边标签为 “' + c.label + '”。',
            sn({ node: h1, edge: e1 }, '检查边 “' + c.label + '”'));
          var k2 = 0;
          while (k2 < c.label.length && k2 < rest.length && c.label.charAt(k2) === rest.charAt(k2)) { k2++; }
          push(st, [6], '求最长公共前缀：边 “' + c.label + '” 与 rest “' + rest + '” 的公共前缀长度 k = ' + k2 +
            (k2 ? '，公共部分是 “' + c.label.slice(0, k2) + '”' : '（第一个字符之后就不同）') + '。',
            sn({ node: h1, edge: e1 }, '公共前缀长度 k = ' + k2));
          if (k2 === c.label.length) {
            push(st, [7], 'k = ' + k2 + ' 等于边长 ' + c.label.length + '：整条边完全匹配，沿边下行到它的孩子，i 前进到 ' + (i + k2) + '。',
              sn({ node: h1, edge: e1 }, '整条边匹配，继续下行'));
            node = c; i += k2;
            continue;
          }
          var pre = c.label.slice(0, k2), suf = c.label.slice(k2);
          push(st, [8], 'k = ' + k2 + ' < 边长 ' + c.label.length + '：这条边只匹配了一部分，必须分裂 —— 公共前缀 “' +
            (pre || '（空）') + '” 抽出来成为新的中间结点，剩下的 “' + suf + '” 继续往下挂。',
            sn({ node: h1, edge: e1 }, '需要分裂边 “' + c.label + '”'));
          var mid = mkCNode('c' + (state.next++), pre);
          c.label = suf;
          mid.kids.push(c);
          node.kids[idx] = mid;
          var h3 = {}; h3[mid.id] = 'swap';
          var e3 = {}; e3[ekeyOf(node, mid)] = 'hl';
          push(st, [9, 10], '创建中间结点，边标签为公共前缀 “' + (pre || '（空）') + '”；原子树 “' + suf + '” 改为挂在它下面，并整体替换原来的边。',
            sn({ node: h3, edge: e3 }, '分裂出中间结点 “' + (pre || '（空）') + '”'));
          node = mid; i += k2;
          if (i >= word.length) {
            mid.end = true; mid.word = word;
            var h4 = {}; h4[mid.id] = 'swap';
            push(st, [12], '单词 “' + word + '” 正好在中间结点处结束，把它标记为单词结尾（end = true）。',
              sn({ node: h4 }, '“' + word + '” 在中间结点结尾'));
          } else {
            var leaf2 = mkCNode('c' + (state.next++), word.slice(i));
            leaf2.end = true; leaf2.word = word;
            mid.kids.push(leaf2);
            var h5 = {}; h5[leaf2.id] = 'swap';
            var e5 = {}; e5[ekeyOf(mid, leaf2)] = 'hl';
            push(st, [12], '为新单词新建孩子，边标签 = 剩余串 “' + word.slice(i) + '”，并标记为单词结尾。',
              sn({ node: h5, edge: e5 }, '新建边 “' + word.slice(i) + '”'));
          }
          push(st, [12], '单词 “' + word + '” 插入完成。', sn({}, inBuild ? '已插入 “' + word + '”' : '“' + word + '” 插入完成'));
          return;
        }
        node.end = true; node.word = word;
        var h6 = {}; h6[node.id] = 'swap';
        push(st, [14], '单词 “' + word + '” 在现有路径上就结束了（它是某个已有单词的前缀），直接把该结点标记为单词结尾。',
          sn({ node: h6 }, inBuild ? '已插入 “' + word + '”' : '“' + word + '” 插入完成'));
      }

      /* ---------- 查找 / 前缀 ---------- */
      function search(word, isPrefix) {
        var node = state.root, i = 0, guard = 0;
        var h0 = {}; h0[node.id] = 'active';
        push(st, [0], (isPrefix ? '前缀查询 “' + word + '”' : '查找单词 “' + word + '”') + '：从根结点开始，每次拿一条边与剩余串比对。',
          sn({ node: h0 }, '查找 “' + word + '”'));
        while (i < word.length && guard++ < 30) {
          var rest = word.slice(i), ch = rest.charAt(0), idx = -1;
          for (var q = 0; q < node.kids.length; q++) {
            if (String(node.kids[q].label).charAt(0) === ch) { idx = q; break; }
          }
          if (idx < 0) {
            var hf = {}; hf[node.id] = 'swap';
            push(st, [3], '没有以 “' + ch + '” 开头的边，走不下去 —— “' + word + '” ' + (isPrefix ? '不是任何单词的前缀。' : '不存在。'),
              sn({ node: hf }, '“' + word + '” ' + (isPrefix ? '不是已有前缀' : '不存在'), true));
            return;
          }
          var c = node.kids[idx];
          var e1 = {}; e1[ekeyOf(node, c)] = 'hl';
          var k2 = 0;
          while (k2 < c.label.length && k2 < rest.length && c.label.charAt(k2) === rest.charAt(k2)) { k2++; }
          push(st, [6], '剩余串 “' + rest + '” 与边 “' + c.label + '” 的公共前缀长度 k = ' + k2 + '。',
            sn({ node: (function () { var o = {}; o[node.id] = 'active'; return o; })(), edge: e1 }, '比对边 “' + c.label + '”'));
          if (k2 < c.label.length) {
            var hf2 = {}; hf2[node.id] = 'swap';
            push(st, [6], 'k = ' + k2 + ' < 边长 ' + c.label.length + '：边上的内容比剩余串更长，二者不一致 —— “' + word + '” ' +
              (isPrefix ? '不是任何单词的前缀。' : '不存在。'),
              sn({ node: hf2, edge: e1 }, '“' + word + '” ' + (isPrefix ? '不是已有前缀' : '不存在'), true));
            return;
          }
          var hn = {}; hn[c.id] = 'active';
          push(st, [7], '整条边 “' + c.label + '” 匹配成功，沿边下行，i 前进到 ' + (i + k2) + '。',
            sn({ node: hn, edge: e1 }, '沿边 “' + c.label + '” 下行'));
          node = c; i += k2;
        }
        if (isPrefix) {
          var cnt = 0;
          (function ce(n) { if (n.end) { cnt++; } for (var q = 0; q < n.kids.length; q++) { ce(n.kids[q]); } })(node);
          var h3 = {}; h3[node.id] = 'active';
          push(st, [7], '前缀 “' + word + '” 全部走通，因此它存在；该前缀下面共有 ' + cnt + ' 个单词。',
            sn({ node: h3 }, '前缀 “' + word + '” 存在，含 ' + cnt + ' 个单词'));
        } else if (node.end) {
          var h4 = {}; h4[node.id] = 'active';
          push(st, [7], '所有字符都匹配成功，且该结点带单词结尾标记，所以 “' + word + '” 存在。',
            sn({ node: h4 }, '“' + word + '” 存在'));
        } else {
          var h5 = {}; h5[node.id] = 'swap';
          push(st, [7], '字符都能走通，但该结点没有单词结尾标记，“' + word + '” 只是前缀，并不存在。',
            sn({ node: h5 }, '“' + word + '” 只是前缀，不存在', true));
        }
      }

      if (key === 'build') {
        state = { next: 1, root: mkCNode('c0', '') };
        push(st, [0], '建树：创建只含根结点的空压缩字典树，然后依次插入 ' + words.length + ' 个单词。', sn({}, '初始化空压缩字典树'));
        if (!words.length) {
          push(st, [0], '单词序列为空，无法建树。', sn({}, '请在「单词序列」输入框中填写逗号分隔的单词', true));
        }
        for (var w = 0; w < words.length; w++) { insert(words[w], true); }
        push(st, [14], '建树完成：' + words.join('、') + '。每条边都存了一段字符串，度为 1 的非结尾结点已被合并。',
          sn({}, '建树完成：' + words.join('、')));
      } else if (key === 'insert') {
        if (!arg) { push(st, [0], '请在「单词」输入框中填写要插入的单词。', sn({}, '插入失败：单词为空', true)); }
        else { insert(arg, false); }
      } else if (key === 'find') {
        if (!arg) { push(st, [0], '请在「单词」输入框中填写要查找的单词。', sn({}, '查找失败：单词为空', true)); }
        else { search(arg, false); }
      } else if (key === 'prefix') {
        if (!arg) { push(st, [0], '请在「前缀」输入框中填写要查询的前缀。', sn({}, '查询失败：前缀为空', true)); }
        else { search(arg, true); }
      } else {
        push(st, [0], '未知操作。', sn({}, '未知操作', true));
      }
      return { steps: st, state: state };
    },
    render: function (kr, s) {
      if (!s || !s.tree) {
        kr.html('__t', S.text(500, 300, '压缩字典树：点击「按序列建树」开始，边上存的是一段字符串', 'vs'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 26, '压缩字典树 Radix Tree（边标签 = 一段字符串，绿色 ✓ 为单词结尾）', 'vt'));
      kr.html('__m', S.text(500, 52, s.msg || '', s.warn ? 'vwarn' : 'vs'));

      function kidsOf(n) {
        return (n.kids || []).slice().sort(function (a, b) { return String(a.label) < String(b.label) ? -1 : 1; });
      }
      var d = depthOf(s.tree, kidsOf);
      var dy = Math.max(64, Math.min(96, (560 - 100) / Math.max(1, d)));
      var pos = layoutNary(s.tree, kidsOf, { top: 100, dy: dy, sp: 118 });
      var ge = kr.g('__E', 'translate(0,0)', 'k'), gn = kr.g('__N', 'translate(0,0)', 'k');
      var nodeMap = {};
      (function coll2(n) { nodeMap[n.id] = n; (n.kids || []).forEach(coll2); })(s.tree);

      (function walk(n) {
        var p = pos[n.id];
        var ks = kidsOf(n);
        for (var i = 0; i < ks.length; i++) {
          var c = ks[i], cp = pos[c.id];
          var ekey = n.id + '|' + c.id;
          var ecls = (s.edgeCls && s.edgeCls[ekey]) || '';
          kr.html('e_' + ekey, S.line(p.x, p.y, cp.x, cp.y, 'edge tree ' + ecls), ge);
          var ex2 = cp.x - p.x, ey2 = cp.y - p.y, EL2 = Math.sqrt(ex2 * ex2 + ey2 * ey2) || 1;
          var ux2 = ex2 / EL2, uy2 = ey2 / EL2;
          var rn = (n.id === s.tree.id ? 28 : (n.end ? 20 : 15)), rc = (c.end ? 20 : 15);
          var seg2 = Math.max(0, EL2 - rn - rc), mid2 = rn + seg2 / 2;
          var bw2 = Math.max(24, 14 + 11 * String(c.label).length);
          var hw2 = bw2 / 2 + 3, hh2 = 15, off2 = hw2 + Math.max(rn, rc) + 2;
          var mx2 = (p.x + cp.x) / 2, my2 = (p.y + cp.y) / 2;
          function clash2(x, y) {
            if (x - hw2 < 42 || x + hw2 > 958) { return true; }
            if (Math.abs(x - p.x) < hw2 + rn && Math.abs(y - p.y) < hh2 + rn) { return true; }
            if (Math.abs(x - cp.x) < hw2 + rc && Math.abs(y - cp.y) < hh2 + rc) { return true; }
            if (n.end && Math.abs(y - (p.y + 36)) < hh2 + 9 && Math.abs(x - p.x) < hw2 + 15) { return true; }
            for (var oid in nodeMap) {
              if (oid === n.id || oid === c.id) { continue; }
              var on2 = nodeMap[oid], op2 = pos[oid];
              if (!op2) { continue; }
              var orx = (oid === s.tree.id ? 28 : (on2.end ? 20 : 15));
              var ory = (oid === s.tree.id ? 20 : (on2.end ? 20 : 15));
              if (Math.abs(x - op2.x) < hw2 + orx && Math.abs(y - op2.y) < hh2 + ory) { return true; }
              if (on2.end && Math.abs(y - (op2.y + 34)) < hh2 + 9 && Math.abs(x - op2.x) < hw2 + 15) { return true; }
            }
            return false;
          }
          var lx2 = mx2, ly2 = my2;
          var cand2 = [[mx2 - uy2 * off2, my2 + ux2 * off2], [mx2 + uy2 * off2, my2 - ux2 * off2], [mx2, my2]];
          for (var ci2 = 0; ci2 < cand2.length; ci2++) {
            if (!clash2(cand2[ci2][0], cand2[ci2][1])) { lx2 = cand2[ci2][0]; ly2 = cand2[ci2][1]; break; }
          }
          kr.g('l_' + ekey, 'translate(' + lx2 + ',' + ly2 + ')', 'k', edgeBox(c.label, ecls === 'hl' ? 'active' : ''), ge);
          walk(c);
        }
        var cls = (s.nodeCls && s.nodeCls[n.id]) || (n.end ? 'done' : '');
        var inner;
        if (n.id === s.tree.id) {
          inner = S.rect(-28, -20, 56, 40) + S.text(0, 0, '根');
        } else if (n.end) {
          inner = S.circle(0, 0, 20) + S.text(0, -2, '✓') + S.text(0, 34, n.word || '', 'nd-label');
        } else {
          inner = S.circle(0, 0, 15);
        }
        kr.g('n_' + n.id, 'translate(' + p.x + ',' + p.y + ')', 'k nd ' + cls, inner, gn);
      })(s.tree);
      kr.end();
    }
  });

})();
