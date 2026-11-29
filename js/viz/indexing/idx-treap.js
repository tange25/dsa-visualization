/* ============================================================
   索引结构 · Treap 树堆（idx-treap）
   自原 js/viz-indexing1.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.indexing;
  var push = H.push, one = H.one, mkNode = H.mkNode, hOf = H.hOf, updH = H.updH,
      findParent = H.findParent, rotate = H.rotate, rotName = H.rotName;

  DSV.register({
    id: 'idx-treap', name: 'Treap 树堆', category: '索引结构',
    desc: '每个结点同时存键值 k 与随机优先级 pr：按 k 满足二叉搜索树、按 pr 满足小根堆。插入后沿路径向上旋转维持堆性质，删除时把结点旋转成叶子再摘掉；随机 pr 使树期望平衡，三种操作期望均为 O(log n)，比 AVL 实现更简单。',
    code: [
      '// 结点 = 键值 k（BST 序）+ 随机优先级 pr（小根堆）',
      'insert(x, pr):',
      '  先按 BST 规则把 x 插到叶子位置',
      '  while 父结点.pr > 当前结点.pr:',
      '    把当前结点向上旋转（左旋 / 右旋）',
      '',
      'delete(x):',
      '  while x 不是叶子:',
      '    把孩子中 pr 较小的那个旋转上来',
      '  删除叶子 x'
    ],
    inputs: [
      { key: 'init', label: '键值序列', def: '20,50,30,80,10,60', hint: '逗号分隔' },
      { key: 'prs', label: '优先级序列（可空）', def: '5,2,8,1,9,3', hint: '与键值一一对应，留空则随机生成' }
    ],
    actions: [
      { key: 'build', label: '建堆插入', primary: true },
      { key: 'insert', label: '插入', arg: { label: '键值', def: '40' } },
      { key: 'delete', label: '删除', arg: { label: '键值', def: '30' } }
    ],
    samples: [
      { label: '示例：插入即旋转', values: { init: '20,50,30,80,10,60', prs: '5,2,8,1,9,3' } },
      { label: '示例：优先级随机', values: { init: '10,20,30,40', prs: '' } }
    ],
    random: function () {
      var n = DSV.ri(5, 7);
      return { init: DSV.uniq(DSV.randArr(n, 10, 99)).join(','), prs: DSV.shuffle(DSV.randArr(n, 1, 99)).join(',') };
    },
    run: function (v, action, state) {
      var st = state || { root: null, next: 1 };
      var steps = [];
      var key = (action && action.key) || 'build';
      var arg = (action && action.arg != null) ? String(action.arg).trim() : '';
      var i;
      function snap(hl, msg) { return { root: DSV.clone(st.root), hl: hl || {}, msg: msg || '' }; }
      /** BST 插入，返回新结点（重复返回 null） */
      function tIns(x, pr) {
        if (!st.root) { st.root = mkNode(x, st, { pr: pr }); return st.root; }
        var cur = st.root;
        while (true) {
          if (x < cur.v) { if (!cur.left) { cur.left = mkNode(x, st, { pr: pr }); return cur.left; } cur = cur.left; }
          else if (x > cur.v) { if (!cur.right) { cur.right = mkNode(x, st, { pr: pr }); return cur.right; } cur = cur.right; }
          else { return null; }
        }
      }
      /** 从 node 向上旋转直到堆性质满足 */
      function rebalanceUp(node) {
        var guard = 0;
        while (node !== st.root && guard++ < 20) {
          var par = findParent(st.root, node);
          if (!par || par.pr <= node.pr) { break; }
          var side = (par.left && par.left.id === node.id) ? 'left' : 'right';
          var gp = findParent(st.root, par);
          var parV = par.v;
          var up = rotate(st, par, gp, side);
          push(steps, [3, 4], '父结点 ' + parV + ' 的 pr=' + par.pr + ' 大于孩子 ' + up.v + ' 的 pr=' + up.pr + '（小根堆被破坏）→ 做' + rotName(side) + '，把 ' + up.v + ' 升到父位置。',
            snap(one(up.id, 'swap'), up.v + ' 向上' + rotName(side)));
          node = up;
        }
      }
      /** BST 定位路径提示 */
      function locate(x) {
        var path = [], cur = st.root;
        while (cur) {
          path.push(cur);
          if (x === cur.v) { break; }
          cur = x < cur.v ? cur.left : cur.right;
        }
        return { path: path, found: cur };
      }

      if (key === 'build') {
        var ks = DSV.nums(v.init, 10), ps = DSV.nums(v.prs, 10);
        if (!ks.length) {
          push(steps, [1], '键值序列为空，无法建树。', snap({}, '请填写键值序列'));
          return { steps: steps, state: st };
        }
        push(steps, [1], '开始按序列插入 ' + ks.join(' → ') + '，每个结点带优先级 pr' + (ps.length ? '：' + ps.join(', ') : '（未指定，自动随机生成）') + '。',
          snap({}, '初始化'));
        for (i = 0; i < ks.length; i++) {
          (function (x, p) {
            var loc = locate(x);
            if (st.root) {
              var h = {};
              loc.path.forEach(function (nd) { h[nd.id] = 'path'; });
              push(steps, [2], '插入 ' + x + '（pr=' + p + '）：按 BST 规则从根向下寻找空位置。',
                snap(h, 'BST 定位 ' + x));
            }
            var node = tIns(x, p);
            if (!node) {
              push(steps, [2], x + ' 已在树中，跳过。', snap(loc.found ? one(loc.found.id, 'compare') : {}, x + ' 已存在'));
              return;
            }
            push(steps, [2], x + '（pr=' + p + '）已作为叶子接入。',
              snap(one(node.id, 'active'), '新叶子 ' + x + '（pr=' + p + '）'));
            rebalanceUp(node);
          })(ks[i], ps.length ? ps[i] : DSV.ri(1, 99));
        }
        push(steps, [1], '建堆插入完成：这棵树既满足按键值的 BST，又满足按 pr 的小根堆。',
          snap({}, '建堆完成'));
        return { steps: steps, state: st };
      }

      if (key === 'insert') {
        var xv = parseInt(arg, 10);
        if (!isFinite(xv)) {
          push(steps, [2], '插入失败：请在「键值」框中填写一个整数。', snap({}, '输入非法'));
          return { steps: steps, state: st };
        }
        var loc2 = locate(xv);
        if (st.root) {
          var h2 = {};
          loc2.path.forEach(function (nd) { h2[nd.id] = 'path'; });
          push(steps, [2], '插入 ' + xv + '：按 BST 规则从根向下寻找空位置。', snap(h2, 'BST 定位 ' + xv));
        }
        var node2 = tIns(xv, DSV.ri(1, 99));
        if (!node2) {
          push(steps, [2], xv + ' 已在树中，跳过。', snap(loc2.found ? one(loc2.found.id, 'compare') : {}, xv + ' 已存在'));
        } else {
          push(steps, [2], xv + ' 已作为叶子接入，随后检查堆性质。', snap(one(node2.id, 'active'), '新叶子 ' + xv));
          rebalanceUp(node2);
        }
        return { steps: steps, state: st };
      }

      if (key === 'delete') {
        var dv = parseInt(arg, 10);
        if (!st.root) {
          push(steps, [6], '树为空，无法删除。', snap({}, '空树'));
          return { steps: steps, state: st };
        }
        var loc3 = locate(dv);
        if (!loc3.found) {
          push(steps, [6], '树中没有键值 ' + dv + '。', snap({}, '未找到 ' + dv));
          return { steps: steps, state: st };
        }
        var cur = loc3.found;
        push(steps, [6], '找到待删结点 ' + dv + '（pr=' + cur.pr + '）：不断把它孩子中 pr 较小者旋转上来，直到它变成叶子。',
          snap(one(cur.id, 'active'), '旋转成叶子'));
        var guard = 0;
        while ((cur.left || cur.right) && guard++ < 20) {
          var lpr = cur.left ? cur.left.pr : Infinity, rpr = cur.right ? cur.right.pr : Infinity;
          var side = lpr <= rpr ? 'left' : 'right';
          var gp = findParent(st.root, cur);
          var up = rotate(st, cur, gp, side);
          push(steps, [7], cur.v + ' 还有孩子：把 pr 较小的' + (side === 'left' ? '左' : '右') + '孩子旋转上来，' + cur.v + ' 又下沉一层。',
            snap(one(up.id, 'swap'), up.v + ' 旋上来，' + cur.v + ' 下沉'));
        }
        var par = findParent(st.root, cur);
        if (!par) { st.root = null; }
        else if (par.left && par.left.id === cur.id) { par.left = null; }
        else { par.right = null; }
        push(steps, [8], cur.v + ' 已是叶子，直接摘掉。Treap 删除完成。', snap({}, '已删除 ' + dv));
        return { steps: steps, state: st };
      }
      return { steps: steps, state: st };
    },
    render: function (kr, s) {
      if (!s || !s.root) {
        kr.html('__e', S.text(500, 280, 'Treap：输入键值（与可选优先级）后点击「建堆插入」。', 'vs'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 26, 'Treap 树堆（圆内=键值，下方小字=优先级 pr）', 'vt'));
      kr.html('__s', S.text(500, 50, s.msg || '', 'vs'));
      DSV.drawTree(kr, s.root, {
        top: 92, dy: 72,
        node: function (n) { return { inner: S.circle(0, 0, 24) + S.text(0, 0, n.v) + S.text(0, 36, 'pr=' + n.pr, 'tag'), cls: s.hl[n.id] || '' }; }
      });
      kr.end();
    }
  });

})();
