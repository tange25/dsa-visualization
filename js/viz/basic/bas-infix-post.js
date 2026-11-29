/* ============================================================
   基础结构 · 中缀转后缀（栈）（bas-infix-post）
   自原 js/viz-basics.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.basic;
  var push = H.push, ACT_RUN = H.ACT_RUN;

  DSV.register({
    id: 'bas-infix-post', name: '中缀转后缀（栈）', category: '基础结构',
    desc: 'Dijkstra 调度场算法：从左到右扫描中缀表达式，操作数直接输出；运算符与栈顶比较优先级，栈顶优先级更高或相等且左结合时弹出输出；遇右括号弹出到左括号。最终后缀表达式只需一个栈即可求值。时间 O(n)，空间 O(n)。',
    viewBox: '0 0 1000 600',
    code: [
      'toPostfix(expr):',                          // 0
      '  for token in expr:',                      // 1
      '    if 操作数: 输出 token',                  // 2
      "    if '(': 压栈",                           // 3
      "    if ')': 弹出直到 '('",                   // 4
      '    if 运算符 op:',                          // 5
      '      while 栈顶优先级 ≥ op: 弹出输出',        // 6
      '      压入 op',                               // 7
      '  最后把栈全部弹出输出'                        // 8
    ],
    inputs: [{ key: 'expr', label: '中缀表达式', def: 'a+b*c-d', hint: '如 a+b*c 或 (a+b)*c，支持 + - * / ^' }],
    actions: ACT_RUN,
    samples: [
      { label: '示例：a+b*c-d', values: { expr: 'a+b*c-d' } },
      { label: '示例：(a+b)*(c-d)', values: { expr: '(a+b)*(c-d)' } },
      { label: '示例：a^b/c', values: { expr: 'a^b/c' } }
    ],
    random: function () {
      var ops = ['+', '-', '*', '/'], out = ['a'];
      var n = DSV.ri(3, 5);
      for (var i = 0; i < n; i++) {
        out.push(ops[DSV.ri(0, ops.length - 1)]);
        out.push(String.fromCharCode(97 + DSV.ri(0, 5)));
      }
      return { expr: out.join('') };
    },
    run: function (v) {
      var expr = String(v.expr == null ? '' : v.expr).replace(/\s+/g, '');
      var st = [];
      if (!expr) {
        return [{ code: [0], desc: '表达式为空，请输入中缀表达式，如 a+b*c',
          snap: { tokens: [], tcls: [], pos: -1, opStack: [], output: [], msg: '空输入', warn: true } }];
      }
      var tokens = [], i;
      for (i = 0; i < expr.length; i++) {
        var ch = expr[i];
        if (/[a-zA-Z0-9]/.test(ch)) { tokens.push({ t: ch, k: 'opd' }); }
        else if ('+-*/^()'.indexOf(ch) >= 0) { tokens.push({ t: ch, k: ch }); }
      }
      function prec(op) { return op === '^' ? 4 : (op === '*' || op === '/' ? 3 : (op === '+' || op === '-' ? 2 : 0)); }
      function leftAssoc(op) { return op !== '^'; }

      var opStack = [], output = [], tcls = [];
      for (i = 0; i < tokens.length; i++) { tcls.push(''); }

      function snap(pos, msg, warn) {
        return {
          tokens: tokens.map(function (tk) { return tk.t; }),
          tcls: tcls.slice(), pos: pos,
          opStack: opStack.slice(), output: output.slice(),
          msg: msg || '', warn: !!warn
        };
      }

      push(st, [0], '开始扫描中缀表达式：' + expr + '，共 ' + tokens.length + ' 个 token。操作数直接输出，运算符压栈',
        snap(-1, '初始化'));

      for (i = 0; i < tokens.length; i++) {
        var tk = tokens[i];
        tcls = tcls.slice(); tcls[i] = 'active';

        if (tk.k === 'opd') {
          output.push(tk.t);
          push(st, [2], 'token "' + tk.t + '" 是操作数，直接加入输出队列 → [' + output.join(' ') + ']',
            snap(i, '输出 ' + tk.t));
        } else if (tk.t === '(') {
          opStack.push(tk.t);
          push(st, [3], 'token "(" 左括号，直接压入运算符栈', snap(i, '压入 ('));
        } else if (tk.t === ')') {
          var popped = [];
          while (opStack.length && opStack[opStack.length - 1] !== '(') {
            popped.push(opStack.pop());
            output.push(popped[popped.length - 1]);
          }
          if (opStack.length) { opStack.pop(); }
          push(st, [4], 'token ")"：弹出栈顶运算符到输出直到遇到 "("，弹出：' + popped.join(' ') +
            '；左括号 "(" 丢弃不输出', snap(i, '处理 )'));
        } else {
          var op = tk.t;
          push(st, [5], 'token "' + op + '" 是运算符（优先级 ' + prec(op) + '），与栈顶比较',
            snap(i, '处理运算符 ' + op));
          var pops = [];
          while (opStack.length) {
            var top = opStack[opStack.length - 1];
            if (top === '(') { break; }
            if (prec(top) > prec(op) || (prec(top) === prec(op) && leftAssoc(op))) {
              pops.push(opStack.pop());
              output.push(pops[pops.length - 1]);
            } else { break; }
          }
          if (pops.length) {
            push(st, [6], '栈顶 ' + pops.join(' ') + ' 优先级 ≥ ' + op + '，依次弹出到输出队列',
              snap(i, '弹出 ' + pops.join(' ')));
          } else {
            push(st, [6], '栈顶为空或优先级低于 ' + op + '，无需弹出', snap(i, ''));
          }
          opStack.push(op);
          push(st, [7], '把运算符 ' + op + ' 压栈', snap(i, '压入 ' + op));
        }
        tcls[i] = '';
      }

      if (opStack.length) {
        var rest = opStack.slice();
        push(st, [8], '扫描完毕，把运算符栈中剩余的 ' + rest.join(' ') + ' 全部弹出到输出',
          snap(tokens.length, '收尾'));
        while (opStack.length) { output.push(opStack.pop()); }
      }
      push(st, [8], '转换完成：后缀表达式 = ' + output.join(' ') +
        '（求值时从左到右，遇到运算符就取栈顶两个数运算，O(n)）',
        snap(tokens.length, '完成'));
      return st;
    },
    render: function (kr, s) {
      if (!s) {
        kr.html('__t', S.text(500, 280, '中缀转后缀：输入中缀表达式后点击「开始演示」', 'vt'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 26, '中缀转后缀（调度场算法）：操作数直出，运算符比较优先级后压栈', 'vt'));
      kr.html('__t2', S.text(500, 50, '金色 = 当前扫描的 token；运算符栈在中部，输出队列在下方', 'vs'));

      var cw = 44, gap = 8, n = s.tokens.length, i;
      var total = n * cw + Math.max(0, n - 1) * gap, x0 = (1000 - total) / 2;
      for (i = 0; i < n; i++) {
        kr.g('tk' + i, 'translate(' + (x0 + i * (cw + gap) + cw / 2) + ',130)', 'k',
          '<rect class="cell ' + (s.tcls[i] || '') + '" x="' + (-cw / 2 + 2) + '" y="-18" width="' + (cw - 4) + '" height="36" rx="4"/>' +
          S.text(0, 0, s.tokens[i], 'cell-txt') +
          (i === s.pos ? S.text(0, 34, '▲', 'ptr') : ''));
      }

      kr.html('__sh', S.text(250, 220, '运算符栈（栈顶在下）', 'vs'));
      var stk = s.opStack || [];
      for (i = 0; i < stk.length; i++) {
        var isTop = (i === stk.length - 1);
        kr.g('sk' + i, 'translate(250,' + (250 + i * 42) + ')', 'k',
          '<rect class="cell ' + (isTop ? 'active' : '') + '" x="-22" y="-18" width="44" height="36" rx="4"/>' +
          S.text(0, 0, stk[i], 'cell-txt'));
      }
      if (!stk.length) { kr.html('__se', S.text(250, 260, '（空栈）', 'vs')); }

      kr.html('__oh', S.text(500, 430, '输出队列（后缀表达式）', 'vs'));
      var out = s.output || [];
      var ocw = 44, ototal = out.length * ocw + Math.max(0, out.length - 1) * gap, ox0 = (1000 - ototal) / 2;
      for (i = 0; i < out.length; i++) {
        kr.g('ot' + i, 'translate(' + (ox0 + i * (ocw + gap) + ocw / 2) + ',470)', 'k',
          '<rect class="cell done" x="' + (-ocw / 2 + 2) + '" y="-18" width="' + (ocw - 4) + '" height="36" rx="4"/>' +
          S.text(0, 0, out[i], 'cell-txt'));
      }
      if (!out.length) { kr.html('__oe', S.text(500, 470, '（空）', 'vs')); }

      if (s.msg) { kr.html('__m', S.text(500, 550, s.msg, s.warn ? 'vwarn' : 'vs')); }
      kr.end();
    }
  });

})();
