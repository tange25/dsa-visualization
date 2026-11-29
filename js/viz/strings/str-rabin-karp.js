/* ============================================================
   字符串算法 · Rabin-Karp 滚动哈希（str-rabin-karp）
   自原 js/viz-strings.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.strings;
  var push = H.push, rep = H.rep, drawChars = H.drawChars, drawRow = H.drawRow;

  DSV.register({
    id: 'str-rabin-karp', name: 'Rabin-Karp 滚动哈希', category: '字符串算法',
    desc: '用滚动哈希把模式串与每个窗口的哈希值做 O(1) 比较：哈希相同再逐字符确认防碰撞。窗口滑动时老哈希去头加尾一次算出，平均 O(n+m)，最坏 O(n·m)。',
    code: [
      '// 字符编码：A=1, ..., Z=26；B=26, M=97',
      'hashOf(s):  h = 0',
      '  for c in s: h = (h*B + code(c)) mod M',
      'rabinKarp(T, P):',
      '  hP = hashOf(P);  hT = hashOf(T[0..m-1])',
      '  for i = 0 to n-m:',
      '    if hT == hP:                     // 哈希相等',
      '      逐字符确认 T[i..i+m-1] 与 P   // 防碰撞',
      '    if i < n-m:                      // 滚动窗口',
      '      hT = ((hT - code(T[i])*pow) * B + code(T[i+m])) mod M'
    ],
    inputs: [
      { key: 'text', label: '文本串 T', def: 'ABABCABAB', hint: '长度不超过 30' },
      { key: 'pat', label: '模式串 P', def: 'ABAB', hint: '长度不超过 10' }
    ],
    actions: [{ key: 'run', label: '开始匹配', primary: true }],
    samples: [
      { label: '示例：多次匹配', values: { text: 'ABABCABAB', pat: 'ABAB' } },
      { label: '示例：无匹配', values: { text: 'AAAAABBBBB', pat: 'ABC' } }
    ],
    random: function () {
      var A = 'ABC', n = DSV.ri(14, 20), t = '';
      for (var i = 0; i < n; i++) { t += A.charAt(DSV.ri(0, 2)); }
      var k = DSV.ri(2, Math.max(3, n - 6)), m = DSV.ri(3, 4);
      return { text: t, pat: t.substr(k, m) };
    },
    run: function (v) {
      var T = String(v.text == null ? '' : v.text).replace(/\s+/g, '').toUpperCase().slice(0, 30);
      var P = String(v.pat == null ? '' : v.pat).replace(/\s+/g, '').toUpperCase().slice(0, 10);
      var n = T.length, m = P.length, steps = [];
      if (!n || !m || m > n) {
        return [{ code: [1], desc: '输入无效：文本与模式都必须非空，且模式不超过文本长度。',
          snap: { msg: '请输入非空文本 T 与模式 P（T≤30, P≤10）', warn: true } }];
      }
      var B = 26, M = 97;
      function code(c) { return c.charCodeAt(0) - 64; }
      function hstr(s) { var h = 0; for (var i = 0; i < s.length; i++) { h = (h * B + code(s.charAt(i))) % M; } return h; }
      var pow = 1, q;
      for (q = 0; q < m - 1; q++) { pow = (pow * B) % M; }
      var hP = hstr(P);
      function mkClsT(win) {
        var c = rep(n);
        for (var i = 0; i < n; i++) { c[i] = (win != null && i >= win && i < win + m) ? '' : 'dim'; }
        return c;
      }
      var winHashes = rep(n - m + 1, ''), matches = [];
      function snap(o) {
        o = o || {};
        return { text: T, pat: P, tcls: o.tcls || rep(n), pcls: rep(m), win: o.win == null ? -1 : o.win,
          winHashes: winHashes.slice(), hPat: hP, matches: matches.slice(), msg: o.msg || '', warn: !!o.warn };
      }
      push(steps, [1], '约定：字符编码 A=1…Z=26，底数 B=' + B + '，模数 M=' + M + '（取小模数便于手算）。模式串 P = “' + P + '”，长度 m=' + m + '。',
        snap({ msg: '编码与参数就绪' }));
      push(steps, [2], '先算模式串哈希 hP = ' + hP + '（对 P = “' + P + '” 逐位 (h×26+code) mod 97）。',
        snap({ msg: 'hP = ' + hP }));
      var hT = hstr(T.slice(0, m));
      winHashes[0] = hT;
      push(steps, [4], '第一个窗口 T[0…' + (m - 1) + '] = “' + T.slice(0, m) + '” 的哈希 hT = ' + hT + '。',
        snap({ win: 0, tcls: mkClsT(0), msg: '初始窗口哈希 = ' + hT }));
      var i, guard = 0;
      for (i = 0; i <= n - m && guard++ < 60; i++) {
        if (hT === hP) {
          var ok = true, j;
          for (j = 0; j < m; j++) { if (T.charAt(i + j) !== P.charAt(j)) { ok = false; break; } }
          if (ok) {
            matches.push(i);
            var cOk = rep(n);
            for (j = i; j < i + m; j++) { cOk[j] = 'done'; }
            push(steps, [5, 6], '窗口 i=' + i + '：hT=' + hT + ' == hP=' + hP + '，逐字符确认全部相同 → 在位置 ' + i + ' 匹配成功！',
              snap({ win: i, tcls: cOk, msg: '位置 ' + i + ' 匹配成功' }));
          } else {
            push(steps, [6], '窗口 i=' + i + '：hT=' + hT + ' == hP=' + hP + '，但逐字符确认发现不同 → 哈希碰撞，跳过。',
              snap({ win: i, tcls: mkClsT(i), msg: '哈希碰撞，跳过' }));
          }
        } else {
          push(steps, [5], '窗口 i=' + i + '：hT=' + hT + ' ≠ hP=' + hP + '，窗口内不可能匹配，直接滑走。',
            snap({ win: i, tcls: mkClsT(i), msg: 'hT=' + hT + ' ≠ hP=' + hP }));
        }
        if (i < n - m) {
          var old = code(T.charAt(i)), neu = code(T.charAt(i + m));
          hT = ((hT - old * pow) * B + neu) % M;
          if (hT < 0) { hT += M; }
          winHashes[i + 1] = hT;
          push(steps, [7], '滚动到下一窗口：去掉左端 T[' + i + ']=“' + T.charAt(i) + '”（贡献 ' + old + '×' + pow + '），加入右端 T[' + (i + m) + ']=“' + T.charAt(i + m) + '”（贡献 ' + neu + '），新 hT = ' + hT + '。',
            snap({ win: i + 1, tcls: mkClsT(i + 1), msg: '滚动后 hT = ' + hT }));
        }
      }
      push(steps, [4], '扫描结束：' + (matches.length ? '共在位置 ' + matches.join('、') + ' 匹配到模式串。' : '文本中未出现模式串。'),
        snap({ win: -1, tcls: rep(n), msg: matches.length ? '完成：' + matches.length + ' 处匹配' : '完成：未匹配' }));
      return steps;
    },
    render: function (kr, s) {
      if (!s || !s.text) {
        kr.html('__e', S.text(500, 280, (s && s.msg) || 'Rabin-Karp：输入文本与模式后点击「开始匹配」', 'vs'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 26, 'Rabin-Karp 滚动哈希（B=26, M=97）', 'vt'));
      kr.html('__s', S.text(500, 50, s.msg || '', 'vs'));
      drawChars(kr, 't', s.text.split(''), 180, { label: '文本串 T（高亮 = 当前窗口）', cls: s.tcls });
      drawChars(kr, 'p', s.pat.split(''), 270, { label: '模式串 P，hP=' + s.hPat, cls: s.pcls });
      var items = s.winHashes.map(function (h, i) {
        return { top: String(i), sub: h === '' ? '·' : 'h=' + h, cls: (s.win === i) ? 'active' : '' };
      });
      var cw = Math.min(58, Math.floor((1000 - 120) / Math.max(1, items.length)));
      drawRow(kr, 'wh', '各窗口哈希（上行 = 窗口起点 i，下行 = 该窗口 hT）', items, 390, { cw: cw });
      if (s.matches.length) { kr.html('__mm', S.text(500, 470, '已匹配位置：' + s.matches.join('、'), 'vs')); }
      kr.end();
    }
  });

})();
