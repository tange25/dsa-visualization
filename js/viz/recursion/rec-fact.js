/* ============================================================
   递归 · 阶乘（递归）（rec-fact）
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
    id: 'rec-fact', name: '阶乘（递归）', category: '递归',
    desc: 'fact(n) = n × fact(n-1)，基线条件 fact(0) = fact(1) = 1。递归下降时把每一层调用压入调用栈，到达基线后再逐层返回并把结果写回。时间复杂度 O(n)，递归深度（栈空间）O(n)。',
    viewBox: '0 0 1000 520',
    code: [
      'fact(n):',                                      // 0
      '  if n <= 1: return 1          // 基线条件',     // 1
      '  t = fact(n - 1)              // 递归调用：先压栈', // 2
      '  return n * t                 // 回溯：计算并写回' // 3
    ],
    inputs: [{ key: 'n', label: 'n', def: '5', hint: '0-8 的整数' }],
    actions: ACT_RUN,
    samples: [
      { label: '示例：n = 5', values: { n: '5' } },
      { label: '示例：n = 0（直接命中基线）', values: { n: '0' } },
      { label: '示例：n = 8（较深的调用栈）', values: { n: '8' } }
    ],
    random: function () { return { n: String(DSV.ri(2, 8)) }; },
    run: function (v) {
      var n = parseInt(v.n, 10);
      if (!isFinite(n) || n < 0) { n = 5; }
      if (n > 8) { n = 8; }
      var st = [], i;
      var frames = [];               // 调用栈：{k, v, cls}，栈底在前
      var table = [];                // table[k] = fact(k) 的值（null 表示尚未确定）
      for (i = 0; i <= n; i++) { table.push(null); }

      function sn(msg, warn) {
        return {
          n: n,
          frames: frames.map(function (f) { return { k: f.k, v: f.v, cls: f.cls }; }),
          table: table.slice(),
          msg: msg || '', warn: !!warn
        };
      }

      push(st, [0], '开始：调用 fact(' + n + ')，递归深度为 ' + n + '，先把每一层调用依次压入调用栈',
        sn('计算 fact(' + n + ')'));

      /* ---- 递归下降：逐层压栈 ---- */
      for (var k = n; k >= 0; k--) {
        frames.push({ k: k, v: null, cls: 'active' });
        for (i = 0; i < frames.length - 1; i++) { frames[i].cls = ''; }
        if (k <= 1) {
          push(st, [0, 1], '压栈 fact(' + k + ')：k = ' + k + ' 满足基线条件 k ≤ 1，不再继续递归，当前栈深 ' + frames.length,
            sn('调用 fact(' + k + ')'));
        } else {
          push(st, [0, 2], '压栈 fact(' + k + ')：要算 fact(' + k + ') 必须先知道 fact(' + (k - 1) + ')，当前栈深 ' + frames.length,
            sn('调用 fact(' + k + ')'));
        }
      }

      /* ---- 到达基线 ---- */
      var b = frames[frames.length - 1];
      b.cls = 'compare';
      push(st, [1], '到达基线：fact(' + b.k + ') 中 n ≤ 1，直接得到 1，不再向下递归',
        sn('fact(' + b.k + ') 命中基线'));
      b.v = 1; b.cls = 'done';
      table[b.k] = 1;
      push(st, [1], '写入返回值表：fact(' + b.k + ') = 1', sn('fact(' + b.k + ') = 1'));

      /* ---- 逐层返回 ---- */
      for (i = frames.length - 2; i >= 0; i--) {
        var f = frames[i];
        f.cls = 'swap';
        push(st, [3], '回溯到 fact(' + f.k + ')：下层 fact(' + (f.k - 1) + ') = ' + table[f.k - 1] + ' 已经确定，可以计算本层',
          sn('回溯 fact(' + f.k + ')'));
        f.v = f.k * table[f.k - 1];
        f.cls = 'done';
        table[f.k] = f.v;
        push(st, [3], '写入：fact(' + f.k + ') = ' + f.k + ' × fact(' + (f.k - 1) + ') = ' + f.k + ' × ' +
          table[f.k - 1] + ' = ' + f.v + '，把结果写回第 ' + (i + 1) + ' 层栈帧',
          sn('fact(' + f.k + ') = ' + f.v));
        f.cls = 'path';
        push(st, [3], '弹出 fact(' + f.k + ') 栈帧，把 ' + f.v + ' 返回给上一层' +
          (frames[i - 1] ? ' fact(' + frames[i - 1].k + ')' : '（调用结束）'), sn('弹出 fact(' + f.k + ')'));
        frames.pop();
        if (frames.length) { frames[frames.length - 1].cls = ''; }
      }

      push(st, [3], '递归结束：fact(' + n + ') = ' + table[n] + '，调用栈已经全部弹出',
        sn('完成：fact(' + n + ') = ' + table[n]));
      return st;
    },
    render: function (kr, s) {
      if (!s) {
        kr.html('__t', S.text(500, 260, '阶乘（递归）：输入 n（0-8）后点击「开始演示」', 'vt'));
        kr.end(); return;
      }
      var i;
      kr.html('__t', S.text(500, 26, '阶乘（递归）：fact(n) = n × fact(n-1)，基线 fact(0) = fact(1) = 1', 'vt'));
      kr.html('__t2', S.text(500, 50, '金色 = 刚压栈 · 蓝色 = 命中基线 · 红色 = 正在返回 · 绿色 = 已写入结果', 'vs'));
      kr.html('__h1', S.text(250, 76, '调用栈（栈底在下，栈顶在上）', 'vs'));
      kr.html('__h2', S.text(740, 76, '已确定的返回值', 'vs'));

      var fs = s.frames || [], baseY = 440, pitch = 44;
      for (i = 0; i < fs.length; i++) {
        var f = fs[i], y = baseY - (fs.length - 1 - i) * pitch;
        kr.g('f' + f.k, 'translate(250,' + y + ')', 'k',
          '<rect class="cell ' + (f.cls || '') + '" x="-118" y="-17" width="236" height="34" rx="5"/>' +
          S.textL(-106, 0, 'fact(' + f.k + ')', 'cell-txt') +
          S.text(78, 0, (f.v === null ? '等待 fact(' + (f.k - 1) + ')…' : '= ' + f.v), 'cell-txt'));
      }
      if (fs.length) {
        kr.html('__tt', S.textL(372, baseY - (fs.length - 1) * pitch, '← 栈顶', 'ptr'));
      }

      for (i = 0; i <= s.n; i++) {
        var val = s.table[i], yy = 108 + i * 40;
        kr.g('t' + i, 'translate(740,' + yy + ')', 'k',
          '<rect class="cell ' + (val === null ? '' : 'done') + '" x="-92" y="-15" width="184" height="30" rx="4"/>' +
          S.textL(-82, 0, 'fact(' + i + ') =', 'cell-txt') +
          S.text(52, 0, (val === null ? '?' : val), 'cell-txt'));
      }

      if (s.msg) { kr.html('__m', S.text(500, 484, s.msg, s.warn ? 'vwarn' : 'vs')); }
      if (s.table[s.n] !== null && s.table[s.n] !== undefined) {
        kr.html('__r', S.text(500, 508, '最终结果：fact(' + s.n + ') = ' + s.table[s.n], 'vt'));
      }
      kr.end();
    }
  });

})();
