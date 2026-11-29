/* ============================================================
   字符串算法 · KMP 字符串匹配（kmp）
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
    id: 'kmp', name: 'KMP 字符串匹配', category: '字符串算法',
    desc: '先构造模式串的 lps（最长相等前后缀）数组，失配时利用已有信息只回退模式指针 j = lps[j-1]，文本指针 i 永不回退。预处理 O(m)，匹配 O(n+m)。',
    viewBox: '0 0 1000 560',
    code: [
      'buildLps(P):                        // 最长相等前后缀数组',
      '  lps[0] = 0; len = 0; i = 1',
      '  while i < m:',
      '    if P[i] == P[len]:',
      '      len++; lps[i] = len; i++',
      '    else if len > 0:',
      '      len = lps[len-1]              // 回退 len，i 不动',
      '    else:',
      '      lps[i] = 0; i++',
      '  return lps',
      '',
      'kmp(T, P):',
      '  lps = buildLps(P)',
      '  i = 0; j = 0                      // i 指向文本，j 指向模式',
      '  while i < n:',
      '    if T[i] == P[j]:',
      '      i++; j++                      // 匹配，双双前进',
      '      if j == m: 报告匹配位置 i-m; j = lps[j-1]',
      '    else:                           // 失配',
      '      if j > 0: j = lps[j-1]        // 只回退 j，i 绝不回退',
      '      else: i++                     // j 已为 0，只能推进 i',
      '  return 所有匹配位置'
    ],
    inputs: [
      { key: 'text', label: '文本串 T', def: 'ABABDABACDABABC', hint: '长度不超过 40' },
      { key: 'pat', label: '模式串 P', def: 'ABABC', hint: '长度不超过 12' }
    ],
    actions: [{ key: 'run', label: '开始匹配', primary: true }],
    samples: [
      { label: '示例：经典样例', values: { text: 'ABABDABACDABABC', pat: 'ABABC' } },
      { label: '示例：大量回退', values: { text: 'AAAAABAAABA', pat: 'AAAA' } },
      { label: '示例：前缀复用', values: { text: 'ABCABCABD', pat: 'ABCABD' } }
    ],
    random: function () {
      var A = 'AB', n = DSV.ri(16, 24), t = '';
      for (var i = 0; i < n; i++) { t += A.charAt(DSV.ri(0, 1)); }
      var k = DSV.ri(3, Math.max(3, n - 6)), m = DSV.ri(4, 6);
      return { text: t, pat: t.substr(k, m) };
    },
    run: function (v) {
      var T = String(v.text == null ? '' : v.text).replace(/\s+/g, '').slice(0, 40);
      var P = String(v.pat == null ? '' : v.pat).replace(/\s+/g, '').slice(0, 12);
      var n = T.length, m = P.length;
      if (!n || !m) {
        return [{ code: [0], desc: '输入无效：文本串与模式串都必须非空。',
          snap: { msg: '请输入非空的文本串 T 与模式串 P（T 长度 ≤ 40，P 长度 ≤ 12）。', warn: true } }];
      }
      if (m > n) {
        return [{ code: [0], desc: '输入无效：模式串长度 ' + m + ' 大于文本串长度 ' + n + '，不可能匹配。',
          snap: { msg: '模式串比文本串长，无法匹配，请重新输入。', warn: true } }];
      }

      var st = [], lps = [], i, k;
      for (k = 0; k < m; k++) { lps.push(-1); }

      /* ---------- 第一阶段：构造 lps ---------- */
      function snLps(o) {
        o = o || {};
        return {
          phase: 'lps', text: T, pat: P, lps: lps.slice(), i: o.i == null ? -1 : o.i,
          len: o.len == null ? -1 : o.len, pcls: (o.pcls || rep(m)).slice(),
          matches: [], info: o.info || '', msg: o.msg || ''
        };
      }
      function lpsCls(ii, ll, a, b) {
        var c = rep(m);
        if (ii >= 0 && ii < m) { c[ii] = a || 'active'; }
        if (ll >= 0 && ll < m) { c[ll] = b || 'compare'; }
        return c;
      }

      lps[0] = 0;
      push(st, [0, 1], '构造 lps 数组：lps[0] = 0（单个字符没有真前缀与真后缀），len = 0（当前已匹配的前缀长度），i = 1。',
        snLps({ i: 1, len: 0, pcls: lpsCls(1, 0), info: 'lps[0] = 0，len = 0，i = 1', msg: '第一阶段：构造 lps 数组' }));

      var len = 0;
      i = 1;
      var g1 = 0;
      while (i < m && g1++ < 60) {
        push(st, [3], '比较 P[' + i + ']=“' + P.charAt(i) + '” 与 P[' + len + ']=“' + P.charAt(len) + '”：' +
          (P.charAt(i) === P.charAt(len) ? '相等' : '不相等') + '。',
          snLps({ i: i, len: len, pcls: lpsCls(i, len, 'compare', 'compare'), info: 'i = ' + i + '，len = ' + len, msg: '构造 lps[' + i + ']' }));
        if (P.charAt(i) === P.charAt(len)) {
          len++; lps[i] = len;
          push(st, [4], '相等：已匹配前缀长度 len 加 1 变为 ' + len + '，于是 lps[' + i + '] = ' + len + '，i 前进到 ' + (i + 1) + '。',
            snLps({ i: i, len: len - 1, pcls: lpsCls(i, len - 1), info: 'lps[' + i + '] = ' + len, msg: 'lps[' + i + '] = ' + len }));
          i++;
        } else if (len > 0) {
          var nl = lps[len - 1];
          push(st, [6], '不等且 len > 0：不能轻易放弃，把 len 回退到 lps[' + (len - 1) + '] = ' + nl + '（i 保持 ' + i + ' 不动）。',
            snLps({ i: i, len: len, pcls: lpsCls(i, len, 'active', 'swap'), info: 'len 回退：' + len + ' → ' + nl, msg: '回退 len = ' + nl }));
          len = nl;
        } else {
          lps[i] = 0;
          push(st, [8], '不等且 len == 0：前缀已经无法再缩短，lps[' + i + '] = 0，i 前进到 ' + (i + 1) + '。',
            snLps({ i: i, len: 0, pcls: lpsCls(i, -1), info: 'lps[' + i + '] = 0', msg: 'lps[' + i + '] = 0' }));
          i++;
        }
      }
      push(st, [9], 'lps 数组构造完成：[' + lps.join(', ') + ']。lps[j] 表示 P[0..j] 中最长的相等真前缀与真后缀长度。',
        snLps({ i: -1, len: -1, pcls: rep(m), info: 'lps = [' + lps.join(', ') + ']', msg: 'lps 构造完成，开始匹配' }));

      /* ---------- 第二阶段：匹配 ---------- */
      var matches = [], gi = 0, gj = 0;
      function snM(o) {
        o = o || {};
        var tcls = rep(n), pcls = rep(m), al = Math.max(0, gi - Math.min(gj, m));
        for (var q = 0; q < Math.min(gj, m); q++) {
          pcls[q] = 'done';
          if (al + q < n) { tcls[al + q] = 'done'; }
        }
        if (o.found && al + m <= n) {
          for (var q2 = 0; q2 < m; q2++) { tcls[al + q2] = 'done'; pcls[q2] = 'done'; }
        }
        if (gi < n && o.tc) { tcls[gi] = o.tc; }
        if (gj < m && o.pc) { pcls[gj] = o.pc; }
        return {
          phase: 'match', text: T, pat: P, lps: lps.slice(), i: gi, j: gj,
          tcls: tcls, pcls: pcls, matches: matches.slice(),
          info: o.info || '', msg: o.msg || '', found: !!o.found
        };
      }

      push(st, [11, 12, 13], '开始匹配：i = 0（文本指针），j = 0（模式指针）。i 只增不减，这是 KMP 的核心。',
        snM({ tc: 'active', pc: 'active', info: 'i = 0，j = 0', msg: '第二阶段：用 lps 做匹配' }));

      var g2 = 0;
      while (gi < n && g2++ < 200) {
        var same = (gj < m) && (T.charAt(gi) === P.charAt(gj));
        push(st, [15], '比较 T[' + gi + ']=“' + T.charAt(gi) + '” 与 P[' + gj + ']=“' + (gj < m ? P.charAt(gj) : '—') + '”：' +
          (gj >= m ? 'j 已达 m，先处理上一次的完整匹配' : (same ? '相等' : '不相等')) + '。',
          snM({ tc: 'compare', pc: 'compare', info: 'i = ' + gi + '，j = ' + gj, msg: '比较 T[' + gi + '] 与 P[' + gj + ']' }));
        if (same) {
          gi++; gj++;
          push(st, [16], '相等：i 前进到 ' + gi + '，j 前进到 ' + gj + '（两个指针一起右移）。',
            snM({ tc: 'active', pc: 'active', info: 'i = ' + gi + '，j = ' + gj, msg: '匹配成功一位' }));
          if (gj === m) {
            matches.push(gi - m);
            push(st, [17], 'j == m：模式串全部匹配！在位置 ' + (gi - m) + ' 找到一次匹配。',
              snM({ found: true, info: '匹配位置 ' + (gi - m), msg: '找到匹配：位置 ' + (gi - m) }));
            var nj = lps[m - 1];
            push(st, [17], '继续搜索：令 j = lps[' + (m - 1) + '] = ' + nj + '，而 i = ' + gi + ' 保持不变 —— 文本指针 i 绝不回退，这就是 KMP 高效的关键。',
              snM({ info: 'j = ' + nj + '，i = ' + gi + ' 不变', msg: 'j 回退为 ' + nj + '，i 不动' }));
            gj = nj;
          }
        } else {
          if (gj > 0) {
            var nj2 = lps[gj - 1];
            push(st, [19], '失配且 j > 0：P[0..' + (gj - 1) + '] 已经和文本匹配过，其中长度为 ' + nj2 +
              ' 的前缀可以直接复用，所以只把 j 回退到 lps[' + (gj - 1) + '] = ' + nj2 + '，i = ' + gi + ' 保持不动。',
              snM({ tc: 'swap', pc: 'swap', info: 'j：' + gj + ' → ' + nj2 + '，i = ' + gi + ' 不动', msg: '只回退 j = ' + nj2 }));
            gj = nj2;
          } else {
            gi++;
            push(st, [20], '失配且 j == 0：模式串已无法再回退，只能把文本指针 i 推进到 ' + gi + '。',
              snM({ tc: 'swap', pc: 'active', info: 'i = ' + gi, msg: '推进 i = ' + gi }));
          }
        }
      }
      push(st, [21], '匹配结束：' + (matches.length
        ? '共找到 ' + matches.length + ' 次匹配，起始位置为 ' + matches.join('、') + '，总共只扫描了文本串一遍。'
        : '文本串中没有出现模式串。'),
        snM({ info: '匹配结束', msg: matches.length ? '完成：共 ' + matches.length + ' 次匹配' : '完成：未找到匹配' }));
      return st;
    },
    render: function (kr, s) {
      if (!s || !s.text) {
        kr.html('__t', S.text(500, 250, (s && s.msg) || 'KMP 字符串匹配：输入文本串与模式串后点击「开始匹配」', s && s.warn ? 'vwarn' : 'vs'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 26, 'KMP 字符串匹配（lps = 最长相等前后缀）', 'vt'));
      kr.html('__t2', S.text(500, 50, 'T = ' + cut(s.text, 40) + '    P = ' + cut(s.pat, 14), 'vs'));

      var n = s.text.length, m = s.pat.length;
      var cw = Math.min(46, Math.floor((1000 - 80) / Math.max(1, n)));
      var x0 = (1000 - n * cw) / 2;
      var ty = 120, py = 232;

      if (s.phase === 'lps') {
        var cw2 = Math.min(56, Math.max(34, Math.floor((1000 - 80) / Math.max(1, m))));
        var x02 = (1000 - m * cw2) / 2;
        drawChars(kr, 'P', s.pat.split(''), ty, { cw: cw2, x0: x02, cls: s.pcls, label: '模式串 P（自身与自身比对，求最长相等前后缀）', labelY: 84 });
        if (s.i >= 0 && s.i < m) { ptr(kr, '__pi', x02 + s.i * cw2 + cw2 / 2, ty + 54, 'i', true); }
        if (s.len >= 0 && s.len < m) { ptr(kr, '__pl', x02 + s.len * cw2 + cw2 / 2, ty + 76, 'len'); }
      } else {
        var al = Math.max(0, s.i - Math.min(s.j, m));
        drawChars(kr, 'T', s.text.split(''), ty, { cw: cw, x0: x0, cls: s.tcls, label: '文本串 T（格子下方为下标，i 只增不减）', labelY: 84 });
        frame(kr, '__f', x0 + al * cw - 3, ty - 26, Math.min(m, n - al) * cw + 6, 52);
        drawChars(kr, 'P', s.pat.split(''), py, { cw: cw, x0: x0 + al * cw, cls: s.pcls, label: '模式串 P（对齐量 i - j = ' + al + '）', labelY: 196 });
        if (s.i < n) { ptr(kr, '__pi', x0 + s.i * cw + cw / 2, ty + 54, 'i'); }
        if (s.j < m) { ptr(kr, '__pj', x0 + al * cw + s.j * cw + cw / 2, py + 56, 'j', true); }
      }

      var lit = s.lps.map(function (v, idx) {
        var hl = (s.phase === 'lps') ? (idx === s.i ? 'active' : 'done') : (idx === s.j ? 'active' : (idx < (s.j || 0) ? 'done' : ''));
        return { top: v < 0 ? '·' : v, sub: idx, cls: hl };
      });
      drawRow(kr, 'LP', 'lps 数组（上排为最长相等前后缀长度，下排为下标；当前 j 高亮）', lit, 364, { cw: 46 });

      if (s.info) { kr.html('__i', S.text(500, 425, s.info, 'vs')); }
      kr.html('__m', S.text(500, 458,
        s.msg + (s.matches && s.matches.length ? '（已找到位置：' + s.matches.join('、') + '）' : ''),
        s.found ? 'ptr' : 'vs'));
      kr.end();
    }
  });

})();
