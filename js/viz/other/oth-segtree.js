/* ============================================================
   其他 · 线段树（区间查询/更新）（oth-segtree）
   自原 js/viz-other.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.other;
  var push = H.push;

  DSV.register({
    id: 'oth-segtree', name: '线段树（区间查询/更新）', category: '其他',
    desc: '把数组 a[0..n-1] 组织成一棵完全二叉树：每个结点代表一个区间 [lo,hi]，叶子存 a[i]，内部结点存区间和。建树 O(n)；区间查询时把目标区间拆成 O(log n) 个结点的并；点更新时沿根到叶子改一条链、沿途向上修正。单次查询/更新都是 O(log n)。',
    viewBox: '0 0 1000 700',
    code: [
      'build(lo, hi):',
      '  if lo == hi: 结点值 = a[lo]（叶子）',
      '  else:',
      '    mid = (lo+hi)/2',
      '    左孩子 = build(lo, mid)；右孩子 = build(mid+1, hi)',
      '    结点值 = 左孩子值 + 右孩子值',
      'query(lo, hi, l, r):',
      '  if [lo,hi] ⊆ [l,r]: 返回结点值',
      '  if 无交集: 返回 0',
      '  return query(左) + query(右)'
    ],
    inputs: [
      { key: 'vals', label: '数组 a', def: '1,3,5,7,9,11', hint: '逗号分隔，例如 1,3,5,7,9,11（最多 12 个）' }
    ],
    actions: [
      { key: 'build', label: '建树', primary: true },
      { key: 'query', label: '区间查询', arg: { label: '[l, r]', def: '2,5' } },
      { key: 'update', label: '点更新', arg: { label: '位置, 新值', def: '3,10' } }
    ],
    samples: [
      { label: '示例：6 元素', values: { vals: '1,3,5,7,9,11' } },
      { label: '示例：8 元素', values: { vals: '2,4,6,8,10,12,14,16' } },
      { label: '示例：奇数个', values: { vals: '5,2,7,1,9' } }
    ],
    random: function () {
      var n = DSV.ri(5, 9);
      return { vals: DSV.randArr(n, 1, 20).join(',') };
    },
    run: function (v, action, state) {
      var st = [];
      var key = (action && action.key) || 'build';
      var a = DSV.nums(v.vals, 12);
      if (a.length < 1) { a = [1, 3, 5, 7, 9, 11]; }

      /* ---------- 建树（每次都按当前输入重建） ---------- */
      var seq = 0;
      function buildNode(lo, hi) {
        var node = { id: 'sg' + (seq++), lo: lo, hi: hi, v: 0, left: null, right: null, hl: '' };
        if (lo === hi) {
          node.v = a[lo];
          push(st, [1], '建叶子结点 [' + lo + ',' + hi + ']：直接存 a[' + lo + '] = ' + a[lo],
            snapIt(node, '建树：叶子'));
          return node;
        }
        var mid = Math.floor((lo + hi) / 2);
        node.left = buildNode(lo, mid);
        node.right = buildNode(mid + 1, hi);
        node.v = node.left.v + node.right.v;
        push(st, [2, 3, 4, 5], '建内部结点 [' + lo + ',' + hi + ']：区间和 = 左孩子 [' + lo + ',' + mid + '] 的 ' +
          node.left.v + ' + 右孩子 [' + (mid + 1) + ',' + hi + '] 的 ' + node.right.v + ' = ' + node.v,
          snapIt(node, '建树：合并'));
        return node;
      }
      function snapIt(active, info) {
        return {
          title: '线段树（区间和）',
          sub: info || '',
          root: DSV.clone(state.root),
          activeId: active ? active.id : '',
          info: info || ''
        };
      }

      /* ---------- 分派 ---------- */
      if (key === 'build') {
        state = { a: a.slice(), root: null };
        push(st, [0], '开始建树：数组 a = [' + a.join(', ') + ']，共 ' + a.length + ' 个元素。' +
          '每个叶子对应一个数组位置，内部结点 = 左右孩子之和', snapIt(null, '建树开始'));
        state.root = buildNode(0, a.length - 1);
        push(st, [0], '建树完成：根结点 [' + state.root.lo + ',' + state.root.hi + '] 的值 = ' +
          state.root.v + '（= 整个数组的和）。时间 O(n)。接下来可「区间查询」或「点更新」',
          snapIt(state.root, '建树完成'));
        return { steps: st, state: DSV.clone(state) };
      }

      if (!state || !state.root) {
        push(st, [0], '还没有树：请先点「建树」', snapIt(null, '请先建树'));
        return { steps: st, state: state || null };
      }
      state = { a: DSV.clone(state.a), root: DSV.clone(state.root) };

      /* ---------- 区间查询 ---------- */
      if (key === 'query') {
        var lr = DSV.nums(action && action.arg, 2);
        if (lr.length < 2) {
          push(st, [6], '请在参数框里填查询区间 [l, r]，例如 2,5', snapIt(null, '参数不足'));
          return { steps: st, state: state };
        }
        var L = lr[0], R = lr[1];
        var ans = 0;
        push(st, [6], '开始区间查询 [l,r] = [' + L + ',' + R + ']：从根出发，把目标区间拆成若干个完整覆盖的结点',
          snapIt(null, '查询 [' + L + ',' + R + ']'));
        (function qry(node) {
          if (!node) { return; }
          node.hl = '';
          if (node.hi < L || node.lo > R) {
            node.hl = 'dead';
            push(st, [8], '结点 [' + node.lo + ',' + node.hi + '] 与查询区间 [' + L + ',' + R + '] 完全不相交，贡献 0，跳过',
              snapIt(node, '无交集'));
            return;
          }
          if (node.lo >= L && node.hi <= R) {
            ans += node.v;
            node.hl = 'done';
            push(st, [7], '结点 [' + node.lo + ',' + node.hi + '] 被查询区间 [' + L + ',' + R + '] 完整包含：直接取它的值 ' +
              node.v + '，当前累加和 = ' + ans, snapIt(node, '完整覆盖：+' + node.v));
            return;
          }
          node.hl = 'active';
          push(st, [9], '结点 [' + node.lo + ',' + node.hi + '] 与查询区间 [' + L + ',' + R + '] 部分相交：不能直接取，继续下钻左右孩子',
            snapIt(node, '部分相交，继续下钻'));
          qry(node.left);
          qry(node.right);
        })(state.root);
        push(st, [9], '查询完成：区间和 [' + L + ',' + R + '] = ' + ans +
          '。共访问 O(log n) 个结点，查询时间 O(log n)', snapIt(null, '查询结果 = ' + ans));
        return { steps: st, state: state };
      }

      /* ---------- 点更新 ---------- */
      var uv = DSV.nums(action && action.arg, 2);
      if (uv.length < 2) {
        push(st, [1], '请在参数框里填「位置, 新值」，例如 3,10', snapIt(null, '参数不足'));
        return { steps: st, state: state };
      }
      var pos = uv[0], newVal = uv[1];
      push(st, [1], '点更新：把 a[' + pos + '] 改为 ' + newVal + '。从根出发找到对应叶子',
        snapIt(null, '更新 a[' + pos + '] = ' + newVal));
      (function upd(node) {
        if (!node) { return; }
        if (node.lo === node.hi) {
          var old = node.v;
          node.v = newVal;
          state.a[pos] = newVal;
          push(st, [1], '到达叶子 [' + node.lo + ',' + node.hi + ']：值由 ' + old + ' 改为 ' + newVal,
            snapIt(node, '叶子更新：' + old + ' → ' + newVal));
          return;
        }
        node.hl = 'active';
        var mid = Math.floor((node.lo + node.hi) / 2);
        push(st, [2], '结点 [' + node.lo + ',' + node.hi + '] 区间包含位置 ' + pos + '，继续下钻（mid=' + mid + '）',
          snapIt(node, '路径上：[' + node.lo + ',' + node.hi + ']'));
        if (pos <= mid) { upd(node.left); } else { upd(node.right); }
        var old2 = node.v;
        node.v = node.left.v + node.right.v;
        node.hl = 'swap';
        push(st, [5], '回到结点 [' + node.lo + ',' + node.hi + ']：和由 ' + old2 + ' 修正为 左' +
          node.left.v + ' + 右' + node.right.v + ' = ' + node.v, snapIt(node, '向上修正：' + old2 + ' → ' + node.v));
      })(state.root);
      push(st, [5], '更新完成：叶子修改后，沿途 O(log n) 个祖先结点的和都已修正', snapIt(state.root, '更新完成'));
      return { steps: st, state: state };
    },
    render: function (kr, s) {
      kr.html('__t', S.text(500, 26, s ? s.title : '线段树（区间查询/更新）', 'vt'));
      if (!s || !s.root) {
        kr.html('__e', S.text(500, 300, '点击「建树」按数组 a 建立线段树，再做区间查询 / 点更新', 'vs'));
        kr.end();
        return;
      }
      kr.html('__st', S.text(500, 48, s.sub + '　·　结点圆圈内=区间和，下方=区间范围', 'vs'));
      DSV.drawTree(kr, s.root, {
        top: 90, dy: 92, node: function (n) {
          return {
            inner: S.circle(0, 0, 20) + S.text(0, 0, n.v) + S.text(0, 15, '[' + n.lo + ',' + n.hi + ']', 'tag'),
            cls: n.hl || ''
          };
        }
      });
      if (s.info) { kr.html('__info', S.text(500, 660, s.info, 'vs')); }
      kr.end();
    }
  });

})();
