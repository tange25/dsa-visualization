/* ============================================================
   字符串算法 · AC 自动机（str-ac）
   自原 js/viz-strings.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.strings;
  var push = H.push, rep = H.rep, drawChars = H.drawChars, depthOf = H.depthOf,
      layoutNary = H.layoutNary, mkTNode = H.mkTNode;

  DSV.register({
    id: 'str-ac', name: 'AC 自动机', category: '字符串算法',
    desc: '把多个模式串建成 Trie，再用 BFS 给每个结点算 fail 指针（类似 KMP 的回退）：扫描文本一次不停机，失配沿 fail 回退。建树 O(Σ模式长度)，扫描 O(文本长度 + 命中数)。',
    code: [
      '// 1. 建 Trie',
      'for 每个模式串 w: 逐字符插入 Trie，结尾结点记 out=w',
      '// 2. BFS 求 fail',
      '根的孩子 fail = 根；入队',
      'while 队列非空:',
      '  u = 出队',
      '  for u 的每个孩子 v（边 c）:',
      '    f = u.fail',
      '    while f 且 f 没有 c 这条边: f = f.fail',
      '    v.fail = (f 有 c 边 ? f 的 c 孩子 : 根)',
      '    v 入队',
      '// 3. 扫描文本',
      'p = 根',
      'for c in 文本:',
      '  while p 且 p 没有 c 边: p = p.fail',
      '  p = p 的 c 孩子（或根）',
      '  if p.out: 报告命中 p.out'
    ],
    inputs: [
      { key: 'patterns', label: '模式串集合（每行一个）', def: 'he\nshe\nhis\nhers', hint: '每行一个单词', multiline: true },
      { key: 'text', label: '文本串 T', def: 'ushers', hint: '长度不超过 30' }
    ],
    actions: [{ key: 'run', label: '开始匹配', primary: true }],
    samples: [
      { label: '示例：经典多模式', values: { patterns: 'he\nshe\nhis\nhers', text: 'ushers' } },
      { label: '示例：命中多次', values: { patterns: 'he\nshe', text: 'aaasheaahe' } }
    ],
    random: function () {
      var pool = ['he', 'she', 'his', 'hers', 'hi', 'is'];
      var pats = DSV.shuffle(pool).slice(0, 3);
      return { patterns: pats.join('\n'), text: 'ushersheishers' };
    },
    run: function (v) {
      var words = String(v.patterns == null ? '' : v.patterns).split(/\r?\n/).map(function (w) { return w.trim(); }).filter(function (w) { return w !== ''; }).slice(0, 6);
      var T = String(v.text == null ? '' : v.text).replace(/\s+/g, '').slice(0, 30);
      var steps = [];
      if (!words.length || !T.length) {
        return [{ code: [1], desc: '输入无效：请至少填一个模式串（每行一个）与一段文本。', snap: { msg: '每行一个模式串，并填写文本串', warn: true } }];
      }
      var root = mkTNode('a0', '');
      root.failId = 'a0';
      var seq = 1, i, c;
      words.forEach(function (w) {
        var n = root;
        for (var j = 0; j < w.length; j++) {
          var ch = w.charAt(j);
          if (!n.kids[ch]) { n.kids[ch] = mkTNode('a' + (seq++), ch); }
          n = n.kids[ch];
        }
        n.end = true; n.word = w;
      });
      function byId(id) {
        var found = null;
        (function w(nn) {
          if (found || !nn) { return; }
          if (nn.id === id) { found = nn; return; }
          for (var k in nn.kids) { if (nn.kids.hasOwnProperty(k)) { w(nn.kids[k]); } }
        })(root);
        return found;
      }
      function tsnap(o) {
        o = o || {};
        return { tree: DSV.clone(root), text: T, nodeCls: o.nodeCls || {}, matches: o.matches || [],
          tcls: o.tcls || rep(T.length), msg: o.msg || '', warn: !!o.warn };
      }
      push(steps, [1, 2], '第一步：把 ' + words.length + ' 个模式串 [' + words.join('、') + '] 逐字符插入 Trie，结尾结点打 ✓。',
        tsnap({ msg: 'Trie 建好' }));
      var queue = [];
      for (c in root.kids) {
        if (!root.kids.hasOwnProperty(c)) { continue; }
        root.kids[c].failId = 'a0';
        queue.push(root.kids[c]);
      }
      push(steps, [3, 4], '第二步：BFS 求 fail 指针。根的所有孩子 fail 先指向根并入队。',
        tsnap({ msg: '根孩子入队' }));
      while (queue.length) {
        var u = queue.shift();
        for (var ch in u.kids) {
          if (!u.kids.hasOwnProperty(ch)) { continue; }
          var v = u.kids[ch];
          var f = byId(u.failId);
          while (f && f.id !== 'a0' && !f.kids[ch]) { f = byId(f.failId); }
          v.failId = (f && f.kids[ch]) ? f.kids[ch].id : 'a0';
          queue.push(v);
          (function (uu, vv, chh) {
            var h = {}; h[vv.id] = 'active';
            push(steps, [5, 6, 7, 8], '处理边 “' + chh + '”（父=' + (uu.ch || '根') + ' → 子=' + vv.ch + '）：从 u.fail=' + (uu.failId === 'a0' ? '根' : byId(uu.failId).ch) + ' 开始沿 fail 回退，找到第一条有 ' + chh + ' 这条边的结点，于是 ' + vv.ch + '.fail = ' + (byId(vv.failId).ch || '根') + '。',
              tsnap({ nodeCls: h, msg: vv.ch + '.fail = ' + (byId(vv.failId).ch || '根') }));
          })(u, v, ch);
        }
      }
      push(steps, [9], 'fail 指针全部就绪（图中虚线即 fail 边）。下面扫描文本 “' + T + '”。',
        tsnap({ msg: '开始扫描文本' }));
      var p = root, matches = [];
      for (i = 0; i < T.length; i++) {
        var ch2 = T.charAt(i), back = 0, f = p;
        while (f && f.id !== 'a0' && !f.kids[ch2]) { f = byId(f.failId); back++; }
        p = f && f.kids[ch2] ? f.kids[ch2] : root;
        if (p.end) {
          matches.push([i, p.word]);
          var tcOk = rep(T.length);
          for (var q = 0; q < T.length; q++) { tcOk[q] = 'dim'; }
          for (var q2 = i - p.word.length + 1; q2 <= i; q2++) { tcOk[q2] = 'done'; }
          (function (pp, backk, ii) {
            var h = {}; h[pp.id] = 'done';
            push(steps, [11, 12], '扫描 T[' + ii + ']=“' + T.charAt(ii) + '”' + (backk ? '：失配沿 fail 回退 ' + backk + ' 次' : '：直接沿边下行') + '，到达结尾结点 → 命中模式串 “' + pp.word + '”。',
              tsnap({ nodeCls: h, matches: matches.slice(), tcls: tcOk, msg: '命中 “' + pp.word + '”（位置 ' + ii + '）' }));
          })(p, back, i);
        } else {
          (function (pp, backk, ii) {
            var h = {}; if (pp) { h[pp.id] = 'active'; }
            var tc = rep(T.length); tc[ii] = 'active';
            push(steps, [11], '扫描 T[' + ii + ']=“' + T.charAt(ii) + '”' + (backk ? '：失配沿 fail 回退 ' + backk + ' 次后匹配' : '：沿边直接下行') + '，当前结点暂无输出。',
              tsnap({ nodeCls: h, matches: matches.slice(), tcls: tc, msg: '处理 T[' + ii + ']=“' + T.charAt(ii) + '”' }));
          })(p, back, i);
        }
      }
      push(steps, [12], '扫描结束：' + (matches.length ? '共命中 ' + matches.length + ' 次：' + matches.map(function (m2) { return '“' + m2[1] + '”@' + m2[0]; }).join('，') + '。' : '未命中任何模式串。'),
        tsnap({ matches: matches.slice(), tcls: rep(T.length), msg: matches.length ? '完成：' + matches.length + ' 次命中' : '完成：未命中' }));
      return steps;
    },
    render: function (kr, s) {
      if (!s || !s.tree) {
        kr.html('__e', S.text(500, 280, (s && s.msg) || 'AC 自动机：填好模式串与文本后点击「开始匹配」', 'vs'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 26, 'AC 自动机（虚线 = fail 指针）', 'vt'));
      kr.html('__s', S.text(500, 50, s.msg || '', 'vs'));
      function kidsOf(nn) {
        var ks = [];
        for (var k in nn.kids) { if (nn.kids.hasOwnProperty(k)) { ks.push(nn.kids[k]); } }
        return ks;
      }
      var d = depthOf(s.tree, kidsOf);
      var dy = Math.max(46, Math.min(60, (380 - 120) / Math.max(1, d)));
      var pos = layoutNary(s.tree, kidsOf, { top: 130, dy: dy, sp: 100 });
      /* fail 边（虚线曲线） */
      var fe = '';
      (function w(nn) {
        var pp = pos[nn.id];
        if (nn.failId && nn.failId !== 'a0' && pos[nn.failId] && pp) {
          var fp = pos[nn.failId];
          fe += S.path('M ' + pp.x + ' ' + (pp.y + 16) + ' C ' + pp.x + ' ' + (pp.y + 66) + ', ' + fp.x + ' ' + (fp.y + 66) + ', ' + fp.x + ' ' + (fp.y + 16), 'edge path', 'stroke-dasharray="5 4"');
        }
        kidsOf(nn).forEach(w);
      })(s.tree);
      kr.html('__fe', fe);
      /* Trie 边与结点 */
      var ge = kr.g('__E', 'translate(0,0)', 'k'), gn = kr.g('__N', 'translate(0,0)', 'k');
      (function walk(nn) {
        var pp = pos[nn.id], ks = kidsOf(nn);
        for (var i = 0; i < ks.length; i++) {
          var cp = pos[ks[i].id];
          kr.html('e_' + nn.id + '_' + ks[i].ch, S.line(pp.x, pp.y, cp.x, cp.y, 'edge tree'), ge);
          walk(ks[i]);
        }
        var cls = s.nodeCls[nn.id] || (nn.end ? 'done' : '');
        var inner = (nn.id === 'a0')
          ? S.rect(-22, -15, 44, 30) + S.text(0, 0, '根')
          : S.circle(0, 0, 17) + S.text(0, 0, nn.ch) + (nn.end ? S.text(10, -10, '✓') : '');
        kr.g('n_' + nn.id, 'translate(' + pp.x + ',' + pp.y + ')', 'k nd ' + cls, inner, gn);
      })(s.tree);
      /* 文本行 */
      drawChars(kr, 't', s.text.split(''), 470, { label: '文本串 T（高亮 = 命中区间）', cls: s.tcls });
      kr.end();
    }
  });

})();
