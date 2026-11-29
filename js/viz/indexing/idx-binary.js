/* ============================================================
   索引结构 · 折半查找（二分查找）（idx-binary）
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
    id: 'idx-binary', name: '折半查找（二分查找）', category: '索引结构',
    desc: '在有序数组上每次取中间元素与目标比较：相等即命中；目标更小舍去右半段，更大舍去左半段，把范围每次缩小一半。时间 O(log n)，空间 O(1)，是有序顺序表的标准查找算法。',
    code: [
      'binarySearch(a, x):',
      '  lo = 0; hi = a.length - 1',
      '  while lo <= hi:',
      '    mid = floor((lo + hi) / 2)',
      '    if a[mid] == x: return mid         // 命中',
      '    else if a[mid] < x: lo = mid + 1   // 目标在右半段',
      '    else: hi = mid - 1                  // 目标在左半段',
      '  return -1                             // 区间空，未找到'
    ],
    viewBox: '0 0 1000 460',
    inputs: [
      { key: 'arr', label: '有序数组', def: '3,12,24,35,47,58,69,88,99', hint: '必须升序，逗号分隔' },
      { key: 'target', label: '目标值', def: '47', hint: '整数' }
    ],
    actions: [{ key: 'search', label: '开始查找', primary: true }],
    samples: [
      { label: '示例：命中中间偏右', values: { arr: '3,12,24,35,47,58,69,88,99', target: '47' } },
      { label: '示例：查找失败', values: { arr: '3,12,24,35,47,58,69,88,99', target: '50' } }
    ],
    random: function () {
      var n = DSV.ri(7, 10), a = [], cur = DSV.ri(1, 9);
      for (var i = 0; i < n; i++) { cur += DSV.ri(3, 12); a.push(cur); }
      var t = Math.random() < 0.6 ? a[DSV.ri(0, a.length - 1)] : cur + DSV.ri(5, 20);
      return { arr: a.join(','), target: String(t) };
    },
    run: function (v) {
      var a = DSV.nums(v.arr, 12), x = parseInt(v.target, 10), steps = [];
      if (!a.length || !isFinite(x)) {
        return [{ code: [1], desc: '输入无效：请先填写一个升序数组（如 3,12,24,35）与整数目标值。',
          snap: { empty: true, msg: '请输入非空升序数组与目标值' } }];
      }
      var n = a.length, lo = 0, hi = n - 1, mid = -1, found = -1;
      function mkCls() {
        var c = [];
        for (var i = 0; i < n; i++) {
          if (found >= 0 && i === found) { c.push('done'); }
          else if (i < lo || i > hi) { c.push('dead'); }
          else if (i === mid) { c.push('compare'); }
          else { c.push(''); }
        }
        return c;
      }
      function snap(o) {
        o = o || {};
        return { arr: a.slice(), n: n, lo: lo, hi: hi, mid: mid, found: found, cls: mkCls(), msg: o.msg || '' };
      }
      push(steps, [1, 2], '初始：lo = 0（左端），hi = ' + (n - 1) + '（右端），在整个数组 [' + a.join(', ') + '] 中查找目标 ' + x + '。',
        snap({ msg: '查找范围：全部 ' + n + ' 个元素' }));
      var guard = 0;
      while (lo <= hi && guard++ < 40) {
        mid = Math.floor((lo + hi) / 2);
        push(steps, [3, 4], '取中点 mid = (' + lo + '+' + hi + ')/2 = ' + mid + '，比较 a[' + mid + '] = ' + a[mid] + ' 与目标 ' + x + '。',
          snap({ msg: '比较 a[' + mid + ']=' + a[mid] + ' 与 ' + x }));
        if (a[mid] === x) {
          found = mid;
          push(steps, [5], 'a[' + mid + '] = ' + a[mid] + ' == 目标 ' + x + '：命中！共经过 ' + guard + ' 次比较，长度 ' + n + ' 的表只需 O(log₂' + n + ') 次左右。',
            snap({ msg: '查找成功：a[' + found + '] = ' + x }));
          break;
        } else if (a[mid] < x) {
          push(steps, [6], 'a[' + mid + '] = ' + a[mid] + ' < ' + x + '：目标在右半段，舍去左半段，令 lo = mid + 1 = ' + (mid + 1) + '。',
            snap({ msg: 'lo ← ' + (mid + 1) }));
          lo = mid + 1;
        } else {
          push(steps, [7], 'a[' + mid + '] = ' + a[mid] + ' > ' + x + '：目标在左半段，舍去右半段，令 hi = mid - 1 = ' + (mid - 1) + '。',
            snap({ msg: 'hi ← ' + (mid - 1) }));
          hi = mid - 1;
        }
      }
      if (found < 0) {
        mid = -1;
        push(steps, [8], 'lo = ' + lo + ' > hi = ' + hi + '：查找区间为空，数组中不存在 ' + x + '，查找失败。',
          snap({ msg: '数组中不存在 ' + x }));
      }
      return steps;
    },
    render: function (kr, s) {
      if (!s || s.empty) {
        kr.html('__e', S.text(500, 280, (s && s.msg) || '折半查找：输入升序数组与目标值后点击「开始查找」', 'vs'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 30, '折半查找（二分查找）', 'vt'));
      kr.html('__s', S.text(500, 56, s.msg || '', 'vs'));
      var n = s.n, cw = Math.min(64, Math.floor((1000 - 160) / n)), gap = 10;
      var total = n * cw + (n - 1) * gap, x0 = (1000 - total) / 2, y = 230;
      function cx(i) { return x0 + i * (cw + gap) + cw / 2; }
      for (var i = 0; i < n; i++) {
        kr.g('c' + i, 'translate(' + cx(i) + ',' + y + ')', 'k',
          '<rect class="cell ' + (s.cls[i] || '') + '" x="' + (-cw / 2) + '" y="-26" width="' + cw + '" height="52" rx="4"/>' +
          S.text(0, 0, s.arr[i], 'cell-txt') + S.text(0, 44, i, 'idx-txt'));
      }
      var marks = [[s.lo, 'lo', false], [s.mid, 'mid', true], [s.hi, 'hi', false]];
      for (var m = 0; m < marks.length; m++) {
        var mi = marks[m][0];
        if (mi < 0 || mi >= n) { continue; }
        kr.g('p_' + marks[m][1], 'translate(' + cx(mi) + ',' + (y - 56 - m * 24) + ')', 'k',
          S.text(0, 0, '▼ ' + marks[m][1], 'ptr' + (marks[m][2] ? ' ptr-t' : '')));
      }
      kr.end();
    }
  });

})();
