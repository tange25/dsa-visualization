/* ============================================================
   字符串算法 · 字典树（Trie）（trie）
   自原 js/viz-strings.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.strings;
  var push = H.push, depthOf = H.depthOf, layoutNary = H.layoutNary, mkTNode = H.mkTNode;

  DSV.register({
    id: 'trie', name: '字典树（Trie）', category: '字符串算法',
    desc: '多叉树结构：每条边代表一个字符，从根到某个结点的路径即为一个前缀，单词结尾结点打标记。插入 / 查找 / 前缀查询均为 O(L)（L 为单词长度），空间换时间，适合前缀匹配与自动补全。',
    viewBox: '0 0 1000 660',
    code: [
      'insert(w):',
      '  node = root; i = 0',
      '  for 每个字符 c in w:',
      '    if node 有字符 c 对应的子结点:',
      '      node = 该子结点                 // 沿已有边下行',
      '    else:',
      '      新建子结点 c，挂在 node 下      // 开辟新分支',
      '      node = 新结点',
      '  node.end = true                     // 标记单词结尾',
      '',
      'find(w) / startsWith(p):',
      '  node = root',
      '  for 每个字符 c:',
      '    if node 没有 c 这条边: return false',
      '    node = 该子结点',
      '  return find ? node.end : true       // 前缀查询只需走通'
    ],
    inputs: [{ key: 'words', label: '单词序列', def: 'cat,car,card,care,dog,do,done', hint: '逗号分隔，最多 8 个单词' }],
    actions: [
      { key: 'build', label: '按序列建树', primary: true },
      { key: 'insert', label: '插入单词', arg: { label: '单词', def: 'cat' } },
      { key: 'find', label: '查找单词', arg: { label: '单词', def: 'card' } },
      { key: 'prefix', label: '前缀查询', arg: { label: '前缀', def: 'ca' } }
    ],
    samples: [
      { label: '示例：共享前缀 car/card/care', values: { words: 'cat,car,card,care,dog,do,done' } },
      { label: '示例：app 系列', values: { words: 'app,apple,application,ban,banana,band' } }
    ],
    random: function () {
      var pool = ['cat', 'car', 'card', 'care', 'dog', 'do', 'done', 'try', 'tree', 'tea', 'ten', 'in', 'ink', 'app', 'apple', 'bat', 'bay', 'sea', 'set', 'sun'];
      var w = DSV.shuffle(pool).slice(0, DSV.ri(4, 6));
      w.sort();
      return { words: w.join(',') };
    },
    run: function (v, action, state) {
      var words = DSV.toks(v.words).slice(0, 8).map(function (w) { return String(w).slice(0, 10); });
      var key = (action && action.key) || 'build';
      var arg = String((action && action.arg) == null ? '' : action.arg).replace(/\s+/g, '').slice(0, 10);
      if (!state || !state.root) { state = { next: 1, root: mkTNode('t0', '') }; }
      var st = [];

      function sn(hl, msg, warn) {
        hl = hl || {};
        return { tree: DSV.clone(state.root), nodeCls: DSV.clone(hl.node || {}), edgeCls: DSV.clone(hl.edge || {}), msg: msg || '', warn: !!warn };
      }

      /* ---------- 插入 ---------- */
      function insert(word, prefix) {
        var node = state.root;
        push(st, [0, 1], '插入单词 “' + word + '”：从根结点出发。', sn({ node: (function () { var o = {}; o[node.id] = 'active'; return o; })() },
          '插入 “' + word + '”'));
        for (var i = 0; i < word.length; i++) {
          var ch = word.charAt(i);
          var ekey = node.id + '|' + ch;
          var child = node.kids[ch];
          var ha = {}; ha[node.id] = 'active';
          push(st, [2], '取单词的第 ' + (i + 1) + ' 个字符 “' + ch + '”（共 ' + word.length + ' 个），在当前结点的孩子里查找。',
            sn({ node: ha }, '处理第 ' + (i + 1) + ' 个字符 “' + ch + '”'));
          if (child) {
            var h1 = {}; h1[node.id] = 'active';
            var e1 = {}; e1[ekey] = 'hl';
            push(st, [3], '第 ' + (i + 1) + ' 个字符 “' + ch + '”：当前结点已经有 “' + ch + '” 这条边，直接复用，不新建结点。',
              sn({ node: h1, edge: e1 }, '沿已有边 “' + ch + '” 下行'));
            node = child;
            var h2 = {}; h2[node.id] = 'active';
            push(st, [4], '沿边下行到结点 “' + ch + '”，继续处理下一个字符。', sn({ node: h2 }, '到达 “' + ch + '”'));
          } else {
            var h3 = {}; h3[node.id] = 'active';
            push(st, [4, 5], '第 ' + (i + 1) + ' 个字符 “' + ch + '”：当前结点没有 “' + ch + '” 这条边，需要新建分支。',
              sn({ node: h3 }, '缺少边 “' + ch + '”，准备新建'));
            var nn = mkTNode('t' + (state.next++), ch);
            node.kids[ch] = nn;
            var h4 = {}; h4[nn.id] = 'swap';
            var e4 = {}; e4[ekey] = 'hl';
            push(st, [6], '新建结点 “' + ch + '” 并挂在父结点下（红色 swap 表示写入新结点）。',
              sn({ node: h4, edge: e4 }, '新建结点 “' + ch + '”'));
            node = nn;
          }
        }
        node.end = true; node.word = word;
        var h5 = {}; h5[node.id] = 'active';
        push(st, [7], '单词 “' + word + '” 的字符全部处理完毕，把该结点标记为单词结尾（end = true，绿色 ✓）。',
          sn({ node: h5 }, prefix ? '已插入 “' + word + '”' : '“' + word + '” 插入完成'));
      }

      /* ---------- 查找 / 前缀 ---------- */
      function search(word, isPrefix) {
        var node = state.root;
        push(st, [9, 10], (isPrefix ? '前缀查询 “' + word + '”' : '查找单词 “' + word + '”') + '：从根结点出发逐字符下行。',
          sn({ node: (function () { var o = {}; o[node.id] = 'active'; return o; })() }, '查找 “' + word + '”'));
        for (var i = 0; i < word.length; i++) {
          var ch = word.charAt(i);
          var child = node.kids[ch];
          if (!child) {
            var h0 = {}; h0[node.id] = 'swap';
            push(st, [12], '当前结点没有 “' + ch + '” 这条边，走不下去 —— “' + word + '” ' + (isPrefix ? '不是任何单词的前缀。' : '不存在于字典树中。'),
              sn({ node: h0 }, '“' + word + '” ' + (isPrefix ? '不是已有前缀' : '不存在'), true));
            return;
          }
          var h1 = {}; h1[node.id] = 'active';
          var e1 = {}; e1[node.id + '|' + ch] = 'hl';
          push(st, [13], '第 ' + (i + 1) + ' 个字符 “' + ch + '”：有这条边，沿边下行到子结点。',
            sn({ node: h1, edge: e1 }, '匹配 “' + ch + '”'));
          node = child;
          var h2 = {}; h2[node.id] = 'active';
          push(st, [13], '到达结点 “' + ch + '”，继续匹配下一个字符。', sn({ node: h2 }, '到达 “' + ch + '”'));
        }
        if (isPrefix) {
          var cnt = 0;
          (function cntEnd(n) { if (n.end) { cnt++; } var ks = Object.keys(n.kids); for (var q = 0; q < ks.length; q++) { cntEnd(n.kids[ks[q]]); } })(node);
          var h3 = {}; h3[node.id] = 'active';
          push(st, [14], '前缀 “' + word + '” 的每条字符边都走得通，因此它存在；该前缀下面共有 ' + cnt + ' 个单词。',
            sn({ node: h3 }, '前缀 “' + word + '” 存在，含 ' + cnt + ' 个单词'));
        } else if (node.end) {
          var h4 = {}; h4[node.id] = 'active';
          push(st, [14], '所有字符都匹配成功，且该结点带有单词结尾标记（end = true），所以 “' + word + '” 存在于字典树中。',
            sn({ node: h4 }, '“' + word + '” 存在'));
        } else {
          var h5 = {}; h5[node.id] = 'swap';
          push(st, [14], '所有字符都能走通，但该结点没有单词结尾标记，说明 “' + word + '” 只是某个单词的前缀，并不存在于字典树中。',
            sn({ node: h5 }, '“' + word + '” 只是前缀，不存在', true));
        }
      }

      if (key === 'build') {
        state = { next: 1, root: mkTNode('t0', '') };
        push(st, [0], '建树：先创建一棵只含根结点的空字典树，然后依次插入 ' + words.length + ' 个单词。', sn({}, '初始化空字典树（只有根结点）'));
        if (!words.length) {
          push(st, [0], '单词序列为空，无法建树。', sn({}, '请在「单词序列」输入框中填写逗号分隔的单词', true));
        }
        for (var w = 0; w < words.length; w++) { insert(words[w], true); }
        push(st, [7], '建树完成，共插入 ' + words.length + ' 个单词：' + words.join('、') + '。',
          sn({}, '建树完成：' + words.join('、')));
      } else if (key === 'insert') {
        if (!arg) { push(st, [0], '请在「单词」输入框中填写要插入的单词。', sn({}, '插入失败：单词为空', true)); }
        else { insert(arg, false); }
      } else if (key === 'find') {
        if (!arg) { push(st, [9], '请在「单词」输入框中填写要查找的单词。', sn({}, '查找失败：单词为空', true)); }
        else { search(arg, false); }
      } else if (key === 'prefix') {
        if (!arg) { push(st, [9], '请在「前缀」输入框中填写要查询的前缀。', sn({}, '查询失败：前缀为空', true)); }
        else { search(arg, true); }
      } else {
        push(st, [0], '未知操作。', sn({}, '未知操作', true));
      }
      return { steps: st, state: state };
    },
    render: function (kr, s) {
      if (!s || !s.tree) {
        kr.html('__t', S.text(500, 300, '字典树 Trie：点击「按序列建树」开始，或逐个插入单词', 'vs'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 26, '字典树 Trie（绿色 ✓ 结点表示单词结尾）', 'vt'));
      kr.html('__m', S.text(500, 52, s.msg || '', s.warn ? 'vwarn' : 'vs'));

      function kidsOf(n) {
        var ks = Object.keys(n.kids || {}).sort();
        return ks.map(function (k) { return n.kids[k]; });
      }
      var d = depthOf(s.tree, kidsOf);
      var dy = Math.max(46, Math.min(70, (560 - 100) / Math.max(1, d)));
      var pos = layoutNary(s.tree, kidsOf, { top: 100, dy: dy, sp: 112 });
      var ge = kr.g('__E', 'translate(0,0)', 'k'), gn = kr.g('__N', 'translate(0,0)', 'k');

      (function walk(n) {
        var p = pos[n.id];
        var ks = kidsOf(n);
        for (var i = 0; i < ks.length; i++) {
          var c = ks[i], cp = pos[c.id];
          var ekey = n.id + '|' + c.ch;
          var ecls = (s.edgeCls && s.edgeCls[ekey]) || '';
          kr.html('e_' + ekey, S.line(p.x, p.y, cp.x, cp.y, 'edge tree ' + ecls), ge);
          walk(c);
        }
        var cls = (s.nodeCls && s.nodeCls[n.id]) || (n.end ? 'done' : '');
        var inner;
        if (n.id === s.tree.id) {
          inner = S.rect(-28, -20, 56, 40) + S.text(0, 0, '根');
        } else if (n.end) {
          inner = S.circle(0, 0, 22) + S.text(0, 0, n.ch) + S.text(14, -14, '✓') + S.text(0, 34, n.word || '', 'nd-label');
        } else {
          inner = S.circle(0, 0, 22) + S.text(0, 0, n.ch);
        }
        kr.g('n_' + n.id, 'translate(' + p.x + ',' + p.y + ')', 'k nd ' + cls, inner, gn);
      })(s.tree);
      kr.end();
    }
  });

})();
