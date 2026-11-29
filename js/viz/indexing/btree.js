/* ============================================================
   索引结构 · B 树（btree）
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
    id: 'btree',
    name: 'B 树',
    category: '索引结构',
    desc: '多路平衡查找树，适合磁盘等外存索引。阶数 m 表示每个结点最多 m 个孩子、最多 m-1 个关键字；除根外每个结点至少 ceil(m/2)-1 个关键字；所有叶子在同一层。关键字直接存在每个结点里（内部结点也存数据），插入时自底向上分裂上溢结点（中间关键字上提），删除时对下溢结点做借位或合并。查找/插入/删除均为 O(log_m n)，树高始终平衡。',
    viewBox: '0 0 1000 660',
    code: [
      '// 阶数 m：每个结点最多 m-1 个关键字、最多 m 个孩子；除根外至少 ceil(m/2)-1 个关键字',
      'insert(T, x):',
      '  if root == null: root = 新建叶子 [x]; return',
      '  leaf = 从根开始，按关键字比较一路向下走到的叶子',
      '  把 x 按有序位置插入 leaf',
      '  while 某个结点发生上溢（关键字数 > m-1）:',
      '    mid = floor(m / 2)',
      '    把 keys[mid] 上提：左半留在原结点，右半另建一个结点',
      '    上提的关键字连同新结点插到父结点的对应位置',
      '    if 没有父结点: 新建根结点（只放这一个关键字），树高 + 1',
      '    继续检查父结点是否也上溢',
      '',
      'find(T, x):',
      '  p = root',
      '  while p != null:',
      '    i = 第一个满足 p.keys[i] >= x 的下标（没有则为 |keys|）',
      '    if i < |keys| and p.keys[i] == x: 命中，返回 p',
      '    if p 是叶子: return 未找到',
      '    p = p.children[i]',
      '',
      'delete(T, x):',
      '  按 find 的路线定位 x 所在的结点 node 与下标 i',
      '  if node 是内部结点: 用左子树的最大关键字（前驱）顶替 x，再转去叶子删除前驱',
      '  从叶子里删掉这个关键字',
      '  while node 发生下溢（关键字数 < ceil(m/2)-1 且不是根）:',
      '    若某个兄弟有多余关键字: 借一个（经父结点旋转，内部结点还要搬一个孩子）',
      '    else: 与兄弟合并，并把父结点中的分隔关键字下移',
      '    node = 父结点（父结点少了一个关键字，可能继续下溢）',
      '  if root 没有关键字且有孩子: root = 唯一的孩子，树高 - 1'
    ],
    inputs: [
      { key: 'init', label: '初始序列', def: '1,2,3,4,5,6,7', hint: '逗号分隔的整数' },
      { key: 'm', label: '阶数 m', def: '4', hint: '3-6，每结点最多 m-1 个关键字' }
    ],
    samples: [
      { label: '示例：触发结点分裂（1..7，m=4，最多 3 个关键字）', values: { init: '1,2,3,4,5,6,7', m: '4' } },
      { label: '示例：只分裂一次（连根，结点高度变化）', values: { init: '10,20,30,40', m: '3' } },
      { label: '示例：乱序插入并多次分裂', values: { init: '50,20,80,10,30,60,90,40,70', m: '4' } }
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
      { key: 'delete', label: '删除', arg: { key: 'x', label: '关键字', def: '4' } }
    ],
    run: function (v, a, state) {
      var m = toInt(v.m, 4, 3, 6);
      var tr = state;
      if (!tr || tr.__kind !== 'btree' || tr.m !== m) { tr = { __kind: 'btree', m: m, root: null, cnt: 1 }; }
      var maxK = m - 1, minK = Math.ceil(m / 2) - 1;
      var steps = [];

      function sn(h) {
        h = h || {};
        h.note = h.note || ('阶数 m = ' + m + '：每个结点最多 ' + maxK + ' 个关键字 / ' + m +
          ' 个孩子；除根外至少 ' + minK + ' 个关键字');
        return makeTreeSnap(tr.root, m, 'B', h);
      }
      function newNode(keys, children, leaf) {
        return { id: tr.cnt++, keys: keys, children: children || [], leaf: !!leaf };
      }

      /* ---------------- 分裂一个上溢结点 ---------------- */
      function doSplit(nd, parent, T, pfx) {
        var h0 = hmap();
        hNode(h0, nd.id, 'swap');
        for (var q = 0; q < nd.keys.length; q++) { hKey(h0, nd.id, q, 'swap'); }
        push(steps, [5, 6], pfx + '结点 #' + nd.id + ' 现在有 ' + nd.keys.length + ' 个关键字 [' + nd.keys.join(' | ') +
          ']，超过了上限 m-1 = ' + maxK + '，发生上溢：必须分裂。取中间下标 mid = floor(m/2) = ' + Math.floor(m / 2),
          sn({ title: T, sub: '结点 #' + nd.id + ' 上溢', n: h0 }));

        var mid = Math.floor(m / 2);
        var upKey = nd.keys[mid];
        var lkeys = nd.keys.slice(0, mid);
        var rkeys = nd.keys.slice(mid + 1);
        var lch = nd.children, rch = [];
        if (!nd.leaf) { rch = nd.children.slice(mid + 1); lch = nd.children.slice(0, mid + 1); }
        var right = newNode(rkeys, rch, nd.leaf);
        nd.keys = lkeys;
        nd.children = nd.leaf ? [] : lch;

        var h1 = hmap();
        hNode(h1, nd.id, 'done'); hNode(h1, right.id, 'done');
        push(steps, [7], pfx + '把中间关键字 ' + upKey + ' 提出来：左半 [' + lkeys.join(', ') + '] 留在原结点 #' + nd.id +
          '，右半 [' + rkeys.join(', ') + '] 放进新结点 #' + right.id +
          (nd.leaf ? '' : '，对应的孩子指针也被切成两段'),
          sn({ title: T, sub: '分裂：左 #' + nd.id + ' ← ' + upKey + ' ↑ → 右 #' + right.id, n: h1 }));

        if (!parent) {
          tr.root = newNode([upKey], [nd, right], false);
          push(steps, [9], pfx + '原结点就是根：新建一个根结点 #' + tr.root.id + '，只放被上提的 ' + upKey +
            '，两个孩子分别是 #' + nd.id + ' 与 #' + right.id + '，于是树高增加 1',
            sn({ title: T, sub: '新建根结点 #' + tr.root.id + '，树高 +1', n: (function () { var g = hmap(); hKey(g, tr.root.id, 0, 'swap'); return g; })() }));
        } else {
          var pi2 = parent.children.indexOf(nd);
          if (pi2 < 0) { pi2 = 0; }
          parent.keys.splice(pi2, 0, upKey);
          parent.children.splice(pi2 + 1, 0, right);
          push(steps, [8], pfx + '把 ' + upKey + ' 插到父结点 #' + parent.id + ' 的第 ' + (pi2 + 1) +
            ' 个关键字位置，新结点 #' + right.id + ' 挂在它右边成为第 ' + (pi2 + 2) + ' 个孩子',
            sn({
              title: T, sub: '上提到父结点 #' + parent.id,
              n: (function () { var g = hmap(); hNode(g, parent.id, 'compare'); hKey(g, parent.id, pi2, 'swap'); return g; })()
            }));
        }
      }

      /* ---------------- 插入 ---------------- */
      function ins(x, pfx) {
        pfx = pfx || '';
        var T = pfx + '插入 ' + x + '（m = ' + m + '）';
        if (!tr.root || !tr.root.keys.length) {
          tr.root = newNode([x], [], true);
          push(steps, [2], pfx + '树为空：新建一个根结点 #' + tr.root.id + '（它同时也是叶子），把 ' + x + ' 放进去',
            sn({ title: T, sub: '新建根结点 #' + tr.root.id, n: (function () { var g = hmap(); hNode(g, tr.root.id, 'swap'); hKey(g, tr.root.id, 0, 'swap'); return g; })() }));
          return;
        }
        push(steps, [3], pfx + '从根结点 #' + tr.root.id + ' 出发，按比较结果一路向下走到应该落的叶子',
          sn({ title: T, sub: '开始向下选路', n: (function () { var g = hmap(); hNode(g, tr.root.id, 'compare'); return g; })() }));
        var path = [];
        var node = tr.root;
        while (!node.leaf) {
          var i = 0;
          while (i < node.keys.length && x > node.keys[i]) { i++; }
          if (i < node.keys.length) {
            if (node.keys[i] === x) {
              push(steps, [3], pfx + '在结点 #' + node.id + ' 里遇到了相等的关键字 ' + x + '：B 树不允许重复关键字，插入结束',
                sn({ title: T, sub: '重复关键字', n: (function () { var g = hmap(); hNode(g, node.id, 'compare'); hKey(g, node.id, i, 'active'); return g; })() }));
              return;
            }
            push(steps, [3], '在结点 #' + node.id + ' 中比较：' + x + (x < node.keys[i] ? ' < ' : ' > ') + node.keys[i] +
              '，走它' + (x < node.keys[i] ? '左边' : '右边') + '的第 ' + (i + 1) + ' 个孩子',
              sn({ title: T, sub: '比较结点 #' + node.id, n: (function () { var g = hmap(); hNode(g, node.id, 'compare'); hKey(g, node.id, i, 'compare'); return g; })() }));
          } else {
            push(steps, [3], '在结点 #' + node.id + ' 中 ' + x + ' 比全部关键字都大，走向最右边的第 ' + (i + 1) + ' 个孩子',
              sn({ title: T, sub: '定位到最后一个孩子', n: (function () { var g = hmap(); hNode(g, node.id, 'compare'); return g; })() }));
          }
          path.push(node);
          node = node.children[i];
        }
        var pos = 0;
        while (pos < node.keys.length && node.keys[pos] < x) { pos++; }
        if (pos < node.keys.length && node.keys[pos] === x) {
          push(steps, [3], pfx + '叶子 #' + node.id + ' 里已经有 ' + x + '，不重复插入',
            sn({ title: T, sub: '重复关键字', n: (function () { var g = hmap(); hNode(g, node.id, 'compare'); hKey(g, node.id, pos, 'active'); return g; })() }));
          return;
        }
        node.keys.splice(pos, 0, x);
        push(steps, [4], pfx + '下降到叶子结点 #' + node.id + '，按大小顺序把 ' + x + ' 插入到第 ' + (pos + 1) +
          ' 个位置 → [' + node.keys.join(' | ') + ']',
          sn({ title: T, sub: '写入叶子 #' + node.id, n: (function () { var g = hmap(); hNode(g, node.id, 'swap'); hKey(g, node.id, pos, 'swap'); return g; })() }));
        path.push(node);
        var split = false;
        while (path.length) {
          var cur = path[path.length - 1];
          if (cur.keys.length <= maxK) { break; }
          path.pop();
          doSplit(cur, path.length ? path[path.length - 1] : null, T, pfx);
          split = true;
        }
        push(steps, [10], pfx + '插入 ' + x + ' 完成' + (split ? '（过程中发生了结点分裂，注意树始终保持平衡）' : '（没有结点上溢，无需分裂）'),
          sn({ title: T, sub: '插入完成' }));
      }

      /* ---------------- 查找 ---------------- */
      function fnd(x) {
        var T = '查找 ' + x + '（m = ' + m + '）';
        if (!tr.root || !tr.root.keys.length) {
          push(steps, [12], '树为空，查找失败', sn({ title: T, sub: '空树' }));
          return;
        }
        push(steps, [12, 13], '开始查找 ' + x + '：B 树的多路查找就是「在结点里找到第一个 ≥ x 的关键字，再顺对应的孩子指针下降」，' +
          '一路走到叶子为止（每下降一层只读一个结点，这正是它适合外存的原因）',
          sn({ title: T, sub: '从根开始查找', n: (function () { var g = hmap(); hNode(g, tr.root.id, 'compare'); return g; })() }));
        var node = tr.root, lv = 0;
        while (node) {
          var i = 0;
          while (i < node.keys.length && x > node.keys[i]) { i++; }
          push(steps, [14, 15], '在第 ' + (lv + 1) + ' 层的结点 #' + node.id + ' 里查找：关键字为 [' + node.keys.join(' | ') + ']，' +
            (i < node.keys.length ? '第一个 ≥ ' + x + ' 的关键字是第 ' + (i + 1) + ' 个 ' + node.keys[i] : x + ' 比所有关键字都大，落到最后'),
            sn({
              title: T, sub: '当前结点 #' + node.id,
              n: (function () { var g = hmap(); hNode(g, node.id, 'compare'); return g; })()
            }));
          if (i < node.keys.length && node.keys[i] === x) {
            push(steps, [16], '命中！' + x + ' 就在结点 #' + node.id + ' 的第 ' + (i + 1) + ' 个关键字位置（第 ' + (lv + 1) +
              ' 层，沿路一共检查了 ' + (lv + 1) + ' 个结点）',
              sn({ title: T, sub: '查找成功', n: (function () { var g = hmap(); hNode(g, node.id, 'active'); hKey(g, node.id, i, 'active'); return g; })() }));
            return;
          }
          if (node.leaf) {
            push(steps, [17], '已经走到叶子 #' + node.id + '，叶子没有更下一层的孩子，说明 ' + x + ' 不在树中，查找失败',
              sn({ title: T, sub: '查找失败', n: (function () { var g = hmap(); hNode(g, node.id, 'dead'); return g; })() }));
            return;
          }
          push(steps, [18], '未命中，沿第 ' + (i + 1) + ' 个孩子指针下降到下一层',
            sn({ title: T, sub: '下降到孩子 #' + (i + 1), n: (function () { var g = hmap(); hNode(g, node.id, 'compare'); return g; })() }));
          node = node.children[i];
          lv++;
        }
      }

      /* ---------------- 删除 ---------------- */
      function del(x) {
        var T = '删除 ' + x + '（m = ' + m + '，除根外每结点至少 ' + minK + ' 个关键字）';
        if (!tr.root || !tr.root.keys.length) {
          push(steps, [20], '树为空，无法删除', sn({ title: T, sub: '空树' }));
          return;
        }
        push(steps, [20, 21], '开始删除 ' + x + '：先按查找的路线定位它，删掉后如果结点关键字太少（下溢），' +
          '就向兄弟借一个关键字，借不到就与兄弟合并并让父结点的分隔关键字下移',
          sn({ title: T, sub: '定位 ' + x, n: (function () { var g = hmap(); hNode(g, tr.root.id, 'compare'); return g; })() }));
        var anc = [];                 // 从根到「当前结点」的路径（最后一项是当前结点）
        var node = tr.root, pos = -1, lv = 0;
        while (true) {
          var i = 0;
          while (i < node.keys.length && x > node.keys[i]) { i++; }
          push(steps, [21], '定位 ' + x + '：在第 ' + (lv + 1) + ' 层结点 #' + node.id + ' 里，' +
            (i < node.keys.length ? '第一个 ≥ ' + x + ' 的关键字是 ' + node.keys[i] + '（第 ' + (i + 1) + ' 个）' : '所有关键字都小于 ' + x),
            sn({ title: T, sub: '定位结点 #' + node.id, n: (function () { var g = hmap(); hNode(g, node.id, 'compare'); return g; })() }));
          if (i < node.keys.length && node.keys[i] === x) { pos = i; anc.push(node); break; }
          if (node.leaf) {
            push(steps, [21], '走到叶子 #' + node.id + ' 也没有找到 ' + x + '，删除失败',
              sn({ title: T, sub: '未找到，删除失败', n: (function () { var g = hmap(); hNode(g, node.id, 'dead'); return g; })() }));
            return;
          }
          anc.push(node);
          node = node.children[i];
          lv++;
        }
        var delKey = x;
        if (!node.leaf) {
          push(steps, [22], x + ' 位于内部结点 #' + node.id + ' 的第 ' + (pos + 1) + ' 个位置：不能在中间开洞，' +
            '改为用左子树里的最大关键字（前驱）顶替它',
            sn({ title: T, sub: '寻找前驱', n: (function () { var g = hmap(); hNode(g, node.id, 'compare'); hKey(g, node.id, pos, 'swap'); return g; })() }));
          var c = node.children[pos];
          anc.push(c);
          while (!c.leaf) { c = c.children[c.keys.length]; anc.push(c); }
          var pred = c.keys[c.keys.length - 1];
          node.keys[pos] = pred;
          push(steps, [22], '前驱是叶子 #' + c.id + ' 的最大关键字 ' + pred + '：把它填到原来 ' + x +
            ' 的位置，问题就转化为「从叶子里删除 ' + pred + '」',
            sn({ title: T, sub: '前驱 ' + pred + ' 上移顶替', n: (function () { var g = hmap(); hNode(g, c.id, 'compare'); hKey(g, c.id, c.keys.length - 1, 'swap'); return g; })() }));
          node = c;
          pos = node.keys.length - 1;
          delKey = pred;
        }
        node.keys.splice(pos, 1);
        push(steps, [23], '从叶子 #' + node.id + ' 中删掉 ' + delKey + ' → [' + node.keys.join(' | ') + ']',
          sn({ title: T, sub: '删除 ' + delKey, n: (function () { var g = hmap(); hNode(g, node.id, 'swap'); return g; })() }));

        // 自底向上修正下溢
        var merged = false;
        while (anc.length > 1) {
          var cur = anc[anc.length - 1];
          anc.pop();
          var parent = anc[anc.length - 1];
          if (cur.keys.length >= minK) { break; }
          var pi3 = parent.children.indexOf(cur);
          if (pi3 < 0) { break; }
          push(steps, [24], '结点 #' + cur.id + ' 只剩 ' + cur.keys.length + ' 个关键字，低于下限 ' + minK +
            '（下溢）：先看兄弟能不能借，借不到就合并',
            sn({ title: T, sub: '#' + cur.id + ' 下溢', n: (function () { var g = hmap(); hNode(g, cur.id, 'swap'); hNode(g, parent.id, 'compare'); return g; })() }));
          var ls = pi3 > 0 ? parent.children[pi3 - 1] : null;
          var rs = pi3 + 1 < parent.children.length ? parent.children[pi3 + 1] : null;
          var borrowed = false;
          if (ls && ls.keys.length > minK) {
            var sep = parent.keys[pi3 - 1];
            var mv = ls.keys[ls.keys.length - 1];
            cur.keys.unshift(sep);
            parent.keys[pi3 - 1] = ls.keys.pop();
            if (!cur.leaf) { cur.children.unshift(ls.children.pop()); }
            push(steps, [25], '左兄弟 #' + ls.id + ' 有富余（' + ls.keys.length + ' 个关键字 > ' + minK + '），可以借：' +
              '把父结点的分隔关键字 ' + sep + ' 旋下来放到 #' + cur.id + ' 的开头，再把左兄弟的最大关键字 ' + mv + ' 旋上去接替它' +
              (cur.leaf ? '' : '，同时把对应的孩子指针也搬过来'),
              sn({ title: T, sub: '向左兄弟借 ' + mv, n: (function () { var g = hmap(); hNode(g, cur.id, 'active'); hNode(g, parent.id, 'compare'); return g; })() }));
            borrowed = true;
          } else if (rs && rs.keys.length > minK) {
            var sep2 = parent.keys[pi3];
            var mv2 = rs.keys[0];
            cur.keys.push(sep2);
            parent.keys[pi3] = rs.keys.shift();
            if (!cur.leaf) { cur.children.push(rs.children.shift()); }
            push(steps, [25], '左兄弟借不出来，但右兄弟 #' + rs.id + ' 有富余：把父结点的分隔关键字 ' + sep2 +
              ' 放到 #' + cur.id + ' 的末尾，再把右兄弟的最小关键字 ' + mv2 + ' 旋上去接替它',
              sn({ title: T, sub: '向右兄弟借 ' + mv2, n: (function () { var g = hmap(); hNode(g, cur.id, 'active'); hNode(g, parent.id, 'compare'); return g; })() }));
            borrowed = true;
          } else if (ls) {
            var pk = parent.keys[pi3 - 1];
            ls.keys = ls.keys.concat([pk], cur.keys);
            if (!cur.leaf) { ls.children = ls.children.concat(cur.children); }
            parent.keys.splice(pi3 - 1, 1);
            parent.children.splice(pi3, 1);
            push(steps, [26], '左右兄弟都没有富余关键字：与左兄弟 #' + ls.id + ' 合并。' +
              '父结点的分隔关键字 ' + pk + ' 被拉下来夹在两个结点中间 → [' + ls.keys.join(' | ') + ']，父结点少了一个关键字和一个孩子',
              sn({ title: T, sub: '与左兄弟合并', n: (function () { var g = hmap(); hNode(g, ls.id, 'swap'); hNode(g, parent.id, 'compare'); return g; })() }));
            merged = true;
          } else if (rs) {
            var pk2 = parent.keys[pi3];
            cur.keys = cur.keys.concat([pk2], rs.keys);
            if (!cur.leaf) { cur.children = cur.children.concat(rs.children); }
            parent.keys.splice(pi3, 1);
            parent.children.splice(pi3 + 1, 1);
            push(steps, [26], '没有左兄弟，右兄弟也没有富余：与右兄弟 #' + rs.id + ' 合并。' +
              '父结点的分隔关键字 ' + pk2 + ' 拉下来夹在中间 → [' + cur.keys.join(' | ') + ']，父结点少一个关键字和一个孩子',
              sn({ title: T, sub: '与右兄弟合并', n: (function () { var g = hmap(); hNode(g, cur.id, 'swap'); hNode(g, parent.id, 'compare'); return g; })() }));
            merged = true;
          } else { break; }
          if (borrowed) { break; }   // 借位不改变父结点关键字个数，链条结束
        }
        if (tr.root && !tr.root.leaf && tr.root.keys.length === 0) {
          tr.root = tr.root.children[0];
          push(steps, [28], '根结点被耗尽（没有关键字了）：把唯一的孩子 #' + tr.root.id + ' 提升为新根，树高减少 1',
            sn({ title: T, sub: '降低树高', n: (function () { var g = hmap(); hNode(g, tr.root.id, 'active'); return g; })() }));
        }
        push(steps, [28], '删除 ' + x + ' 完成' + (merged ? '（过程中发生了结点合并）' : ''),
          sn({ title: T, sub: '删除完成，树仍然平衡' }));
      }

      var act = (a && a.key) || 'build';
      if (act === 'build') {
        var ks = DSV.nums(v.init, 10);
        if (!ks.length) {
          return { steps: [msgStep('初始序列为空，请输入逗号分隔的整数序列（例如 1,2,3,4,5,6,7）来建树。')], state: tr };
        }
        tr = { __kind: 'btree', m: m, root: null, cnt: 1 };
        push(steps, [0], '开始按序列 [' + ks.join(', ') + '] 逐个插入建 B 树：阶数 m = ' + m +
          '（每个结点最多 ' + maxK + ' 个关键字，超过就分裂并把中间关键字上提）',
          sn({ title: '建树：m = ' + m + '，序列 ' + ks.join(', '), sub: '准备插入第 1 个关键字', root: null }));
        for (var t = 0; t < ks.length; t++) { ins(ks[t], '建树第 ' + (t + 1) + '/' + ks.length + ' 步 · '); }
        push(steps, [0], '建树完成！共插入 ' + ks.length + ' 个关键字，所有叶子都在同一层，树始终保持平衡',
          sn({ title: '建树完成（m = ' + m + '）', sub: '可以继续插入 / 查找 / 删除' }));
      } else {
        var x0 = firstNum(a && a.arg);
        if (x0 === null) {
          return { steps: [msgStep('请在操作按钮右侧的输入框里填写一个整数关键字。')], state: tr };
        }
        if (act === 'insert') { ins(x0, ''); }
        else if (act === 'find') { fnd(x0); }
        else { del(x0); }
      }
      return { steps: steps, state: tr };
    },
    render: function (kr, s) { renderMultiway(kr, s); }
  });

})();
