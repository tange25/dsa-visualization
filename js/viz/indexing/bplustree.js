/* ============================================================
   索引结构 · B+ 树（bplustree）
   自原 js/viz-indexing2.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.indexing;
  var push = H.push, toInt = H.toInt, firstNum = H.firstNum, msgSnap = H.msgSnap,
      msgStep = H.msgStep, hmap = H.hmap, hNode = H.hNode, hKey = H.hKey, M_LH = H.M_LH,
      M_TOP = H.M_TOP, M_GAP = H.M_GAP, M_PS = H.M_PS, M_NH = H.M_NH, M_CW = H.M_CW,
      nodeWidth = H.nodeWidth, measureTree = H.measureTree, childAnchorOff = H.childAnchorOff,
      placeTree = H.placeTree, treeDepth = H.treeDepth, makeTreeSnap = H.makeTreeSnap,
      nodeInner = H.nodeInner, edgeClsFor = H.edgeClsFor, renderMultiway = H.renderMultiway;

  DSV.register({
    id: 'bplustree',
    name: 'B+ 树',
    category: '索引结构',
    desc: 'B 树的变种，数据库索引的主力结构。与 B 树的关键区别：内部结点只存索引（导航用的关键字），所有真实数据都在叶子结点里；叶子之间用横向链表串起来，因此范围查询只要定位到起点叶子、沿链扫描即可，不必反复回到根。叶子分裂时把中间关键字「复制」一份上提到父结点（自己仍在叶子里），而内部结点分裂时则是把中间关键字「移动」上去。查找 O(log_m n)，范围查询 O(log_m n + k)。',
    viewBox: '0 0 1000 660',
    code: [
      '// 阶数 m：内部结点最多 m 个孩子 / m-1 个关键字，只做导航；数据全部在叶子',
      '// 叶子之间用单向链表相连，范围查询沿这条链扫描即可',
      'insert(T, x):',
      '  if root == null: root = 新建叶子 [x]; return',
      '  leaf = 从根按「x >= key 就往右」的规则一路走到的叶子',
      '  把 x 按有序位置插入 leaf',
      '  while 当前结点上溢（关键字数 > m-1）:',
      '    mid = floor(m / 2)；右半另建新叶子，把它的第一个关键字「复制」一份上提到父结点',
      '    新叶子插入叶子链表：leaf.next = 新叶子',
      '    if 没有父结点: 新建一个内部根结点',
      '    继续向上检查父结点（内部结点上溢时，中间关键字是「移动」上去的）',
      '',
      'find(T, x):',
      '  p = root',
      '  while p 不是叶子:',
      '    i = 第一个满足 keys[i] > x 的下标（没有就取最后一个孩子）',
      '    p = p.children[i]',
      '  if x 在 leaf 的关键字里: 命中（B+ 树的查找一定走到叶子）',
      '  else: return 未找到',
      '',
      'range(T, lo, hi):',
      '  用 find 走到 lo 应该落入的叶子',
      '  while 当前叶子存在:',
      '    收集该叶子中所有落在 [lo, hi] 内的关键字；遇到 > hi 就停止',
      '    沿 next 指针走到右兄弟叶子',
      '  return 结果',
      '',
      'delete(T, x):',
      '  按 find 的路线走到叶子，从叶子里删掉 x',
      '  while 叶子下溢（关键字数 < ceil(m/2)-1）:',
      '    若兄弟有富余: 借一个关键字，并更新父结点中的分界关键字',
      '    else: 与兄弟合并（丢弃父结点中对应的分界关键字）',
      '    继续检查父结点是否下溢',
      '  if 根是内部结点且没有关键字: root = 唯一的孩子'
    ],
    inputs: [
      { key: 'init', label: '初始序列', def: '1,2,3,4,5,6,7', hint: '逗号分隔的整数' },
      { key: 'm', label: '阶数 m', def: '4', hint: '3-6，每结点最多 m-1 个关键字' }
    ],
    samples: [
      { label: '示例：触发结点分裂（1..7，m=4，叶子分裂后 Colleges 上提）', values: { init: '1,2,3,4,5,6,7', m: '4' } },
      { label: '示例：分裂后再范围查询 4~9', values: { init: '1,2,3,4,5,6,7,8,9,10', m: '4' } },
      { label: '示例：乱序插入（内部结点也会分裂）', values: { init: '10,4,17,25,31,2,8,13,20', m: '3' } }
    ],
    random: function () {
      var m = DSV.ri(3, 5), n = DSV.ri(5, 8), o = [];
      for (var i = 0; i < n; i++) { o.push(DSV.ri(1, 99)); }
      return { init: o.join(','), m: String(m) };
    },
    actions: [
      { key: 'build', label: '按序列建树', primary: true },
      { key: 'insert', label: '插入', arg: { key: 'x', label: '关键字', def: '8' } },
      { key: 'find', label: '查找', arg: { key: 'x', label: '关键字', def: '5' } },
      { key: 'delete', label: '删除', arg: { key: 'x', label: '关键字', def: '4' } },
      { key: 'range', label: '范围查询', arg: { key: 'x', label: '区间 lo,hi', def: '4,9' } }
    ],
    run: function (v, a, state) {
      var m = toInt(v.m, 4, 3, 6);
      var tr = state;
      if (!tr || tr.__kind !== 'bplustree' || tr.m !== m) { tr = { __kind: 'bplustree', m: m, root: null, cnt: 1 }; }
      var maxK = m - 1, minK = Math.ceil(m / 2) - 1;
      var steps = [];

      function sn(h) {
        h = h || {};
        h.note = h.note || ('阶数 m = ' + m + '：每个结点最多 ' + maxK + ' 个关键字；内部结点只存索引，数据全在叶子，叶子用链表相连');
        return makeTreeSnap(tr.root, m, 'B+', h);
      }
      function mkNode(keys, children, leaf) {
        var n = { id: tr.cnt++, keys: keys, children: children || [], leaf: !!leaf, next: null };
        return n;
      }
      /** 收集所有叶子（从左到右） */
      function leafList() {
        var out = [];
        (function dfs(n) {
          if (!n) { return; }
          if (n.leaf) { out.push(n); return; }
          for (var i = 0; i < n.children.length; i++) { dfs(n.children[i]); }
        })(tr.root);
        return out;
      }
      /** 子树里的最小关键字（一直走到最左叶子） */
      function minKeyOf(n) {
        while (!n.leaf) { n = n.children[0]; }
        return n.keys[0];
      }
      /** 沿祖先链自底向上刷新失效的分界关键字（B+ 树索引是叶子的拷贝，min 变化必须同步） */
      function refreshSep(chain) {
        for (var i = chain.length - 2; i >= 0; i--) {
          var par = chain[i], kid = chain[i + 1];
          if (!par || !kid || !par.children || par.leaf) { continue; }
          var ci0 = par.children.indexOf(kid);
          if (ci0 > 0) { par.keys[ci0 - 1] = minKeyOf(kid); }
        }
      }

      /** 把 (upKey, rightNode) 插到父结点中 leftNode 之后 */
      function insertIntoParent(parent, left, upKey, right, T, pfx, isLeafSplit) {
        if (!parent) {
          tr.root = mkNode([upKey], [left, right], false);
          push(steps, [9], pfx + '没有父结点：新建一个内部根结点 #' + tr.root.id + '，把它上提的索引关键字 ' + upKey +
            ' 放进去，两个孩子分别是 #' + left.id + ' 与 #' + right.id + '，树高 +1',
            sn({ title: T, sub: '新建内部根 #' + tr.root.id, n: (function () { var g = hmap(); hNode(g, tr.root.id, 'swap'); hKey(g, tr.root.id, 0, 'swap'); return g; })() }));
          return;
        }
        var ci = parent.children.indexOf(left);
        if (ci < 0) { ci = parent.children.length - 1; }
        parent.keys.splice(ci, 0, upKey);
        parent.children.splice(ci + 1, 0, right);
        push(steps, [8], pfx + '把索引关键字 ' + upKey + ' 插入父结点 #' + parent.id + ' 的第 ' + (ci + 1) +
          ' 个位置，新结点 #' + right.id + ' 挂在它的右边' + (isLeafSplit ? '（注意 ' + upKey + ' 只是「复制」上来的，叶子里的 ' + upKey + ' 仍然保留）' : '（内部结点的关键字是被「移动」上去的）'),
          sn({
            title: T, sub: '上提到父结点 #' + parent.id,
            n: (function () { var g = hmap(); hNode(g, parent.id, 'compare'); hKey(g, parent.id, ci, 'swap'); return g; })()
          }));
      }

      /* ---------------- 插入 ---------------- */
      function ins(x, pfx) {
        pfx = pfx || '';
        var T = pfx + '插入 ' + x + '（m = ' + m + '）';
        if (!tr.root || !tr.root.keys.length) {
          tr.root = mkNode([x], [], true);
          push(steps, [3], pfx + '树为空：新建一个叶子根结点 #' + tr.root.id + '，把 ' + x + ' 放进去（B+ 树的数据永远只在叶子）',
            sn({ title: T, sub: '新建叶子根 #' + tr.root.id, n: (function () { var g = hmap(); hNode(g, tr.root.id, 'swap'); hKey(g, tr.root.id, 0, 'swap'); return g; })() }));
          return;
        }
        push(steps, [4], pfx + '从根开始向下选路（规则：x ≥ 索引关键字就往右走，一直走到叶子）',
          sn({ title: T, sub: '开始向下选路', n: (function () { var g = hmap(); hNode(g, tr.root.id, 'compare'); return g; })() }));
        var path = [];
        var p = tr.root;
        while (!p.leaf) {
          var i = 0;
          while (i < p.keys.length && x >= p.keys[i]) { i++; }
          push(steps, [4], '在内部结点 #' + p.id + ' 里比较：' + (i < p.keys.length ? x + ' < ' + p.keys[i] +
            '，走进第 ' + (i + 1) + ' 个孩子' : x + ' ≥ 所有索引关键字，走进最右边的孩子'),
            sn({ title: T, sub: '比较内部结点 #' + p.id, n: (function () { var g = hmap(); hNode(g, p.id, 'compare'); if (i < p.keys.length) { hKey(g, p.id, i, 'compare'); } return g; })() }));
          path.push(p);
          p = p.children[i];
        }
        if (p.keys.indexOf(x) >= 0) {
          push(steps, [4], pfx + '叶子 #' + p.id + ' 里已经有 ' + x + '，B+ 树不允许重复关键字，插入结束',
            sn({ title: T, sub: '重复关键字', n: (function () { var g = hmap(); hNode(g, p.id, 'compare'); hKey(g, p.id, p.keys.indexOf(x), 'active'); return g; })() }));
          return;
        }
        var pos = 0;
        while (pos < p.keys.length && p.keys[pos] < x) { pos++; }
        p.keys.splice(pos, 0, x);
        push(steps, [5], pfx + '到达叶子 #' + p.id + '，把 ' + x + ' 按序插到第 ' + (pos + 1) + ' 个位置 → [' + p.keys.join(' | ') + ']',
          sn({ title: T, sub: '写入叶子 #' + p.id, n: (function () { var g = hmap(); hNode(g, p.id, 'swap'); hKey(g, p.id, pos, 'swap'); return g; })() }));

        var cur = p, splitOnce = false;
        while (cur.keys.length > maxK) {
          var parent = path.length ? path.pop() : null;
          var hOv = hmap();
          hNode(hOv, cur.id, 'swap');
          for (var q = 0; q < cur.keys.length; q++) { hKey(hOv, cur.id, q, 'swap'); }
          if (cur.leaf) {
            push(steps, [7], pfx + '叶子 #' + cur.id + ' 有 ' + cur.keys.length + ' 个关键字，超过上限 m-1 = ' + maxK +
              '，发生上溢：叶子必须分裂（而且要维护叶子链表）',
              sn({ title: T, sub: '叶子 #' + cur.id + ' 上溢', n: hOv }));
          } else {
            push(steps, [7], pfx + '内部结点 #' + cur.id + ' 也有 ' + cur.keys.length + ' 个关键字，超过了上限 m-1 = ' + maxK +
              '：内部结点同样要分裂',
              sn({ title: T, sub: '内部结点 #' + cur.id + ' 上溢', n: hOv }));
          }
          var mid = Math.floor(m / 2);
          if (cur.leaf) {
            var lk = cur.keys.slice(0, mid);
            var rk = cur.keys.slice(mid);
            var upKey = rk[0];
            var right = mkNode(rk, [], true);
            var oldNext = cur.next;
            cur.keys = lk;
            cur.next = right.id;
            right.next = oldNext;
            push(steps, [7, 8], '取 mid = ' + mid + '：左半 [' + lk.join(', ') + '] 留在 #' + cur.id + '，右半 [' + rk.join(', ') +
              '] 放进新建的叶子 #' + right.id + '，并把叶子链表接好（#' + cur.id + '.next = #' + right.id +
              (oldNext ? '，#' + right.id + '.next = #' + oldNext : '，' + right.id + ' 成为链尾') + '）',
              sn({ title: T, sub: '叶子分裂完成', n: (function () { var g = hmap(); hNode(g, cur.id, 'done'); hNode(g, right.id, 'done'); return g; })() }));
            push(steps, [7, 8], '把新叶子的第一个关键字 ' + upKey + ' 「复制」一份上提到父结点作为索引——' +
              '注意它与 B 树不同：' + upKey + ' 并不会从叶子里消失，叶子仍然完整地保存着所有数据',
              sn({ title: T, sub: '复制 ' + upKey + ' 上提', n: (function () { var g = hmap(); hNode(g, right.id, 'path'); hKey(g, right.id, 0, 'swap'); return g; })() }));
            insertIntoParent(parent, cur, upKey, right, T, pfx, true);
            cur = parent;
            splitOnce = true;
            if (!parent) { break; }
          } else {
            var upKey2 = cur.keys[mid];
            var lk2 = cur.keys.slice(0, mid);
            var rk2 = cur.keys.slice(mid + 1);
            var lch = cur.children.slice(0, mid + 1);
            var rch = cur.children.slice(mid + 1);
            var right2 = mkNode(rk2, rch, false);
            cur.keys = lk2; cur.children = lch;
            push(steps, [7], '取 mid = ' + mid + '：把下标 ' + mid + ' 的索引关键字 ' + upKey2 + ' 「移动」到父结点（自己不再保留），' +
              '左半 [' + lk2.join(', ') + '] 留在 #' + cur.id + '，右半 [' + rk2.join(', ') + '] 连同后一半孩子放进新结点 #' + right2.id,
              sn({ title: T, sub: '内部结点分裂', n: (function () { var g = hmap(); hNode(g, cur.id, 'done'); hNode(g, right2.id, 'done'); return g; })() }));
            insertIntoParent(parent, cur, upKey2, right2, T, pfx, false);
            cur = parent;
            splitOnce = true;
            if (!parent) { break; }
          }
        }
        push(steps, [10], pfx + '插入 ' + x + ' 完成' + (splitOnce ? '（过程中发生了分裂，注意它总是自底向上、逐层把索引上提）' : '（没有结点上溢）'),
          sn({ title: T, sub: '插入完成' }));
      }

      /* ---------------- 查找 ---------------- */
      function fnd(x) {
        var T = '查找 ' + x + '（m = ' + m + '）';
        if (!tr.root || !tr.root.keys.length) {
          push(steps, [12], '树为空，查找失败', sn({ title: T, sub: '空树' }));
          return;
        }
        push(steps, [12, 13, 14], '开始查找 ' + x + '：B+ 树的内部结点只是路标，真正的判断一定发生在叶子层，' +
          '所以查找必须先沿索引一路下降到某个叶子，再到叶子里比较（这一点与 B 树不同）',
          sn({ title: T, sub: '从根开始导航到叶子', n: (function () { var g = hmap(); hNode(g, tr.root.id, 'compare'); return g; })() }));
        var p = tr.root, lv = 0;
        while (!p.leaf) {
          var i = 0;
          while (i < p.keys.length && x >= p.keys[i]) { i++; }
          push(steps, [13, 14], '在内部结点 #' + p.id + '（第 ' + (lv + 1) + ' 层）里导航：索引关键字 [' + p.keys.join(' | ') +
            ']，' + (i < p.keys.length ? x + ' < ' + p.keys[i] + '，走第 ' + (i + 1) + ' 个孩子' : x + ' ≥ 全部索引，走最右孩子'),
            sn({ title: T, sub: '内部结点 #' + p.id, n: (function () { var g = hmap(); hNode(g, p.id, 'compare'); return g; })() }));
          p = p.children[i];
          lv++;
        }
        var idx = p.keys.indexOf(x);
        if (idx >= 0) {
          push(steps, [17], '走到叶子 #' + p.id + '：B+ 树的查找一定要到达叶子层。叶子里有 ' + x +
            '（第 ' + (idx + 1) + ' 个位置），查找成功（共经过 ' + (lv + 1) + ' 层）',
            sn({ title: T, sub: '查找成功（在叶子 #' + p.id + '）', n: (function () { var g = hmap(); hNode(g, p.id, 'active'); hKey(g, p.id, idx, 'active'); return g; })() }));
        } else {
          push(steps, [18], '走到叶子 #' + p.id + '：叶子里的关键字 [' + p.keys.join(' | ') + '] 中没有 ' + x + '，查找失败',
            sn({ title: T, sub: '查找失败', n: (function () { var g = hmap(); hNode(g, p.id, 'dead'); return g; })() }));
        }
      }

      /* ---------------- 范围查询 ---------------- */
      function range(lo, hi) {
        var T = '范围查询 [' + lo + ', ' + hi + ']（m = ' + m + '）';
        if (!tr.root || !tr.root.keys.length) {
          push(steps, [20], '树为空，范围查询没有结果', sn({ title: T, sub: '空树' }));
          return;
        }
        if (lo > hi) { var tmp = lo; lo = hi; hi = tmp; }
        push(steps, [20], 'B+ 树做范围查询非常有优势：先用普通查找走到 lo = ' + lo +
          ' 应该落入的叶子，之后就不需要再回根，沿叶子链表一路向右扫到超过 hi = ' + hi + ' 为止',
          sn({ title: T, sub: '定位起点叶子', n: (function () { var g = hmap(); hNode(g, tr.root.id, 'compare'); return g; })() }));
        var path = [];
        var p = tr.root;
        while (!p.leaf) {
          var i = 0;
          while (i < p.keys.length && lo >= p.keys[i]) { i++; }
          push(steps, [21], '在内部结点 #' + p.id + ' 里导航：' + (i < p.keys.length ? lo + ' < ' + p.keys[i] + '，走第 ' + (i + 1) + ' 个孩子' : lo + ' ≥ 全部索引，走最右孩子'),
            sn({ title: T, sub: '导航 #' + p.id, n: (function () { var g = hmap(); hNode(g, p.id, 'compare'); return g; })() }));
          path.push(p);
          p = p.children[i];
        }
        var byId = {}, leaves = leafList();
        for (var z = 0; z < leaves.length; z++) { byId[leaves[z].id] = leaves[z]; }
        var res = [], cur = p, guard = 0;
        while (cur && guard < 40) {
          guard++;
          var hl = hmap(), any = false, stop = false, rk = [];
          for (var j = 0; j < cur.keys.length; j++) {
            var v = cur.keys[j];
            if (v >= lo && v <= hi) { hKey(hl, cur.id, j, 'active'); res.push(v); rk.push(v); any = true; }
            else if (v > hi) { stop = true; }
            else { hKey(hl, cur.id, j, 'compare'); }
          }
          hNode(hl, cur.id, any ? 'path' : 'compare');
          var nextNode = cur.next ? byId[cur.next] : null;
          push(steps, [23], '扫描叶子 #' + cur.id + '：关键字 [' + cur.keys.join(' | ') + ']' +
            (rk.length ? ' → 命中 ' + rk.join(', ') : ' → 本次没有命中的关键字') +
            (stop ? '，其中已有关键字 > ' + hi + '，扫描可以在这里结束' : (nextNode ? '，继续沿 next 指针走到右兄弟 #' + nextNode.id : '，已经是链尾')),
            sn({ title: T, sub: '已收集 ' + res.length + ' 个：' + (res.join(', ') || '（空）'), n: hl }));
          if (stop || !nextNode) { break; }
          cur = nextNode;
        }
        push(steps, [25], '范围查询完成：[' + lo + ', ' + hi + '] 内的关键字共 ' + res.length + ' 个 → ' + (res.join(', ') || '（无）'),
          sn({ title: T, sub: '查询完成：' + (res.join(', ') || '（无）'), n: (function () { var g = hmap(); return g; })() }));
      }

      /* ---------------- 删除 ---------------- */
      function del(x) {
        var T = '删除 ' + x + '（m = ' + m + '，叶子至少 ' + minK + ' 个关键字）';
        if (!tr.root || !tr.root.keys.length) {
          push(steps, [27], '树为空，无法删除', sn({ title: T, sub: '空树' }));
          return;
        }
        push(steps, [27, 28], '开始删除 ' + x + '：B+ 树的数据只存在叶子里，所以一定要先走到叶子再删；' +
          '删完若叶子太「空」（下溢）就向兄弟借，借不到就合并，并同步刷新父结点里那份「拷贝索引」',
          sn({ title: T, sub: '沿索引下降到叶子', n: (function () { var g = hmap(); hNode(g, tr.root.id, 'compare'); return g; })() }));
        var anc = [];   // 祖先内部结点栈
        var p = tr.root;
        while (!p.leaf) {
          var i = 0;
          while (i < p.keys.length && x >= p.keys[i]) { i++; }
          push(steps, [28], '沿索引导航：在内部结点 #' + p.id + ' 里，' + (i < p.keys.length ? x + ' < ' + p.keys[i] + '，走第 ' + (i + 1) + ' 个孩子' : '走最右孩子'),
            sn({ title: T, sub: '导航 #' + p.id, n: (function () { var g = hmap(); hNode(g, p.id, 'compare'); return g; })() }));
          anc.push(p);
          p = p.children[i];
        }
        var idx = p.keys.indexOf(x);
        if (idx < 0) {
          push(steps, [28], '走到叶子 #' + p.id + '，其中没有 ' + x + '，删除失败',
            sn({ title: T, sub: '未找到，删除失败', n: (function () { var g = hmap(); hNode(g, p.id, 'dead'); return g; })() }));
          return;
        }
        p.keys.splice(idx, 1);
        anc.push(p);
        var chain = anc.slice();
        push(steps, [28], '在叶子 #' + p.id + ' 里找到 ' + x + '，把它删掉 → [' + p.keys.join(' | ') + ']',
          sn({ title: T, sub: '删除叶子中的 ' + x, n: (function () { var g = hmap(); hNode(g, p.id, 'swap'); return g; })() }));
        if (p.keys.length) {
          // 若删掉的是叶子的最小关键字，父结点里那个「复印件」索引必须同步更新（B+ 树的索引是叶子的拷贝）
          if (anc.length > 1) {
            refreshSep(chain);
            var pFix = anc[anc.length - 2];
            push(steps, [28], '同步父结点的索引关键字：父亲里的分界关键字只是叶子最小值的拷贝，删除后要保持它们一致',
              sn({ title: T, sub: '更新索引', n: (function () { var g = hmap(); hNode(g, p.id, 'compare'); hNode(g, pFix.id, 'swap'); hKey(g, pFix.id, Math.max(0, pFix.children.indexOf(p) - 1), 'swap'); return g; })() }));
          }
        }

        var merged = false;
        while (anc.length > 1) {
          var cur = anc[anc.length - 1];
          anc.pop();
          var parent = anc[anc.length - 1];
          if (cur.keys.length >= minK) { break; }
          var ci = parent.children.indexOf(cur);
          if (ci < 0) { break; }
          push(steps, [29], '结点 #' + cur.id + ' 只剩 ' + cur.keys.length + ' 个关键字，低于下限 ' + minK +
            '：先向兄弟借，借不到就与兄弟合并（并删掉父结点里对应的那个索引关键字）',
            sn({ title: T, sub: '#' + cur.id + ' 下溢', n: (function () { var g = hmap(); hNode(g, cur.id, 'swap'); hNode(g, parent.id, 'compare'); return g; })() }));
          var ls = ci > 0 ? parent.children[ci - 1] : null;
          var rs = ci + 1 < parent.children.length ? parent.children[ci + 1] : null;
          var borrowed = false;
          if (cur.leaf) {
            if (ls && ls.keys.length > minK) {
              var mvL = ls.keys.pop();
              cur.keys.unshift(mvL);
              parent.keys[ci - 1] = cur.keys[0];
              push(steps, [30], '左兄弟 #' + ls.id + ' 有富余：把它的最大关键字 ' + mvL + ' 借过来放到 #' + cur.id +
                ' 的开头，并把父结点里的分界索引改成新的最小值 ' + cur.keys[0] + '（父索引只是叶子的「复印件」，必须同步）',
                sn({ title: T, sub: '向左兄弟借 ' + mvL, n: (function () { var g = hmap(); hNode(g, cur.id, 'active'); hKey(g, cur.id, 0, 'swap'); return g; })() }));
              borrowed = true;
            } else if (rs && rs.keys.length > minK) {
              var mvR = rs.keys.shift();
              cur.keys.push(mvR);
              parent.keys[ci] = rs.keys[0];
              push(steps, [30], '右兄弟 #' + rs.id + ' 有富余：把它的最小关键字 ' + mvR + ' 借过来追加到 #' + cur.id +
                ' 末尾，并把父结点里的分界索引改成右兄弟新的最小值 ' + rs.keys[0],
                sn({ title: T, sub: '向右兄弟借 ' + mvR, n: (function () { var g = hmap(); hNode(g, cur.id, 'active'); hKey(g, cur.id, cur.keys.length - 1, 'swap'); return g; })() }));
              borrowed = true;
            } else if (ls) {
              ls.keys = ls.keys.concat(cur.keys);
              ls.next = cur.next;
              parent.keys.splice(ci - 1, 1);
              parent.children.splice(ci, 1);
              push(steps, [31], '两个兄弟都没有富余：把 #' + cur.id + ' 合并进左兄弟 #' + ls.id + ' → [' + ls.keys.join(' | ') +
                ']，同时删掉父结点中夹在中间的那个索引关键字（它是拷贝，不需要下移到叶子）',
                sn({ title: T, sub: '与左兄弟合并', n: (function () { var g = hmap(); hNode(g, ls.id, 'swap'); hNode(g, parent.id, 'compare'); return g; })() }));
              merged = true;
            } else if (rs) {
              cur.keys = cur.keys.concat(rs.keys);
              cur.next = rs.next;
              parent.keys.splice(ci, 1);
              parent.children.splice(ci + 1, 1);
              push(steps, [31], '没有左兄弟，右兄弟也没有富余：把右兄弟 #' + rs.id + ' 并进 #' + cur.id + ' → [' + cur.keys.join(' | ') +
                ']，并删掉父结点里对应的索引关键字',
                sn({ title: T, sub: '与右兄弟合并', n: (function () { var g = hmap(); hNode(g, cur.id, 'swap'); hNode(g, parent.id, 'compare'); return g; })() }));
              merged = true;
            } else { break; }
          } else {
            // 内部结点：借位 / 合并的规则与普通 B 树相同（关键字经父结点旋转）
            if (ls && ls.keys.length > minK) {
              // 经父结点旋转：把左兄弟的最后一个孩子搬给 cur，分界关键字同步刷新
              var oldFront = minKeyOf(cur.children[0]);
              var movedL = ls.children.pop();
              var mvIL = ls.keys.pop();
              var sepL = parent.keys[ci - 1];
              cur.keys.unshift(oldFront);
              cur.children.unshift(movedL);
              parent.keys[ci - 1] = minKeyOf(movedL);
              push(steps, [30], '左兄弟 #' + ls.id + ' 有富余：经父结点旋转——分界关键字 ' + sepL +
                ' 旋下来插到 #' + cur.id + ' 的开头，左兄弟的最大关键字 ' + mvIL +
                ' 旋上去补位（分界关键字始终取孩子子树里真实的最小值），并把对应的孩子指针一起搬过来',
                sn({
                  title: T, sub: '向左兄弟借 ' + mvIL,
                  n: (function () { var g = hmap(); hNode(g, cur.id, 'active'); hNode(g, parent.id, 'compare'); return g; })()
                }));
              borrowed = true;
            } else if (rs && rs.keys.length > minK) {
              // 把右兄弟的第一个孩子搬给 cur，两个分界关键字都要按真实最小值刷新
              var movedR = rs.children.shift();
              var sepR = parent.keys[ci];
              var mvIR = rs.keys.shift();
              cur.keys.push(minKeyOf(movedR));
              parent.keys[ci] = minKeyOf(rs);
              cur.children.push(movedR);
              push(steps, [30], '右兄弟 #' + rs.id + ' 有富余：它的第一个孩子连同分界关键字 ' + sepR +
                ' 一起旋转过来（' + mvIR + ' 旋上去接替分界关键字），并让分界关键字保持为子树的最小值',
                sn({
                  title: T, sub: '向右兄弟借 ' + mvIR,
                  n: (function () { var g = hmap(); hNode(g, cur.id, 'active'); hNode(g, parent.id, 'compare'); return g; })()
                }));
              borrowed = true;
            } else if (ls) {
              // B+ 树内部结点合并：中间的「分界关键字」取右半子树里真实的最小值（父结点里的那份可能已失效）
              var pkL = minKeyOf(cur.children[0]);
              ls.keys = ls.keys.concat([pkL], cur.keys);
              ls.children = ls.children.concat(cur.children);
              parent.keys.splice(ci - 1, 1);
              parent.children.splice(ci, 1);
              push(steps, [31], '兄弟都借不出来：内部结点 #' + cur.id + ' 与左兄弟 #' + ls.id +
                ' 合并，把两个结点夹在中间的索引关键字 ' + pkL + ' 一起合进来 → [' + ls.keys.join(' | ') + ']',
                sn({
                  title: T, sub: '与左兄弟合并',
                  n: (function () { var g = hmap(); hNode(g, ls.id, 'swap'); hNode(g, parent.id, 'compare'); return g; })()
                }));
              merged = true;
            } else if (rs) {
              var pkR = minKeyOf(rs.children[0]);
              cur.keys = cur.keys.concat([pkR], rs.keys);
              cur.children = cur.children.concat(rs.children);
              parent.keys.splice(ci, 1);
              parent.children.splice(ci + 1, 1);
              push(steps, [31], '没有左兄弟，右兄弟也没有富余：内部结点 #' + cur.id + ' 与右兄弟 #' + rs.id +
                ' 合并，夹在中间的索引关键字 ' + pkR + ' 一起合进来 → [' + cur.keys.join(' | ') + ']',
                sn({
                  title: T, sub: '与右兄弟合并',
                  n: (function () { var g = hmap(); hNode(g, cur.id, 'swap'); hNode(g, parent.id, 'compare'); return g; })()
                }));
              merged = true;
            } else { break; }
          }
          if (borrowed) { break; }
        }
        if (tr.root && !tr.root.leaf && tr.root.keys.length === 0) {
          tr.root = tr.root.children[0];
          push(steps, [33], '根结点被耗尽：把唯一的孩子 #' + tr.root.id + ' 提升为新根，树高 -1',
            sn({ title: T, sub: '降低树高', n: (function () { var g = hmap(); hNode(g, tr.root.id, 'active'); return g; })() }));
        }
        refreshSep(chain);
        push(steps, [33], '删除 ' + x + ' 完成' + (merged ? '（过程中合并了结点）' : ''),
          sn({ title: T, sub: '删除完成' }));
      }

      var act = (a && a.key) || 'build';
      if (act === 'build') {
        var ks = DSV.nums(v.init, 10);
        if (!ks.length) {
          return { steps: [msgStep('初始序列为空，请输入逗号分隔的整数序列（例如 1,2,3,4,5,6,7）来建树。')], state: tr };
        }
        tr = { __kind: 'bplustree', m: m, root: null, cnt: 1 };
        push(steps, [0, 1], '开始按序列 [' + ks.join(', ') + '] 逐个插入建 B+ 树：阶数 m = ' + m +
          '（叶子最多 ' + maxK + ' 个关键字；叶子分裂时把中间关键字「复制」上提到父结点做索引）',
          sn({ title: '建树：m = ' + m + '，序列 ' + ks.join(', '), sub: '准备插入第 1 个关键字', root: null }));
        for (var t = 0; t < ks.length; t++) { ins(ks[t], '建树第 ' + (t + 1) + '/' + ks.length + ' 步 · '); }
        push(steps, [0], '建树完成！数据全部落在同一层的叶子上，叶子之间有链表相连，可以直接做范围查询',
          sn({ title: '建树完成（m = ' + m + '）', sub: '可以继续插入 / 查找 / 删除 / 范围查询' }));
      } else {
        var x0 = null, y0 = null;
        if (act === 'range') {
          var rg = DSV.nums(a && a.arg, 2);
          if (!rg.length) {
            return { steps: [msgStep('范围查询请填写「起始,结束」两个整数，例如 4,9。')], state: tr };
          }
          x0 = rg[0]; y0 = rg.length > 1 ? rg[1] : rg[0];
          range(x0, y0);
        } else {
          x0 = firstNum(a && a.arg);
          if (x0 === null) {
            return { steps: [msgStep('请在操作按钮右侧的输入框里填写一个整数关键字。')], state: tr };
          }
          if (act === 'insert') { ins(x0, ''); }
          else if (act === 'find') { fnd(x0); }
          else { del(x0); }
        }
      }
      return { steps: steps, state: tr };
    },
    render: function (kr, s) { renderMultiway(kr, s); }
  });

})();
