/* ============================================================
   字符串算法 · Boyer-Moore 字符串匹配（boyer-moore）
   自原 js/viz-strings.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.strings;
  var push = H.push, rep = H.rep, drawChars = H.drawChars, drawRow = H.drawRow, ptr = H.ptr,
      frame = H.frame, cut = H.cut;

  DSV.register({
    id: 'boyer-moore', name: 'Boyer-Moore 字符串匹配', category: '字符串算法',
    desc: '从右往左比较模式串，失配时利用「坏字符规则」一次性右移多格：坏字符 c 在 P 中最后出现位置为 k，则右移 max(1, j-k)。预处理 O(m+|Σ|)，匹配平均 O(n/m)，最坏 O(n·m)。',
    viewBox: '0 0 1000 560',
    code: [
      'boyerMoore(T, P):',
      '  n = T.length; m = P.length',
      '  last[c] = c 在 P 中最后出现的下标；不在 P 中记 -1',
      '  s = 0                              // P 相对 T 的偏移量',
      '  while s <= n - m:',
      '    j = m - 1                        // 从右往左比较',
      '    while j >= 0 and P[j] == T[s+j]: j--',
      '    if j < 0:',
      '      报告匹配位置 s; s = s + 1',
      '    else:                            // 失配',
      '      c = T[s+j]                     // 坏字符',
      '      k = last[c]',
      '      s = s + max(1, j - k)          // 坏字符规则右移',
      '  return 所有匹配位置'
    ],
    inputs: [
      { key: 'text', label: '文本串 T', def: 'ABABDABACDABABC', hint: '长度不超过 40' },
      { key: 'pat', label: '模式串 P', def: 'ABABC', hint: '长度不超过 12' }
    ],
    actions: [{ key: 'run', label: '开始匹配', primary: true }],
    samples: [
      { label: '示例：经典样例', values: { text: 'ABABDABACDABABC', pat: 'ABABC' } },
      { label: '示例：坏字符不在 P 中', values: { text: 'BBCABCDABABCDABCDABDE', pat: 'ABCDABD' } },
      { label: '示例：多次匹配', values: { text: 'AAABAAABAAAB', pat: 'AAAB' } }
    ],
    random: function () {
      var A = 'ABCD', n = DSV.ri(18, 26), t = '';
      for (var i = 0; i < n; i++) { t += A.charAt(DSV.ri(0, A.length - 1)); }
      var k = DSV.ri(4, Math.max(4, n - 6)), m = DSV.ri(3, 5);
      return { text: t, pat: t.substr(k, m) };
    },
    run: function (v) {
      var T = String(v.text == null ? '' : v.text).replace(/\s+/g, '').slice(0, 40);
      var P = String(v.pat == null ? '' : v.pat).replace(/\s+/g, '').slice(0, 12);
      var n = T.length, m = P.length;
      if (!n || !m) {
        return [{ code: [0], desc: '输入无效：文本串与模式串都必须非空（且模式串不能比文本串长）。',
          snap: { msg: '请输入非空的文本串 T 与模式串 P（T 长度 ≤ 40，P 长度 ≤ 12）。', warn: true } }];
      }
      if (m > n) {
        return [{ code: [0], desc: '输入无效：模式串长度 ' + m + ' 大于文本串长度 ' + n + '，不可能匹配。',
          snap: { msg: '模式串比文本串长，无法匹配，请重新输入。', warn: true } }];
      }

      var st = [], last = {}, order = [], j, i;
      var tcls = rep(n), pcls = rep(m), matches = [], s = 0;

      function sn(o) {
        o = o || {};
        return {
          text: T, pat: P, s: s, j: o.j == null ? -1 : o.j,
          tcls: tcls.slice(), pcls: pcls.slice(),
          last: DSV.clone(last), order: order.slice(), hc: o.hc || '',
          matches: matches.slice(), info: o.info || '', msg: o.msg || '', found: !!o.found
        };
      }
      function reset() { tcls = rep(n); pcls = rep(m); }

      push(st, [0, 1], '开始 Boyer-Moore 匹配：文本串 T 长度 n = ' + n + '，模式串 P 长度 m = ' + m + '。',
        sn({ info: '第一步先构造坏字符位移表', msg: '初始化' }));

      /* --- 构造坏字符表 --- */
      for (j = 0; j < m; j++) {
        if (order.indexOf(P.charAt(j)) < 0) { order.push(P.charAt(j)); }
      }
      order.sort();
      push(st, [2], '构造坏字符表：先把 P 中出现过的字符列出来，初始时 last 全部记为 -1（表示不在 P 中）。',
        sn({ info: 'P 中的字符：' + order.join(' '), msg: '构造坏字符表' }));
      for (j = 0; j < m; j++) {
        var c = P.charAt(j);
        var old = last[c] == null ? -1 : last[c];
        last[c] = j;
        push(st, [2], '扫描 P[' + j + '] = “' + c + '”，更新 last[“' + c + '”] = ' + j +
          (old >= 0 ? '（覆盖原来的 ' + old + '，因为要取最后出现的位置）' : '（首次出现）'),
          sn({ hc: c, info: 'last[“' + c + '”] = ' + j, msg: '构造坏字符表：扫描 P[' + j + ']' }));
      }
      var tabTxt = order.map(function (c2) { return c2 + '→' + last[c2]; }).join('，');
      push(st, [2], '坏字符表构造完成：' + tabTxt + '。不在表中的字符一律记 -1。',
        sn({ info: '坏字符表：' + tabTxt, msg: '坏字符表完成，开始匹配' }));

      /* --- 匹配 --- */
      var guard = 0;
      while (s <= n - m && guard++ < 120) {
        reset();
        for (i = 0; i < m; i++) { pcls[i] = 'dim'; }
        for (i = s; i < s + m; i++) { tcls[i] = 'dim'; }
        push(st, [4], '检查循环条件：剩余长度 n - s = ' + (n - s) + ' ≥ m = ' + m + '，还可以把 P 放进窗口 T[' + s + '…' + (s + m - 1) + ']。',
          sn({ j: m - 1, info: 's = ' + s + '，剩余 ' + (n - s) + ' 个字符', msg: '窗口 T[' + s + '…' + (s + m - 1) + ']' }));
        push(st, [5], '对齐：s = ' + s + '，令 j = m-1 = ' + (m - 1) + '，从 P 的最右端开始往左比较。',
          sn({ j: m - 1, info: 's = ' + s + '，j = ' + (m - 1) + '，i = s + j = ' + (s + m - 1), msg: '对齐 s = ' + s }));

        j = m - 1;
        while (j >= 0 && P.charAt(j) === T.charAt(s + j)) {
          tcls[s + j] = 'compare'; pcls[j] = 'compare';
          push(st, [6], '比较 P[' + j + ']=“' + P.charAt(j) + '” 与 T[' + (s + j) + ']=“' + T.charAt(s + j) + '”：相同。',
            sn({ j: j, info: 's = ' + s + '，j = ' + j + '，i = s + j = ' + (s + j), msg: '第 ' + (matches.length + 1) + ' 次对齐' }));
          tcls[s + j] = 'done'; pcls[j] = 'done';
          j--;
          push(st, [6], '这一位匹配成功，j 减 1 → ' + j + (j >= 0 ? '，继续比较左边一位。' : '，j < 0 说明 P 的每一位都匹配上了。'),
            sn({ j: j, info: 'j = ' + j, msg: '第 ' + (matches.length + 1) + ' 次对齐' }));
        }

        if (j < 0) {
          matches.push(s);
          for (i = 0; i < m; i++) { tcls[s + i] = 'done'; pcls[i] = 'done'; }
          push(st, [7, 8], 'j < 0：P 的 ' + m + ' 个字符全部匹配成功！在位置 ' + s + ' 找到一次匹配。',
            sn({ j: -1, found: true, info: '匹配位置 s = ' + s, msg: '找到匹配：位置 ' + s }));
          s = s + 1;
          push(st, [8], '为了找出所有匹配，s 只右移 1 位变为 ' + s + '，继续下一轮对齐。',
            sn({ j: -1, info: 's = ' + s, msg: '继续搜索' }));
        } else {
          var bad = T.charAt(s + j);
          tcls[s + j] = 'swap'; pcls[j] = 'swap';
          push(st, [6], '比较 P[' + j + ']=“' + P.charAt(j) + '” 与 T[' + (s + j) + ']=“' + bad + '”：不匹配，坏字符 c = “' + bad + '”。',
            sn({ j: j, info: 's = ' + s + '，j = ' + j + '，i = s + j = ' + (s + j) + '，坏字符 c = “' + bad + '”', msg: '失配：坏字符 “' + bad + '”' }));
          var k = last[bad] == null ? -1 : last[bad];
          push(st, [10, 11], '查坏字符表：字符 “' + bad + '” 在 P 中最后出现的位置 k = ' + k +
            (k < 0 ? '（它根本不在 P 里，记 -1）' : '（即 P[' + k + ']）') + '。',
            sn({ j: j, hc: bad, info: 'k = last[“' + bad + '”] = ' + k, msg: '查表：k = ' + k }));
          var sh = Math.max(1, j - k);
          push(st, [12], '按坏字符规则计算位移：max(1, j - k) = max(1, ' + j + ' - ' + k + ') = ' + sh +
            (sh === 1 ? '（取 1 是为了保证模式串至少右移一格，不会原地打转）' : '') + '。',
            sn({ j: j, hc: bad, info: '位移 ' + sh + ' 格', msg: '应右移 ' + sh + ' 格' }));
          push(st, [12], '把 P 右移 ' + sh + ' 格：s = ' + s + ' → ' + (s + sh) + '，中间那些对齐位置可以安全跳过。',
            sn({ j: j, hc: bad, info: '右移 ' + sh + ' 格：s = ' + s + ' → ' + (s + sh), msg: '右移 ' + sh + ' 格' }));
          s = s + sh;
        }
      }
      reset();
      push(st, [13], '搜索结束（s > n - m）：' + (matches.length
        ? '共找到 ' + matches.length + ' 次匹配，起始位置为 ' + matches.join('、') + '。'
        : '文本串中没有出现模式串。'),
        sn({ info: '匹配结束', msg: matches.length ? '完成：共 ' + matches.length + ' 次匹配' : '完成：未找到匹配' }));
      return st;
    },
    render: function (kr, s) {
      if (!s || !s.text) {
        kr.html('__t', S.text(500, 250, (s && s.msg) || 'Boyer-Moore 字符串匹配：输入文本串与模式串后点击「开始匹配」', s && s.warn ? 'vwarn' : 'vs'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 26, 'Boyer-Moore 坏字符规则', 'vt'));
      kr.html('__t2', S.text(500, 50, 'T = ' + cut(s.text, 40) + '    P = ' + cut(s.pat, 14), 'vs'));

      var T = s.text.split(''), P = s.pat.split(''), n = T.length, m = P.length;
      var cw = Math.min(46, Math.floor((1000 - 80) / Math.max(1, n)));
      var x0 = (1000 - n * cw) / 2;
      var ty = 120, py = 232;

      drawChars(kr, 'T', T, ty, { cw: cw, x0: x0, cls: s.tcls, label: '文本串 T（格子下方为下标 i）', labelY: 84 });
      frame(kr, '__f', x0 + s.s * cw - 3, ty - 26, m * cw + 6, 52);
      drawChars(kr, 'P', P, py, { cw: cw, x0: x0 + s.s * cw, cls: s.pcls, label: '模式串 P（格子下方为下标 j，对齐量 s = ' + s.s + '）', labelY: 196 });

      if (s.j >= 0 && s.j < m) { ptr(kr, '__pj', x0 + s.s * cw + s.j * cw + cw / 2, py + 56, 'j', true); }
      if (s.j >= 0 && s.s + s.j < n) { ptr(kr, '__pi', x0 + (s.s + s.j) * cw + cw / 2, ty + 54, 'i'); }

      /* 坏字符位移表 */
      var chs = s.order.slice();
      if (s.hc && chs.indexOf(s.hc) < 0) { chs.push(s.hc); }
      var items = chs.map(function (c) {
        var v = (s.last && s.last[c] != null) ? s.last[c] : -1;
        return { top: c, sub: v, cls: c === s.hc ? 'active' : (s.found ? 'done' : '') };
      });
      drawRow(kr, 'TB', '坏字符位移表 last[c]：c 在 P 中最后出现的下标（格子上排为字符，下排为下标；不在 P 中记 -1）',
        items, 364, { cw: 52 });

      if (s.info) { kr.html('__i', S.text(500, 425, s.info, 'vs')); }
      kr.html('__m', S.text(500, 458,
        s.msg + (s.matches && s.matches.length ? '（已找到位置：' + s.matches.join('、') + '）' : ''),
        s.found ? 'ptr' : 'vs'));
      kr.end();
    }
  });

})();
