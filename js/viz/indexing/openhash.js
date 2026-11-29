/* ============================================================
   索引结构 · 开放哈希表（链地址法）（openhash）
   自原 js/viz-indexing2.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.indexing;
  var push = H.push, mod = H.mod, toInt = H.toInt, fmt2 = H.fmt2, firstNum = H.firstNum,
      msgSnap = H.msgSnap, msgStep = H.msgStep;

  DSV.register({
    id: 'openhash',
    name: '开放哈希表（链地址法）',
    category: '索引结构',
    desc: '长度为 m 的桶数组，每个桶挂一条链表。哈希函数 h(x)=x mod m 决定桶号，哈希值相同的关键字（同义词）串在同一条链表里。冲突只发生在同一个桶内部，查找时先按哈希值一步定位到桶，再沿链表顺序比较。平均查找/插入/删除 O(1+α)（α=n/m 为装填因子），最坏情况全部冲突退化为 O(n)。',
    viewBox: '0 0 1000 560',
    code: [
      '// h(x) = x mod m；冲突的同义词串在同一条链表里',
      'insert(H, x):',
      '  k = x mod m                       // 计算桶号',
      '  p = H[k].head                     // 取桶链表首结点',
      '  while p != null:',
      '    if p.key == x: return           // 已存在，不重复插入',
      '    p = p.next                      // 沿链向后比较',
      '  把新结点挂到链表尾部（空桶则作为首结点）',
      '  n = n + 1                         // 装填因子 α = n / m',
      '',
      'find(H, x):',
      '  k = x mod m; p = H[k].head',
      '  while p != null:',
      '    if p.key == x: return p         // 命中',
      '    p = p.next',
      '  return null                       // 走到 null，查找失败',
      '',
      'delete(H, x):',
      '  k = x mod m; p = H[k].head; prev = null',
      '  while p != null:',
      '    if p.key == x:',
      '      摘除 p（prev.next = p.next；p 为头结点则改 H[k].head）',
      '      return                        // 删除成功',
      '    prev = p; p = p.next',
      '  return                            // 未找到'
    ],
    inputs: [
      { key: 'init', label: '初始序列', def: '5,16,27,38,12,7', hint: '逗号分隔的整数' },
      { key: 'm', label: '桶数组长度 m', def: '11', hint: '哈希函数 h(x)=x mod m' }
    ],
    samples: [
      { label: '示例：构造哈希冲突（5,16,27,38 的桶号都是 5）', values: { init: '5,16,27,38', m: '11' } },
      { label: '示例：分散到不同桶（含一次重复插入）', values: { init: '12,7,25,41,3,19,7', m: '11' } },
      { label: '示例：小表长导致长链', values: { init: '2,9,16,23,30,37', m: '7' } }
    ],
    random: function () {
      var m = DSV.ri(7, 13), n = DSV.ri(5, 8), o = [];
      var base = DSV.ri(1, Math.max(1, m - 1));
      for (var i = 0; i < n; i++) {
        // 一半的元素刻意取成同余序列，保证能看到冲突链
        o.push(i % 2 === 0 ? mod(base + DSV.ri(0, 4) * m, 99) + 1 : DSV.ri(1, 99));
      }
      return { init: o.join(','), m: String(m) };
    },
    actions: [
      { key: 'build', label: '按序列建表', primary: true },
      { key: 'insert', label: '插入', arg: { key: 'x', label: '关键字', def: '50' } },
      { key: 'find', label: '查找', arg: { key: 'x', label: '关键字', def: '27' } },
      { key: 'delete', label: '删除', arg: { key: 'x', label: '关键字', def: '16' } }
    ],
    run: function (v, a, state) {
      var m = toInt(v.m, 11, 2, 16);
      var st = state;
      if (!st || !st.buckets || st.buckets.length !== m) {
        st = { m: m, buckets: [], n: 0, cnt: 1, lf: 0.75 };
        for (var q = 0; q < m; q++) { st.buckets.push([]); }
      }
      var steps = [];

      /** 生成快照（深拷贝后再交给 render） */
      function snap(h) {
        h = h || {};
        var hb = h.hb || {}, hn = h.hn || {};
        var obj = {
          empty: 0, msg: '', m: m, n: st.n, lf: st.n / m,
          warn: h.warn || '',
          title: h.title || ('开放哈希表（链地址法）：m = ' + m + '，当前存有 ' + st.n + ' 个关键字'),
          sub: h.sub || ('装填因子 α = n / m = ' + st.n + ' / ' + m + ' = ' + fmt2(st.n / m)),
          buckets: [], bcls: []
        };
        for (var i = 0; i < m; i++) {
          var list = st.buckets[i] || [], arr = [];
          for (var j = 0; j < list.length; j++) {
            arr.push({ v: list[j].v, id: list[j].id, cls: hn[list[j].id] || '' });
          }
          obj.buckets.push(arr);
          obj.bcls.push(hb[i] || '');
        }
        return DSV.clone(obj);
      }
      /** 只高亮链表第 i 个结点 */
      function keyed(list, i, c) {
        var h = {};
        if (list[i]) { h[list[i].id] = c; }
        return h;
      }
      /** 装填因子提示（不真的扩容） */
      function loadWarn(T) {
        if (st.n / m > st.lf) {
          push(steps, [8], '注意：装填因子 α = ' + fmt2(st.n / m) + ' 已经超过阈值 ' + st.lf +
            '，链表会越来越长、查找退化为 O(n)。工程实现应在此时扩容并再哈希（rehash），本演示只给出提示，不真正 rehash。',
            snap({
              title: T, sub: '建议扩容再哈希',
              warn: 'α = ' + fmt2(st.n / m) + ' > ' + st.lf + '：装填因子过高，建议扩容后再哈希'
            }));
        }
      }

      /* ---------------- 插入 ---------------- */
      function ins(x, pfx) {
        pfx = pfx || '';
        var k = mod(x, m);
        var T = pfx + '插入 ' + x + '：h(' + x + ') = ' + x + ' mod ' + m + ' = ' + k;
        var hb = {}; hb[k] = 'active';
        push(steps, [1, 2], pfx + '计算哈希值：h(' + x + ') = ' + x + ' mod ' + m + ' = ' + k + '，它应该进入桶 ' + k,
          snap({ title: T, sub: '第 1 步：按哈希值直接定位桶 ' + k, hb: hb }));

        var list = st.buckets[k];
        if (!list.length) {
          var nd0 = { v: x, id: st.cnt++ };
          list.push(nd0); st.n++;
          var hn0 = {}; hn0[nd0.id] = 'swap';
          push(steps, [3, 7], '桶 ' + k + ' 的链表为空，没有发生冲突：把 ' + x + ' 作为该链表的首结点挂上去',
            snap({ title: T, sub: '空桶：无需沿链比较', hb: hb, hn: hn0 }));
        } else {
          push(steps, [3, 4], '桶 ' + k + ' 的链表里已经有 ' + list.length + ' 个结点，可能发生冲突：必须从表头沿链依次比较',
            snap({ title: T, sub: '沿链比较第 1 个结点', hb: hb, hn: keyed(list, 0, 'compare') }));
          var dup = false;
          for (var i = 0; i < list.length; i++) {
            var same = (list[i].v === x);
            push(steps, [5], '比较链表第 ' + (i + 1) + ' 个结点的值 ' + list[i].v + ' 与待插入的 ' + x + '：' +
              (same ? '相等，' + x + ' 已经存在，不再插入（哈希表不允许重复关键字）' : '不相等，继续向后'),
              snap({ title: T, sub: '沿链比较第 ' + (i + 1) + ' 个结点', hb: hb, hn: keyed(list, i, same ? 'active' : 'compare') }));
            if (same) { dup = true; break; }
            if (i < list.length - 1) {
              push(steps, [6], '沿 next 指针后移到第 ' + (i + 2) + ' 个结点',
                snap({ title: T, sub: 'p = p.next', hb: hb, hn: keyed(list, i + 1, 'compare') }));
            }
          }
          if (dup) {
            push(steps, [5], x + ' 已存在于桶 ' + k + ' 的链表中，插入结束',
              snap({ title: T, sub: '重复关键字，忽略本次插入' }));
            return;
          }
          push(steps, [6], '走到链表尾部：next 为 null，说明 ' + x + ' 不在表中，可以插入',
            snap({ title: T, sub: 'p == null，退出循环', hb: hb }));
          var nd1 = { v: x, id: st.cnt++ };
          list.push(nd1); st.n++;
          var hn1 = {}; hn1[nd1.id] = 'swap';
          push(steps, [7], '把 ' + x + ' 接到桶 ' + k + ' 链表的末尾（链地址法是不断往同一条链上加长）',
            snap({ title: T, sub: '插入到链尾，冲突解决', hb: hb, hn: hn1 }));
        }
        push(steps, [8], '插入完成：表中共有 n = ' + st.n + ' 个关键字，装填因子 α = ' + fmt2(st.n / m),
          snap({ title: T, sub: '插入完成，α = ' + fmt2(st.n / m) }));
        loadWarn(T);
      }

      /* ---------------- 查找 ---------------- */
      function fnd(x) {
        var k = mod(x, m);
        var T = '查找 ' + x + '：h(' + x + ') = ' + x + ' mod ' + m + ' = ' + k;
        var hb = {}; hb[k] = 'active';
        push(steps, [10, 11], '开始查找 ' + x + '：先算哈希值 h(' + x + ') = ' + k + '，只需要检查桶 ' + k + ' 这一条链表',
          snap({ title: T, sub: '定位到桶 ' + k, hb: hb }));
        var list = st.buckets[k];
        if (!list.length) {
          push(steps, [12], '桶 ' + k + ' 的链表为空（head == null），' + x + ' 一定不在表中，查找失败并返回 null',
            snap({ title: T, sub: '空桶：查找失败', hb: hb }));
          return false;
        }
        for (var i = 0; i < list.length; i++) {
          var hit = (list[i].v === x);
          push(steps, [12, 13], '比较高亮链表中第 ' + (i + 1) + ' 个结点 ' + list[i].v + ' 与 ' + x + '：' + (hit ? '相等，命中！' : '不相等'),
            snap({ title: T, sub: '沿链比较第 ' + (i + 1) + ' 个结点', hb: hb, hn: keyed(list, i, hit ? 'active' : 'compare') }));
          if (hit) {
            push(steps, [13], '查找成功：' + x + ' 在桶 ' + k + ' 的链表第 ' + (i + 1) + ' 个位置，共比较 ' + (i + 1) + ' 次',
              snap({ title: T, sub: '查找成功（比较 ' + (i + 1) + ' 次）', hb: hb, hn: keyed(list, i, 'done') }));
            return true;
          }
          if (i < list.length - 1) {
            push(steps, [14], '沿 next 指针后移到第 ' + (i + 2) + ' 个结点',
              snap({ title: T, sub: 'p = p.next', hb: hb, hn: keyed(list, i + 1, 'compare') }));
          }
        }
        push(steps, [15], '链表走到末尾（next == null）仍未命中，' + x + ' 不在表中，返回 null',
          snap({ title: T, sub: '查找失败', hb: hb }));
        return false;
      }

      /* ---------------- 删除 ---------------- */
      function del(x) {
        var k = mod(x, m);
        var T = '删除 ' + x + '：h(' + x + ') = ' + x + ' mod ' + m + ' = ' + k;
        var hb = {}; hb[k] = 'active';
        push(steps, [16, 17], '开始删除 ' + x + '：哈希值 h(' + x + ') = ' + k + '，先到桶 ' + k + ' 的链表里找它',
          snap({ title: T, sub: '定位到桶 ' + k, hb: hb }));
        var list = st.buckets[k];
        if (!list.length) {
          push(steps, [18], '桶 ' + k + ' 的链表为空，找不到 ' + x + '，删除失败',
            snap({ title: T, sub: '空桶：删除失败', hb: hb }));
          return;
        }
        for (var i = 0; i < list.length; i++) {
          var hit = (list[i].v === x);
          var prev = i > 0 ? list[i - 1] : null;
          push(steps, [18, 19], '比较高亮链表第 ' + (i + 1) + ' 个结点 ' + list[i].v + ' 与 ' + x + '：' + (hit ? '相等，找到了要删的结点' : '不相等'),
            snap({ title: T, sub: '沿链比较第 ' + (i + 1) + ' 个结点', hb: hb, hn: keyed(list, i, hit ? 'swap' : 'compare') }));
          if (hit) {
            var hnD = keyed(list, i, 'dead');
            var msg;
            if (!prev) {
              list.splice(0, 1);
              msg = '该结点是链表首结点：把 H[' + k + '].head 改为它的下一个结点即可';
            } else {
              list.splice(i, 1);
              msg = '把前驱结点 ' + prev.v + ' 的 next 直接指向后继，把这个结点从链上摘下来';
            }
            st.n--;
            push(steps, [20, 21], msg + '，然后释放该结点，n 变为 ' + st.n,
              snap({ title: T, sub: '摘除结点 ' + x, hb: hb, hn: hnD }));
            push(steps, [21], '删除完成：桶 ' + k + ' 的链表现在为 [' + list.map(function (t) { return t.v; }).join(' → ') + ']',
              snap({ title: T, sub: '删除成功' }));
            return;
          }
          if (i < list.length - 1) {
            push(steps, [23], '沿 next 指针后移，prev 同步跟进',
              snap({ title: T, sub: 'prev = p; p = p.next', hb: hb, hn: keyed(list, i + 1, 'compare') }));
          }
        }
        push(steps, [24], '链表走完也没有找到 ' + x + '，删除失败',
          snap({ title: T, sub: '未找到，删除失败', hb: hb }));
      }

      /* ---------------- 动作分发 ---------------- */
      var act = (a && a.key) || 'build';
      if (act === 'build') {
        var ks = DSV.nums(v.init, 10);
        if (!ks.length) {
          return { steps: [msgStep('初始序列为空，请输入逗号分隔的整数序列（例如 5,16,27,38）来建表。')], state: st };
        }
        st = { m: m, buckets: [], n: 0, cnt: 1, lf: 0.75 };
        for (var b = 0; b < m; b++) { st.buckets.push([]); }
        push(steps, [0], '开始按序列 [' + ks.join(', ') + '] 逐个插入建表：桶数组长度 m = ' + m +
          '，哈希函数 h(x) = x mod m，装填因子阈值 ' + st.lf,
          snap({ title: '建表：m = ' + m + '，序列 ' + ks.join(', '), sub: '准备插入第 1 个关键字' }));
        for (var t = 0; t < ks.length; t++) {
          ins(ks[t], '建表第 ' + (t + 1) + '/' + ks.length + ' 步 · ');
        }
        push(steps, [8], '建表完成！共 ' + st.n + ' 个关键字分布在 ' + m + ' 个桶里，装填因子 α = ' + fmt2(st.n / m),
          snap({ title: '建表完成：α = ' + fmt2(st.n / m), sub: '可以继续插入 / 查找 / 删除' }));
      } else {
        var x0 = firstNum(a && a.arg);
        if (x0 === null) {
          return { steps: [msgStep('请在操作按钮右侧的输入框里填写一个整数关键字。')], state: st };
        }
        if (act === 'insert') { ins(x0, ''); }
        else if (act === 'find') { fnd(x0); }
        else { del(x0); }
      }
      return { steps: steps, state: st };
    },

    render: function (kr, s) {
      if (!s) { kr.end(); return; }
      if (s.empty) { kr.html('__m', S.text(500, 260, s.msg, 'vs')); kr.end(); return; }

      kr.html('__defs', S.arrowDefs());
      kr.html('__t', S.text(500, 26, s.title, 'vt'));
      if (s.sub) { kr.html('__st', S.text(500, 48, s.sub, 'vs')); }
      kr.html('__hd', S.text(97, 74, '桶数组 H[0…' + (s.m - 1) + ']', 'vs'));
      kr.html('__hd2', S.textL(200, 74, '每个桶右侧是它的同义词链表 → 末尾指向 null', 'vs'));

      var rows = (s.buckets || []).length;
      var bx = 64, bw = 66, startX = bx + bw + 52;
      var top = 92, bot = 470;
      var rh = Math.min(36, (bot - top) / Math.max(1, rows));
      var nh = Math.min(30, rh - 4);
      var maxLen = 1;
      for (var z = 0; z < rows; z++) { maxLen = Math.max(maxLen, s.buckets[z].length); }
      var avail = 950 - startX - 34;
      var gap = 26, nw = 48;
      if (maxLen * (nw + gap) > avail) {
        nw = Math.max(24, avail / maxLen - gap);
      }
      for (var i = 0; i < rows; i++) {
        var cy = top + i * rh + rh / 2;
        var list = s.buckets[i] || [];
        kr.g('b' + i, 'translate(' + (bx + bw / 2) + ',' + cy + ')', 'k',
          '<rect class="cell ' + (s.bcls[i] || '') + '" x="' + (-bw / 2) + '" y="' + (-nh / 2) + '" width="' + bw + '" height="' + nh + '" rx="4"/>' +
          S.text(0, 0, String(i), 'cell-txt'));
        var prevId = null, prevRight = 0;
        for (var j = 0; j < list.length; j++) {
          var nd = list[j];
          var x = startX + j * (nw + gap);
          if (j === 0) {
            kr.html('ab' + i, S.line(bx + bw + 3, cy, x - 3, cy, 'edge tree', ' marker-end="url(#arrow)"'));
          } else {
            kr.html('a' + prevId, S.line(prevRight, cy, x - 3, cy, 'edge tree', ' marker-end="url(#arrow)"'));
          }
          kr.g('n' + nd.id, 'translate(' + (x + nw / 2) + ',' + cy + ')', 'k',
            '<rect class="cell ' + (nd.cls || '') + '" x="' + (-nw / 2) + '" y="' + (-nh / 2) + '" width="' + nw + '" height="' + nh + '" rx="4"/>' +
            S.text(0, 0, nd.v, 'cell-txt'));
          prevId = nd.id;
          prevRight = x + nw;
        }
        var tx = list.length ? (startX + (list.length - 1) * (nw + gap) + nw + 14) : (startX + 6);
        if (list.length) {
          kr.html('a' + prevId, S.line(prevRight, cy, tx - 12, cy, 'edge tree', ' marker-end="url(#arrow)"'));
        } else {
          kr.html('ab' + i, S.line(bx + bw + 3, cy, startX - 22, cy, 'edge tree', ' marker-end="url(#arrow)"'));
        }
        kr.html('z' + i, S.textL(tx, cy, 'null', 'idx-txt'));
      }
      if (s.warn) { kr.html('__w', S.text(500, 498, s.warn, 'vwarn')); }
      kr.html('__lg', S.text(500, 526, '金色=当前目标桶　蓝色=正在比较　红色=刚写入/新建的结点', 'vs'));
      kr.end();
    }
  });

})();
