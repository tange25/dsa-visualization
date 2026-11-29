/* ============================================================
   字符串算法 · 后缀数组（倍增法）（str-suffix-array）
   自原 js/viz-strings.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.strings;
  var push = H.push, rep = H.rep, drawRow = H.drawRow;

  DSV.register({
    id: 'str-suffix-array', name: '后缀数组（倍增法）', category: '字符串算法',
    desc: '倍增法：先用单字符给后缀排名，再用二元组 (rank[i], rank[i+k]) 作为长度 2k 前缀的比较键重排重编号，k 逐轮翻倍直到所有排名唯一。每轮 O(n log n)、共 O(log n) 轮；最后 Kasai 在 O(n) 内求相邻后缀 LCP。',
    code: [
      '// 第 0 轮：按单字符给后缀排名',
      'rank[i] = s[i] 的字符序',
      'k = 1',
      'while 排名未全部唯一:',
      '  key[i] = (rank[i], i+k<n ? rank[i+k] : -1)',
      '  按 key 对所有后缀排序',
      '  重新编号 rank（相同 key 同号）',
      '  k *= 2',
      'SA = 按 rank 排好的后缀起点列表',
      'LCP = Kasai 算法：相邻后缀最长公共前缀'
    ],
    inputs: [{ key: 's', label: '字符串', def: 'banana', hint: '长度不超过 10' }],
    actions: [{ key: 'run', label: '开始计算', primary: true }],
    samples: [
      { label: '示例：banana', values: { s: 'banana' } },
      { label: '示例：abracadabra', values: { s: 'abracadabra' } }
    ],
    random: function () {
      var A = 'ab', n = DSV.ri(5, 8), t = '';
      for (var i = 0; i < n; i++) { t += A.charAt(DSV.ri(0, 1)); }
      return { s: t };
    },
    run: function (v) {
      var s = String(v.s == null ? '' : v.s).replace(/\s+/g, '').toLowerCase().slice(0, 10);
      var steps = [];
      if (!s.length) {
        return [{ code: [1], desc: '请输入非空字符串。', snap: { msg: '请输入字符串', warn: true } }];
      }
      var n = s.length, i;
      var chars = [];
      for (i = 0; i < n; i++) { if (chars.indexOf(s.charAt(i)) < 0) { chars.push(s.charAt(i)); } }
      chars.sort();
      var rank = [];
      for (i = 0; i < n; i++) { rank.push(chars.indexOf(s.charAt(i))); }
      function snap(o) {
        o = o || {};
        var rk = o.rank || rank;
        var items = [];
        for (var j = 0; j < n; j++) { items.push({ top: s.charAt(j), sub: 'r' + rk[j], cls: '' }); }
        return { s: s, items: items, sa: o.sa || [], lcp: o.lcp || [], msg: o.msg || '', warn: !!o.warn };
      }
      push(steps, [1, 2], '第 0 轮：按单字符给每个位置的首字符排名。出现过的字符按字典序为 ' + chars.join('、') + '，于是 rank = [' + rank.join(', ') + ']。',
        snap({ msg: '第 0 轮：rank = [' + rank.join(', ') + ']' }));
      var k = 1, round = 1;
      while (round < 6) {
        var idx = [];
        for (i = 0; i < n; i++) { idx.push(i); }
        idx.sort(function (a, b) {
          var ka0 = rank[a], ka1 = a + k < n ? rank[a + k] : -1;
          var kb0 = rank[b], kb1 = b + k < n ? rank[b + k] : -1;
          if (ka0 !== kb0) { return ka0 - kb0; }
          return ka1 - kb1;
        });
        var newRank = rep(n, 0), cur = 0;
        newRank[idx[0]] = 0;
        for (i = 1; i < n; i++) {
          var pa = idx[i - 1], pb = idx[i];
          var same = (rank[pa] === rank[pb]) && ((pa + k < n ? rank[pa + k] : -1) === (pb + k < n ? rank[pb + k] : -1));
          if (!same) { cur++; }
          newRank[pb] = cur;
        }
        var orderTxt = idx.map(function (i2) { return s.slice(i2); }).join(' < ');
        push(steps, [4, 5, 6], '第 ' + round + ' 轮（k=' + k + '）：用二元组 (rank[i], rank[i+' + k + ']) 作为长度 ' + (2 * k) + ' 前缀的比较键，排序后后缀顺序为：' + orderTxt + '。重新编号得新 rank = [' + newRank.join(', ') + ']。',
          snap({ rank: newRank, msg: '第 ' + round + ' 轮：k=' + k + '，rank = [' + newRank.join(', ') + ']' }));
        rank = newRank;
        var allUniq = true;
        for (var ra = 0; ra < n && allUniq; ra++) {
          for (var rb = ra + 1; rb < n; rb++) { if (rank[ra] === rank[rb]) { allUniq = false; break; } }
        }
        if (allUniq) { break; }
        k *= 2; round++;
      }
      var sa = [];
      for (i = 0; i < n; i++) { sa.push(i); }
      sa.sort(function (a, b) { return rank[a] - rank[b]; });
      push(steps, [7], '排名已全部唯一，后缀数组 SA = [' + sa.join(', ') + ']，即后缀按字典序排列的起点：' + sa.map(function (i2) { return s.slice(i2); }).join(' < ') + '。',
        snap({ sa: sa, msg: 'SA = [' + sa.join(', ') + ']' }));
      var lcp = rep(n - 1, 0), h = 0, pos = rep(n, 0);
      for (i = 0; i < n; i++) { pos[sa[i]] = i; }
      for (i = 0; i < n; i++) {
        if (pos[i] > 0) {
          var j = sa[pos[i] - 1];
          while (i + h < n && j + h < n && s.charAt(i + h) === s.charAt(j + h)) { h++; }
          lcp[pos[i] - 1] = h;
          if (h > 0) { h--; }
        } else { h = 0; }
      }
      push(steps, [8], '用 Kasai 算法求相邻后缀的最长公共前缀 LCP = [' + lcp.join(', ') + ']（O(n)）。后缀数组演示完成。',
        snap({ sa: sa, lcp: lcp, msg: 'LCP = [' + lcp.join(', ') + ']' }));
      return steps;
    },
    render: function (kr, s) {
      if (!s || !s.s) {
        kr.html('__e', S.text(500, 280, (s && s.msg) || '后缀数组：输入字符串后点击「开始计算」', 'vs'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 26, '后缀数组（倍增法）', 'vt'));
      kr.html('__s', S.text(500, 50, s.msg || '', 'vs'));
      drawRow(kr, 'rk', '每个位置 i 的字符与当前 rank（上行=字符，下行=rank 值）', s.items, 180, { cw: 60 });
      if (s.sa.length) {
        kr.html('__sa', S.text(500, 300, 'SA 后缀字典序：' + s.sa.map(function (i) { return s.s.slice(i); }).join('  <  '), 'vs'));
      }
      if (s.lcp.length) {
        kr.html('__lcp', S.text(500, 340, 'LCP 相邻公共前缀长度：[' + s.lcp.join(', ') + ']', 'vs'));
      }
      kr.end();
    }
  });

})();
