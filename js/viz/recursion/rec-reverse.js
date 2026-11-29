/* ============================================================
   递归 · 字符串反转（递归）（rec-reverse）
   自原 js/viz-recursion.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.recursion;
  var push = H.push, ACT_RUN = H.ACT_RUN;

  DSV.register({
    id: 'rec-reverse', name: '字符串反转（递归）', category: '递归',
    desc: '把反转拆成「首字符 + 剩余子串」：reverse(s) = reverse(s[1:]) + s[0]，基线是空串返回 ""。递归时先把首字符留在栈帧里，一路压到空串，回溯时再从后往前把字符拼起来。时间 O(n)，递归深度（栈空间）O(n)。',
    viewBox: '0 0 1000 610',
    code: [
      'reverse(s, lo):',                                  // 0
      '  if lo == s.length: return ""   // 基线：空串',     // 1
      '  sub = reverse(s, lo + 1)       // 先反转后面的子串', // 2
      '  return sub + s[lo]             // 把首字符拼到末尾'  // 3
    ],
    inputs: [{ key: 's', label: '字符串', def: 'abcdef', hint: '1-8 个字符，不含空格' }],
    actions: ACT_RUN,
    samples: [
      { label: '示例：abcdef', values: { s: 'abcdef' } },
      { label: '示例：hello', values: { s: 'hello' } },
      { label: '示例：abcd（较短）', values: { s: 'abcd' } }
    ],
    random: function () {
      var pool = 'abcdefghijklmnopqrstuvwxyz', r = '', n = DSV.ri(4, 7);
      for (var i = 0; i < n; i++) { r += pool.charAt(DSV.ri(0, pool.length - 1)); }
      return { s: r };
    },
    run: function (v) {
      var str = String(v.s == null ? '' : v.s).replace(/[\s,，]+/g, '');
      if (!str) { return []; }
      if (str.length > 8) { str = str.slice(0, 8); }
      var len = str.length, st = [], i;
      var frames = [];            // 调用栈：{lo, res, cls}
      var ret = [];               // ret[lo] = reverse(lo) 的返回值
      for (i = 0; i <= len; i++) { ret.push(null); }

      function sn(lo, msg) {
        return {
          s: str, len: len, lo: (lo == null ? -1 : lo),
          frames: frames.map(function (f) { return { lo: f.lo, res: f.res, cls: f.cls }; }),
          ret: ret.slice(), msg: msg || ''
        };
      }

      push(st, [0], '开始：调用 reverse(s, 0)，把首字符逐个交给栈帧保存，一直递归到空串',
        sn(0, '调用 reverse(0)'));

      /* ---- 递归下降：逐层压栈 ---- */
      for (var lo = 0; lo <= len; lo++) {
        frames.push({ lo: lo, res: null, cls: 'active' });
        for (i = 0; i < frames.length - 1; i++) { frames[i].cls = ''; }
        if (lo === len) {
          push(st, [0, 1], '压栈 reverse(' + lo + ')：lo == 长度 ' + len + '，子串是空串，命中基线，当前栈深 ' + frames.length,
            sn(lo, '调用 reverse(' + lo + ')'));
        } else {
          push(st, [0, 2], '压栈 reverse(' + lo + ')：把首字符 s[' + lo + '] = “' + str[lo] +
            '” 留在这一帧，先去反转子串 s[' + (lo + 1) + '…' + (len - 1) + ']', sn(lo, '调用 reverse(' + lo + ')'));
        }
      }

      /* ---- 基线：空串 ---- */
      var b = frames[frames.length - 1];
      b.cls = 'compare';
      push(st, [1], '到达基线：reverse(' + len + ') 的子串为空，返回空串 ""', sn(len, '基线：空串'));
      b.res = ''; b.cls = 'done'; ret[len] = '';
      push(st, [1], '写入返回值：reverse(' + len + ') = ""', sn(len, 'reverse(' + len + ') = ""'));
      b.cls = 'path';
      push(st, [1], '弹出 reverse(' + len + ') 栈帧，把空串返回给上一层 reverse(' + (len - 1) + ')',
        sn(len, '弹出基线帧'));
      frames.pop();

      /* ---- 逐层回溯拼装 ---- */
      for (i = frames.length - 1; i >= 0; i--) {
        var f = frames[i];
        f.cls = 'swap';
        push(st, [3], '回溯到 reverse(' + f.lo + ')：下层返回 “' + ret[f.lo + 1] + '”，现在把保存的首字符 “' +
          str[f.lo] + '” 拼到它的末尾', sn(f.lo, '回溯 reverse(' + f.lo + ')'));
        f.res = ret[f.lo + 1] + str[f.lo];
        f.cls = 'done';
        ret[f.lo] = f.res;
        push(st, [3], '拼装：reverse(' + f.lo + ') = reverse(' + (f.lo + 1) + ') + s[' + f.lo + '] = “' +
          ret[f.lo + 1] + '” + “' + str[f.lo] + '” = “' + f.res + '”', sn(f.lo, '拼装出 “' + f.res + '”'));
        f.cls = 'path';
        push(st, [3], '弹出 reverse(' + f.lo + ') 栈帧，把 “' + f.res + '” 返回给上一层',
          sn(f.lo, '弹出 reverse(' + f.lo + ')'));
        frames.pop();
      }

      push(st, [3], '递归结束：原串 “' + str + '” 的反转为 “' + ret[0] + '”', sn(-1, '完成'));
      return st;
    },
    render: function (kr, s) {
      if (!s) {
        kr.html('__t', S.text(500, 280, '字符串反转（递归）：reverse(s) = reverse(s[1:]) + s[0]', 'vt'));
        kr.end(); return;
      }
      var ch = s.s.split(''), len = s.len, lo = s.lo, i, t;
      var cw = Math.min(56, Math.floor(780 / Math.max(1, len))), cy = 118;
      var x0 = (1000 - len * cw) / 2;
      var fin = (s.ret && s.ret[0] != null) ? s.ret[0] : '';

      kr.html('__t', S.text(500, 28, '字符串反转（递归）：reverse(s) = reverse(s[1:]) + s[0]，基线是空串', 'vt'));
      kr.html('__t2', S.text(500, 52, '原串 “' + s.s + '”　·　当前已得到的结果：“' + fin + '”', 'vs'));

      /* 字符格子 + 当前子串区间 */
      var subLo = (lo >= 0 && lo < len) ? lo : -1;
      if (subLo >= 0) {
        kr.html('__sub', '<rect class="frame dash" x="' + (x0 + subLo * cw + 2) + '" y="' + (cy - 26) +
          '" width="' + ((len - subLo) * cw - 4) + '" height="52" rx="6"/>' +
          S.text(x0 + (subLo + len) * cw / 2, cy - 40, '当前子串 s[' + subLo + '…' + (len - 1) + ']', 'vs'));
      }
      for (i = 0; i < len; i++) {
        var cl;
        if (lo < 0) { cl = 'done'; }
        else if (i < lo) { cl = 'dead'; }
        else if (i === lo) { cl = 'active'; }
        else { cl = 'compare'; }
        kr.g('ch' + i, 'translate(' + (x0 + i * cw + cw / 2) + ',' + cy + ')', 'k',
          '<rect class="cell ' + cl + '" x="' + (-cw / 2 + 3) + '" y="-22" width="' + (cw - 6) + '" height="44" rx="4"/>' +
          S.text(0, 0, ch[i], 'cell-txt') +
          S.text(0, 36, i, 'idx-txt'));
      }
      if (lo >= 0 && lo <= len) {
        var lx = (lo < len) ? (x0 + lo * cw + cw / 2) : (x0 + len * cw + 24);
        kr.g('__lp', 'translate(' + lx + ',' + cy + ')', 'k',
          S.line(0, 56, 0, 30, 'edge hl') + S.text(0, 72, lo < len ? ('lo = ' + lo) : ('lo = ' + len + '（空串）'), 'ptr'));
      }
      kr.g('__ep', 'translate(' + (x0 + len * cw - cw / 2) + ',' + cy + ')', 'k',
        S.line(0, 56, 0, 30, 'edge') + S.text(0, 72, '末尾 ' + (len - 1), 'tag'));
      kr.html('__sp', S.line(60, 186, 940, 186, 'edge dim'));

      /* 调用栈 */
      kr.html('__h1', S.text(250, 208, '调用栈（栈底在下，栈顶在上）', 'vs'));
      var fs = s.frames || [], baseY = 555, pitch = 42;
      for (i = 0; i < fs.length; i++) {
        var f = fs[i], y = baseY - (fs.length - 1 - i) * pitch;
        kr.g('f' + f.lo, 'translate(250,' + y + ')', 'k',
          '<rect class="cell ' + (f.cls || '') + '" x="-112" y="-17" width="224" height="34" rx="5"/>' +
          S.textL(-100, 0, 'reverse(' + f.lo + ')', 'cell-txt') +
          S.text(66, 0, (f.res === null ? '等待返回…' : '“' + f.res + '”'), 'cell-txt'));
      }
      if (fs.length) {
        kr.html('__tt', S.textL(368, baseY - (fs.length - 1) * pitch, '← 栈顶', 'ptr'));
      }

      /* 各层返回值 */
      kr.html('__h2', S.text(770, 208, '各层返回值（回溯时从右往左拼装）', 'vs'));
      for (i = len; i >= 0; i--) {
        var yy = 246 + (len - i) * 38, r = s.ret[i], bx = 682, inner = '';
        kr.html('rl' + i, S.textL(590, yy, 'reverse(' + i + ') =', 'vs'));
        if (r === null) {
          inner = S.textL(bx, yy, '?', 'vs');
        } else if (r === '') {
          inner = '<rect class="frame dash" x="' + bx + '" y="' + (yy - 11) + '" width="36" height="22" rx="4"/>' +
            S.text(bx + 18, yy, '∅', 'vs');
        } else {
          for (t = 0; t < r.length; t++) {
            inner += '<rect class="cell ' + (i === 0 ? 'path' : 'done') + '" x="' + (bx + t * 30) + '" y="' + (yy - 14) +
              '" width="28" height="28" rx="4"/>' + S.text(bx + t * 30 + 14, yy, r[t], 'cell-txt');
          }
        }
        kr.html('rr' + i, inner);
      }

      if (s.msg) { kr.html('__m', S.text(500, 592, s.msg, 'vs')); }
      kr.end();
    }
  });

})();
