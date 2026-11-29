/* ============================================================
   字符串算法 · Manacher 最长回文子串（str-manacher）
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
    id: 'str-manacher', name: 'Manacher 最长回文子串', category: '字符串算法',
    desc: '把串用 # 分隔成 t 以统一奇偶长度，维护最右回文边界 r 与中心 c：i 在 r 内时利用对称性 P[i]=min(r-i,P[2c-i]) 直接初始化再扩展。一次扫描 O(n) 求出所有回文半径。',
    code: [
      't = "#" + s.join("#") + "#"',
      'c = 0; r = 0',
      'for i = 0 to t.length-1:',
      '  mir = 2*c - i',
      '  if i < r: P[i] = min(r-i, P[mir])',
      '  while t[i-1-P[i]] == t[i+1+P[i]]: P[i]++',
      '  if i+P[i] > r: c = i; r = i+P[i]',
      'answer = max(P[i])'
    ],
    inputs: [{ key: 's', label: '字符串', def: 'ABCCBAXY', hint: '长度不超过 12' }],
    actions: [{ key: 'run', label: '开始计算', primary: true }],
    samples: [
      { label: '示例：偶回文', values: { s: 'ABCCBAXY' } },
      { label: '示例：奇回文', values: { s: 'ABACDFDCA' } }
    ],
    random: function () {
      var A = 'ABC', n = DSV.ri(6, 9), t = '';
      for (var i = 0; i < n; i++) { t += A.charAt(DSV.ri(0, 2)); }
      return { s: t };
    },
    run: function (v) {
      var s = String(v.s == null ? '' : v.s).replace(/\s+/g, '').toUpperCase().slice(0, 12);
      var steps = [];
      if (!s.length) {
        return [{ code: [1], desc: '请输入非空字符串。', snap: { msg: '请输入字符串', warn: true } }];
      }
      var t = '#' + s.split('').join('#') + '#';
      var m = t.length, P = rep(m, 0);
      var c = 0, r = 0, bestC = 0, bestR = 0;
      function snap(o) {
        o = o || {};
        var items = [];
        for (var i = 0; i < m; i++) {
          items.push({ top: t.charAt(i), sub: String(P[i]), cls: (o.hl && o.hl[i]) || '' });
        }
        return { t: t, items: items, c: o.c == null ? -1 : o.c, r: o.r == null ? -1 : o.r, msg: o.msg || '', warn: !!o.warn };
      }
      push(steps, [1], '变换串 t = “' + t + '”（原串每个字符之间插入 #，奇偶长度就统一了），长度 ' + m + '。P[i] 记录以 i 为中心的回文半径。',
        snap({ msg: '变换完成' }));
      for (var i = 0; i < m; i++) {
        var mir = 2 * c - i;
        if (i < r) {
          P[i] = Math.min(r - i, P[mir]);
          (function (ii, mi) {
            var h = {}; h[ii] = 'compare'; h[mi] = 'compare';
            push(steps, [4], 'i=' + ii + ' 在右边界 r=' + r + ' 之内：利用对称性，镜像点 mir=' + mi + ' 的半径 P[mir]=' + P[mi] + '，直接令 P[' + ii + '] = min(r-i=' + (r - ii) + ', P[mir]=' + P[mi] + ') = ' + P[ii] + '（省掉重复比较）。',
              snap({ c: c, r: r, hl: h, msg: '利用对称性初始化 P[' + ii + ']=' + P[ii] }));
          })(i, mir);
        } else {
          (function (ii) {
            var h = {}; h[ii] = 'active';
            push(steps, [3], 'i=' + ii + ' 已在 r=' + r + ' 之外，没有对称信息可用，P[' + ii + '] 从 0 开始扩展。',
              snap({ c: c, r: r, hl: h, msg: '从 0 开始扩展' }));
          })(i);
        }
        var guard = 0;
        while (i - 1 - P[i] >= 0 && i + 1 + P[i] < m && t.charAt(i - 1 - P[i]) === t.charAt(i + 1 + P[i]) && guard++ < 30) {
          P[i]++;
          (function (ii) {
            var h = {};
            for (var k = ii - P[ii]; k <= ii + P[ii]; k++) { h[k] = 'path'; }
            h[ii] = 'active';
            push(steps, [5], '向外扩展：t[' + (ii - P[ii]) + '] 与 t[' + (ii + P[ii]) + '] 都是 “' + t.charAt(ii - P[ii]) + '”，半径 P[' + ii + '] 扩大到 ' + P[ii] + '。',
              snap({ c: c, r: r, hl: h, msg: 'P[' + ii + ']=' + P[ii] }));
          })(i);
        }
        if (i + P[i] > r) {
          c = i; r = i + P[i];
          (function (ii) {
            var h = {}; h[ii] = 'done';
            push(steps, [6], 'i+P[i]=' + r + ' 超过旧右边界：更新中心 c=' + c + '、右边界 r=' + r + '。',
              snap({ c: c, r: r, hl: h, msg: '更新 c=' + c + ', r=' + r }));
          })(i);
        }
        if (P[i] > bestR) { bestR = P[i]; bestC = i; }
      }
      var pal = '';
      for (var k = bestC - bestR + 1; k <= bestC + bestR - 1; k += 2) { pal += t.charAt(k); }
      (function () {
        var h = {};
        for (var k2 = bestC - bestR; k2 <= bestC + bestR; k2++) { h[k2] = 'path'; }
        push(steps, [7], '扫描结束：最长回文半径 P=' + bestR + '，对应最长回文子串 “' + pal + '”，长度 ' + bestR + '。Manacher 全程 O(n)。',
          snap({ c: bestC, r: bestC + bestR, hl: h, msg: '最长回文 = “' + pal + '”' }));
      })();
      return steps;
    },
    render: function (kr, s) {
      if (!s || !s.t) {
        kr.html('__e', S.text(500, 280, (s && s.msg) || 'Manacher：输入字符串后点击「开始计算」', 'vs'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 26, 'Manacher 最长回文子串', 'vt'));
      kr.html('__s', S.text(500, 50, s.msg || '', 'vs'));
      var m = s.items.length;
      var cw = Math.min(44, Math.floor((1000 - 100) / m));
      drawRow(kr, 'row', '变换串 t（上行字符，下行 = 回文半径 P[i]）', s.items, 220, { cw: cw });
      var total = m * cw + (m - 1) * 6, x0 = (1000 - total) / 2;
      function cx(i) { return x0 + i * (cw + 6) + cw / 2; }
      if (s.c >= 0) { kr.g('__c', 'translate(' + cx(s.c) + ',150)', 'k', S.text(0, 0, '▼ c', 'ptr ptr-t')); }
      if (s.r >= 0) { kr.g('__r', 'translate(' + cx(s.r) + ',150)', 'k', S.text(0, 0, '▼ r', 'ptr')); }
      kr.end();
    }
  });

})();
