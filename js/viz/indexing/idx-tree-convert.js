/* ============================================================
   索引结构 · 树、森林与二叉树转换（idx-tree-convert）
   自原 js/viz-indexing1.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.indexing;
  var push = H.push;

  DSV.register({
    id: 'idx-tree-convert', name: '树、森林与二叉树转换', category: '索引结构',
    desc: '左孩子右兄弟法：原树中结点的第一个孩子作二叉树的左孩子，下一个兄弟作右孩子，森林中后一棵树的根作前一棵树根的右孩子。转换一一对应且可逆，过程 O(n)，把无序树问题转化为熟悉的二叉树问题。',
    code: [
      '// 原树 → 二叉树（左孩子右兄弟）',
      'convert(森林):',
      '  for 每个原结点 u:',
      '    if u 有第一个孩子 c0:',
      '      c0 成为 u 在二叉树中的左孩子',
      '    for u 的兄弟链 c1, c2, ...:',
      '      c(i+1) 成为 c(i) 的右孩子      // 兄弟连成右链',
      '  if 有多棵树:',
      '    第 i+1 棵树的根成为第 i 棵树根的右孩子'
    ],
    inputs: [{ key: 'edges', label: '边表（每行：父结点 孩子结点）', def: 'A B\nA C\nA D\nB E\nB F\nD G', hint: '每行一对，空格分隔', multiline: true }],
    actions: [{ key: 'run', label: '开始转换', primary: true }],
    samples: [
      { label: '示例：普通树', values: { edges: 'A B\nA C\nA D\nB E\nB F\nD G' } },
      { label: '示例：森林（两棵树）', values: { edges: 'A B\nA C\nD E\nD F' } }
    ],
    random: function () {
      var names = 'ABCDEFG';
      var lines = [], used = 1, i;
      var nkids = DSV.ri(2, 3);
      for (i = 0; i < nkids && used < 7; i++) {
        var k = names.charAt(used++);
        lines.push('A ' + k);
        if (Math.random() < 0.6 && used < 7) { lines.push(k + ' ' + names.charAt(used++)); }
      }
      return { edges: lines.join('\n') };
    },
    run: function (v) {
      var lines = String(v.edges == null ? '' : v.edges).split(/\r?\n/);
      var reg = {}, children = [], steps = [], i, nm;
      for (i = 0; i < lines.length; i++) {
        var t = lines[i].split(/[\s,，]+/).filter(function (x) { return x !== ''; });
        if (t.length < 2) { continue; }
        var p = t[0].slice(0, 6), c = t[1].slice(0, 6);
        if (!reg[p]) { reg[p] = { id: p, name: p, kids: [] }; }
        if (!reg[c]) { reg[c] = { id: c, name: c, kids: [] }; }
        reg[p].kids.push(reg[c]);
        children.push(c);
      }
      var roots = [];
      for (nm in reg) {
        if (!reg.hasOwnProperty(nm)) { continue; }
        if (children.indexOf(nm) < 0) { roots.push(reg[nm]); }
      }
      if (!roots.length) {
        return [{ code: [1], desc: '输入无效：请填写边表（每行「父 子」一对）。', snap: { empty: true, msg: '示例：A B / A C / B E（每行一对）' } }];
      }
      var bin = {};
      for (nm in reg) { if (reg.hasOwnProperty(nm)) { bin[nm] = { id: 'b_' + nm, v: nm, left: null, right: null }; } }
      function csnap(hl, msg) {
        return {
          wrap: { id: 'WRAP', kids: roots.map(function (r) { return { id: r.id, name: r.name, kids: r.kids }; }) },
          binRoot: DSV.clone(bin[roots[0].name]),
          hl: hl || {}, msg: msg || ''
        };
      }
      var namesTxt = '';
      for (nm in reg) { if (reg.hasOwnProperty(nm)) { namesTxt += (namesTxt ? '、' : '') + nm; } }
      push(steps, [1], '原结构：共 ' + roots.length + ' 棵树（森林），结点 ' + namesTxt + '。下面用「左孩子右兄弟」法逐结点转换为二叉树。',
        csnap({}, '原结构就绪'));
      var queue = roots.slice();
      while (queue.length) {
        var u = queue.shift();
        var kids = u.kids;
        var h = {}; h[u.name] = 'active';
        if (kids.length) {
          bin[u.name].left = bin[kids[0].name];
          var chain = '';
          for (i = 0; i < kids.length - 1; i++) {
            bin[kids[i].name].right = bin[kids[i + 1].name];
            chain += (chain ? '、' : '') + kids[i].name + ' 的右孩子 = ' + kids[i + 1].name;
          }
          push(steps, [2, 3], '处理结点 ' + u.name + '：第一个孩子 ' + kids[0].name + ' 成为它在二叉树中的左孩子' +
            (kids.length > 1 ? '；其余兄弟连成右链：' + chain + '。' : '；它没有其他兄弟。'),
            csnap(h, u.name + ' 的第一个孩子 ' + kids[0].name + ' 作左孩子'));
          for (i = 0; i < kids.length; i++) { queue.push(kids[i]); }
        } else {
          push(steps, [2], '处理叶子结点 ' + u.name + '：它没有孩子，左孩子位置留空。',
            csnap(h, u.name + ' 是叶子'));
        }
      }
      if (roots.length > 1) {
        for (i = 0; i < roots.length - 1; i++) { bin[roots[i].name].right = bin[roots[i + 1].name]; }
        var rt = roots.map(function (r) { return r.name; }).join(' → ');
        push(steps, [6, 7], '这是一片森林：把第 2…' + roots.length + ' 棵树的根依次作为前一棵树根的右孩子（' + rt + '），整片森林就对应一棵二叉树。',
          csnap({}, '森林根之间连成右链'));
      }
      push(steps, [1], '转换完成：左图是原树/森林，右图是等价二叉树（右链=兄弟）。反之，把右图左孩子的左子孙全作孩子、右子孙全作兄弟即可还原原树。',
        csnap({}, '转换完成'));
      return steps;
    },
    render: function (kr, s) {
      if (!s || s.empty) {
        kr.html('__e', S.text(500, 280, (s && s.msg) || '树/森林转二叉树：在边表里每行填一对「父 子」。', 'vs'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 26, '树、森林 → 二叉树（左孩子右兄弟法）', 'vt'));
      kr.html('__s', S.text(500, 50, s.msg || '', 'vs'));
      kr.html('__ol', S.text(240, 84, '原树 / 森林', 'vt'));
      kr.html('__bl', S.text(760, 84, '对应二叉树', 'vt'));
      function layN(root) {
        var slot = {}, dep = {}, cursor = 0;
        (function w(nn, d) {
          dep[nn.id] = d;
          var ks = nn.kids || [];
          if (!ks.length) { slot[nn.id] = cursor++; return; }
          for (var i = 0; i < ks.length; i++) { w(ks[i], d + 1); }
          slot[nn.id] = (slot[ks[0].id] + slot[ks[ks.length - 1].id]) / 2;
        })(root, 0);
        var span = Math.max(1, cursor - 1), pos = {};
        for (var id in slot) {
          if (!slot.hasOwnProperty(id)) { continue; }
          pos[id] = { x: 240 + (slot[id] - (span - 1) / 2) * (360 / span), y: 130 + dep[id] * 72 };
        }
        return pos;
      }
      var opos = layN(s.wrap);
      var oge = kr.g('__oe', 'translate(0,0)', 'k'), ogn = kr.g('__on', 'translate(0,0)', 'k');
      (function ow(nn) {
        var p = opos[nn.id], ks = nn.kids || [];
        for (var i = 0; i < ks.length; i++) {
          var cp = opos[ks[i].id];
          kr.html('oe_' + nn.id + '_' + ks[i].id, S.line(p.x, p.y, cp.x, cp.y, 'edge tree'), oge);
          ow(ks[i]);
        }
        if (nn.id === 'WRAP') { return; }
        kr.g('on_' + nn.id, 'translate(' + p.x + ',' + p.y + ')', 'k nd ' + (s.hl[nn.name] || ''),
          S.circle(0, 0, 18) + S.text(0, 0, nn.name), ogn);
      })(s.wrap);
      var blay = DSV.treeLayout(s.binRoot, { w: 440, top: 130, dy: 72, nodeSize: 44 });
      var bpos = blay.pos;
      var bge = kr.g('__be', 'translate(520,0)', 'k'), bgn = kr.g('__bn', 'translate(520,0)', 'k');
      (function bw(nn) {
        if (!nn) { return; }
        var p = bpos[nn.id];
        if (!p) { return; }
        if (nn.left && bpos[nn.left.id]) { kr.html('be_' + nn.id + '_l', S.line(p.x, p.y, bpos[nn.left.id].x, bpos[nn.left.id].y, 'edge tree'), bge); }
        if (nn.right && bpos[nn.right.id]) { kr.html('be_' + nn.id + '_r', S.line(p.x, p.y, bpos[nn.right.id].x, bpos[nn.right.id].y, 'edge path'), bge); }
        kr.g('bn_' + nn.id, 'translate(' + p.x + ',' + p.y + ')', 'k nd ' + (s.hl[nn.v] || ''),
          S.circle(0, 0, 18) + S.text(0, 0, nn.v), bgn);
        bw(nn.left); bw(nn.right);
      })(s.binRoot);
      kr.end();
    }
  });

})();
