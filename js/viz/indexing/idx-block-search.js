/* ============================================================
   索引结构 · 分块查找（索引顺序查找）（idx-block-search）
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
    id: 'idx-block-search', name: '分块查找（索引顺序查找）', category: '索引结构',
    desc: '把有序表按块划分，另建一张「块最大关键码」索引表：先查索引表确定目标所在块，再在块内顺序查找。块间有序、块内可不完全有序，是顺序查找与折半查找的折中，平均性能约 O(√n)。',
    code: [
      '// 索引表每一项记录对应块的最大关键码与起止下标',
      'blockSearch(a, idx, x):',
      '  // 第一步：查索引表，确定 x 落在哪一块',
      '  b = 0',
      '  while b < idx.length and idx[b].max < x: b++',
      '  if b == idx.length: return -1          // 超过最后一块',
      '  // 第二步：在第 b 块内部顺序查找',
      '  i = idx[b].lo; j = idx[b].hi',
      '  while i <= j:',
      '    if a[i] == x: return i               // 命中',
      '    i++',
      '  return -1'
    ],
    inputs: [
      { key: 'arr', label: '有序表', def: '10,20,30,40,50,60,70,80,90,100,110,120', hint: '建议升序，逗号分隔' },
      { key: 'target', label: '目标值', def: '70', hint: '整数' }
    ],
    actions: [{ key: 'run', label: '开始查找', primary: true }],
    samples: [
      { label: '示例：命中第 2 块', values: { arr: '10,20,30,40,50,60,70,80,90,100,110,120', target: '70' } },
      { label: '示例：块内查找失败', values: { arr: '10,20,30,40,50,60,70,80,90,100,110,120', target: '85' } }
    ],
    random: function () {
      var nb = DSV.ri(2, 3), bs = DSV.ri(3, 4), a = [], cur = DSV.ri(5, 15);
      for (var i = 0; i < nb * bs; i++) { cur += DSV.ri(5, 15); a.push(cur); }
      var t = Math.random() < 0.6 ? a[DSV.ri(0, a.length - 1)] : cur + DSV.ri(5, 30);
      return { arr: a.join(','), target: String(t) };
    },
    run: function (v) {
      var a = DSV.nums(v.arr, 18), x = parseInt(v.target, 10), steps = [];
      if (!a.length || !isFinite(x)) {
        return [{ code: [1], desc: '输入无效：请填写非空有序表与整数目标值。',
          snap: { empty: true, msg: '请输入有序表（逗号分隔）与目标值' } }];
      }
      var n = a.length, bs = 4, nb = Math.ceil(n / bs), idx = [], b, i;
      for (b = 0; b < nb; b++) {
        var lo = b * bs, hi = Math.min(n - 1, (b + 1) * bs - 1), mx = a[lo];
        for (i = lo; i <= hi; i++) { if (a[i] > mx) { mx = a[i]; } }
        idx.push({ lo: lo, hi: hi, max: mx });
      }
      var blockIdx = -1, scanI = -1, found = -1;
      function mkCls() {
        var c = [], k;
        for (k = 0; k < n; k++) {
          c[k] = '';
          if (blockIdx >= 0 && blockIdx < nb && k >= idx[blockIdx].lo && k <= idx[blockIdx].hi) { c[k] = 'path'; }
          if (k === scanI && scanI >= 0) { c[k] = 'compare'; }
          if (found >= 0 && k === found) { c[k] = 'done'; }
        }
        return c;
      }
      function snap(o) {
        o = o || {};
        return { arr: a.slice(), n: n, idx: DSV.clone(idx), target: x, blockIdx: blockIdx, scanI: scanI, found: found, cls: mkCls(), msg: o.msg || '' };
      }
      var idxTxt = '';
      for (b = 0; b < nb; b++) { idxTxt += (b ? '，' : '') + '块' + b + '≤' + idx[b].max; }
      push(steps, [1, 2], '把长 ' + n + ' 的有序表按每块 ' + bs + ' 个元素划成 ' + nb + ' 块，建立索引表（每块记录块内最大值与起止下标）：' + idxTxt + '。',
        snap({ msg: '索引表：' + idxTxt }));
      /* 第一步：查索引表 */
      for (b = 0; b < nb; b++) {
        blockIdx = b;
        if (x > idx[b].max) {
          push(steps, [4, 5], '比较目标 ' + x + ' 与索引项「块' + b + ' 最大 = ' + idx[b].max + '」：' + x + ' > ' + idx[b].max + '，本块不可能包含目标，跳到下一块。',
            snap({ msg: x + ' > ' + idx[b].max + '，跳过块' + b }));
        } else {
          push(steps, [5], '比较目标 ' + x + ' 与索引项「块' + b + ' 最大 = ' + idx[b].max + '」：' + x + ' ≤ ' + idx[b].max + '，目标若存在必在第 ' + b + ' 块（下标 ' + idx[b].lo + '…' + idx[b].hi + '）。',
            snap({ msg: '进入块' + b + '（下标 ' + idx[b].lo + '…' + idx[b].hi + '）' }));
          break;
        }
      }
      /* 第二步：块内顺序查找 */
      if (blockIdx < nb && x <= idx[blockIdx].max) {
        var L = idx[blockIdx].lo, R = idx[blockIdx].hi;
        for (i = L; i <= R; i++) {
          scanI = i;
          if (a[i] === x) {
            found = i;
            push(steps, [8, 9], '块内顺序比较：a[' + i + '] = ' + a[i] + ' == 目标 ' + x + ' → 命中！共查了索引表 ' + (blockIdx + 1) + ' 项、块内 ' + (i - L + 1) + ' 个元素。',
              snap({ msg: '查找成功：a[' + found + '] = ' + x }));
            break;
          } else {
            push(steps, [9], '块内顺序比较：a[' + i + '] = ' + a[i] + ' ≠ ' + x + '，继续同块下一个。',
              snap({ msg: 'a[' + i + ']=' + a[i] + ' ≠ ' + x }));
          }
        }
        if (found < 0) {
          scanI = -1;
          push(steps, [10], '第 ' + blockIdx + ' 块内 [' + a.slice(L, R + 1).join(', ') + '] 都比较完仍不等于 ' + x + '：按分块查找约定，目标不存在。',
            snap({ msg: '块内无 ' + x }));
        }
      } else {
        blockIdx = nb;
        push(steps, [5], '目标 ' + x + ' 比所有块的最大值都大（最大块值 = ' + idx[nb - 1].max + '），不可能存在于表中。',
          snap({ msg: '目标超出最后一块范围' }));
      }
      return steps;
    },
    render: function (kr, s) {
      if (!s || s.empty) {
        kr.html('__e', S.text(500, 280, (s && s.msg) || '分块查找：输入有序表与目标值后点击「开始查找」', 'vs'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 26, '分块查找（索引顺序查找）', 'vt'));
      kr.html('__s', S.text(500, 50, s.msg || '', 'vs'));
      var nb = s.idx.length, i;
      var bw = 150, bg = 20, btot = nb * bw + (nb - 1) * bg, bx0 = (1000 - btot) / 2;
      kr.html('__il', S.textL(60, 120, '索引表', 'vs'));
      for (i = 0; i < nb; i++) {
        var e = s.idx[i];
        var active = (i === s.blockIdx) ? ' active' : '';
        kr.g('ib' + i, 'translate(' + (bx0 + i * (bw + bg) + bw / 2) + ',120)', 'k',
          '<rect class="cell' + active + '" x="' + (-bw / 2) + '" y="-18" width="' + bw + '" height="36" rx="4"/>' +
          S.text(0, -5, '块' + i + ' ≤ ' + e.max, 'cell-txt') + S.text(0, 12, '下标 ' + e.lo + '…' + e.hi, 'idx-txt'));
      }
      var n = s.n, cw = Math.min(56, Math.floor((1000 - 120) / n)), gap = 8;
      var tot = n * cw + (n - 1) * gap, x0 = (1000 - tot) / 2, y = 270;
      for (i = 0; i < n; i++) {
        kr.g('d' + i, 'translate(' + (x0 + i * (cw + gap) + cw / 2) + ',' + y + ')', 'k',
          '<rect class="cell ' + (s.cls[i] || '') + '" x="' + (-cw / 2) + '" y="-24" width="' + cw + '" height="48" rx="4"/>' +
          S.text(0, 0, s.arr[i], 'cell-txt') + S.text(0, 40, i, 'idx-txt'));
      }
      kr.end();
    }
  });

})();
