/* ============================================================
   递归 · N 皇后问题（rec-queens）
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
    id: 'rec-queens', name: 'N 皇后问题', category: '递归',
    desc: '在 N×N 棋盘上放 N 个皇后，使它们互不攻击（不同行、不同列、不同主/副对角线）。本演示寻找全部摆放方案：逐行放置，isSafe 判断冲突，冲突换列、本行无解剪枝回溯；每放满一行就记录一个解并继续搜索，直到穷尽所有分支。时间复杂度约 O(N!)，空间 O(N)。',
    viewBox: '0 0 1000 860',
    code: [
      'solve(N):',                                            // 0
      '  queens = [-1] * N          // queens[row] = col',     // 1
      '  solutions = []             // 记录所有解',            // 2
      '  place(0)',                                            // 3
      '',                                                      // 4
      'place(row):',                                           // 5
      '  if row == N:               // 放满一行 → 找到一解',    // 6
      '    solutions.append(queens 的副本)',                   // 7
      '    return                   // 记录后继续回溯找其他解', // 8
      '  for col = 0 to N-1:',                                 // 9
      '    if isSafe(row, col):',                              // 10
      '      queens[row] = col      // 放置皇后',               // 11
      '      place(row + 1)',                                  // 12
      '      queens[row] = -1       // 撤销，尝试下一列',       // 13
      '',                                                      // 14
      'isSafe(row, col):',                                     // 15
      '  for r = 0 to row-1:',                                 // 16
      '    c = queens[r]',                                     // 17
      '    if c == col: return false              // 同列冲突',  // 18
      '    if |r-row| == |c-col|: return false    // 对角冲突',  // 19
      '  return true'                                          // 20
    ],
    inputs: [{ key: 'n', label: '棋盘大小 N', def: '6', hint: '4-8（4-6 可完整跑完所有解）' }],
    actions: ACT_RUN,
    samples: [
      { label: '示例：N = 6（完整找到全部 4 解）', values: { n: '6' } },
      { label: '示例：N = 4（最小的有解规模，2 解）', values: { n: '4' } },
      { label: '示例：N = 8（经典八皇后，共 92 解）', values: { n: '8' } }
    ],
    random: function () { return { n: String(DSV.ri(4, 8)) }; },
    run: function (v) {
      var n = parseInt(v.n, 10);
      if (!isFinite(n)) { n = 6; }
      n = Math.max(4, Math.min(8, n));
      var MAXSTEP = 4000;
      var st = [], q = [], i, r, c;
      for (i = 0; i < n; i++) { q.push(-1); }
      var cls = {};                 // 'row,col' -> 状态 class
      var solutions = [];           // 已找到的所有解（列序列数组）

      function reset() {
        cls = {};
        for (r = 0; r < n; r++) { if (q[r] >= 0) { cls[r + ',' + q[r]] = 'done'; } }
      }
      function grid() {
        var g2 = [];
        for (r = 0; r < n; r++) {
          var row = [];
          for (c = 0; c < n; c++) { row.push(cls[r + ',' + c] || ''); }
          g2.push(row);
        }
        return g2;
      }
      function sn(cur, msg, phase, warn) {
        return {
          n: n, q: q.slice(), grid: grid(), cur: cur || null, msg: msg || '',
          phase: phase || '', warn: !!warn,
          solutions: solutions.slice(), total: solutions.length
        };
      }

      push(st, [0, 1, 2, 3], '开始求解 ' + n + ' 皇后（寻找全部摆放方案）：棋盘 ' + n + '×' + n +
        '，queens 全部置 -1，solutions 为空，从第 0 行开始放置',
        sn(null, '初始化：棋盘为空', '初始化'));

      var row = 0, col = 0, exhausted = false, limited = false;
      while (row >= 0 && row < n) {
        if (st.length > MAXSTEP) { limited = true; break; }

        if (col >= n) {
          /* 本行所有列都失败 → 剪枝回溯 */
          for (c = 0; c < n; c++) { cls[row + ',' + c] = 'dead'; }
          push(st, [9], '第 ' + row + ' 行的 ' + n + ' 列全部尝试完毕，本行无解，剪枝：回溯到上一行',
            sn(null, '第 ' + row + ' 行被剪枝（灰色）', '剪枝回溯'));
          row--;
          if (row < 0) { exhausted = true; break; }
          var pc = q[row];
          q[row] = -1;
          reset();
          cls[row + ',' + pc] = 'swap';
          push(st, [13], '回溯：撤销第 ' + row + ' 行第 ' + pc + ' 列的皇后（queens[' + row + '] = -1），从它的下一列 ' +
            (pc + 1) + ' 继续尝试', sn({ r: row, c: pc }, '撤销 (' + row + ',' + pc + ')', '回溯'));
          col = pc + 1;
          continue;
        }

        reset();
        for (r = 0; r < row; r++) { cls[r + ',' + q[r]] = 'compare'; }
        cls[row + ',' + col] = 'active';
        push(st, row === 0 ? [9, 10] : [9, 10, 15, 16, 17],
          '尝试第 ' + row + ' 行第 ' + col + ' 列：调用 isSafe(' + row + ', ' + col + ')，' +
          (row === 0 ? '第 0 行还没有任何皇后，无需比较，必然安全'
            : '与已放置的 ' + row + ' 个皇后（蓝色）逐一比较：是否同列、是否在同一条主对角线或副对角线上'),
          sn({ r: row, c: col }, '尝试 (' + row + ',' + col + ')', '尝试'));

        var bad = -1, why = '';
        for (r = 0; r < row; r++) {
          var qc = q[r];
          if (qc === col) {
            bad = r; why = '第 ' + r + ' 行的皇后也在第 ' + col + ' 列，同列冲突';
            break;
          }
          if (Math.abs(r - row) === Math.abs(qc - col)) {
            bad = r; why = '与第 ' + r + ' 行的皇后在同一条对角线上（行差 ' + Math.abs(r - row) +
              ' = 列差 ' + Math.abs(qc - col) + '）';
            break;
          }
        }

        if (bad >= 0) {
          reset();
          cls[bad + ',' + q[bad]] = 'swap';
          cls[row + ',' + col] = 'swap';
          push(st, [(q[bad] === col) ? 18 : 19], '冲突：' + why + '，第 ' + row + ' 行第 ' + col + ' 列不可用，换下一列 ' + (col + 1),
            sn({ r: row, c: col }, '冲突：' + why, '冲突'));
          col++;
          continue;
        }

        q[row] = col;
        reset();
        cls[row + ',' + col] = 'path';
        var nr = row + 1;
        push(st, [11, 12], (row === 0 ? '第 0 行必然安全，' : '与前面 ' + row + ' 个皇后都不冲突，安全，') +
          '把皇后放在第 ' + row + ' 行第 ' + col + ' 列（queens[' + row + '] = ' + col + '）；' +
          (nr === n ? '所有 ' + n + ' 行都已放好，到达基线 row == N'
            : '接着递归 place(' + nr + ')，从第 0 列重新开始尝试'),
          sn({ r: row, c: col }, '放置 (' + row + ',' + col + ')', '放置'));

        row = nr; col = 0;
        if (row === n) {
          /* 找到一组解：记录并继续搜索，寻找所有摆放 */
          solutions.push(q.slice());
          push(st, [6, 7, 8], '找到第 ' + solutions.length + ' 个解：' + n + ' 个皇后全部放好且互不攻击，列序列为 [' +
            q.join(', ') + ']；记录到 solutions 后回溯，继续寻找其他摆放',
            sn(null, '第 ' + solutions.length + ' 个解', '找到解'));
          var last = n - 1;
          var lc = q[last];
          q[last] = -1;
          reset();
          cls[last + ',' + lc] = 'swap';
          push(st, [13], '回溯：撤销第 ' + last + ' 行第 ' + lc + ' 列的皇后（queens[' + last + '] = -1），从它的下一列 ' +
            (lc + 1) + ' 继续尝试，寻找其余解', sn({ r: last, c: lc }, '撤销 (' + last + ',' + lc + ')', '回溯'));
          row = last; col = lc + 1;
          continue;
        }
      }

      var KNOWN = { 4: 2, 5: 10, 6: 4, 7: 40, 8: 92 };
      if (exhausted) {
        push(st, [], '搜索结束：所有分支都已尝试完毕，共找到 ' + solutions.length + ' 个解（' + n +
          ' 皇后的全部摆放方案）', sn(null, '搜索完成：' + solutions.length + ' 个解', '完成'));
      } else if (limited) {
        push(st, [], '已达到演示步骤上限（' + MAXSTEP + ' 步），提前停止：目前已找到 ' + solutions.length +
          ' 个解；' + n + ' 皇后共有 ' + (KNOWN[n] || '?') + ' 个解，建议把 N 调小（≤ 6）观看完整搜索过程',
          sn(null, '演示达到上限，已找到 ' + solutions.length + ' 个解', '完成', true));
      }
      return st;
    },
    render: function (kr, s) {
      if (!s) {
        kr.html('__t', S.text(500, 300, 'N 皇后问题（寻找全部摆放方案）：设置棋盘大小 N（4-8）后点击「开始演示」', 'vt'));
        kr.end(); return;
      }
      var n = s.n, r, c;
      var cs = Math.min(52, Math.floor(420 / n));
      var bw = cs * n, x0 = (1000 - bw) / 2, y0 = 84;
      var qsize = Math.round(cs * 0.62);
      var placedCnt = 0, i;
      for (i = 0; i < n; i++) { if (s.q[i] >= 0) { placedCnt++; } }
      var sols = s.solutions || [];
      var solN = sols.length;

      kr.html('__t', S.text(500, 26, 'N 皇后问题：N = ' + n + '　·　' + (s.phase || '演示') +
        '　·　已放置 ' + placedCnt + ' 个皇后　·　已找到 ' + solN + ' 个解', 'vt'));
      kr.html('__t2', S.text(500, 50, '金色 = 当前尝试 · 蓝色 = 正在比较 · 红色 = 冲突 · 紫色 = 新放置 · 灰色 = 被剪枝', 'vs'));

      /* 列号 / 行号 */
      var head = '', side = '';
      for (c = 0; c < n; c++) { head += S.text(x0 + c * cs + cs / 2, y0 - 14, c, 'idx-txt'); }
      for (r = 0; r < n; r++) { side += S.text(x0 - 14, y0 + r * cs + cs / 2, r, 'idx-txt'); }
      kr.html('__hd', head);
      kr.html('__sd', side);

      for (r = 0; r < n; r++) {
        for (c = 0; c < n; c++) {
          var cl = (s.grid[r] && s.grid[r][c]) || '';
          var inner = '<rect class="cell ' + cl + '" x="1" y="1" width="' + (cs - 3) + '" height="' + (cs - 3) + '" rx="4"' +
            ((r + c) % 2 === 1 && cl === '' ? ' style="fill:#f3f8f4"' : '') + '/>';
          if (s.q[r] === c) {
            inner += S.text(cs / 2, cs / 2, '♛', '', ' style="font-size:' + qsize + 'px"');
          } else if (s.cur && s.cur.r === r && s.cur.c === c) {
            inner += S.text(cs / 2, cs / 2, '?', 'vs');
          }
          kr.g('g' + r + '_' + c, 'translate(' + (x0 + c * cs) + ',' + (y0 + r * cs) + ')', 'k', inner);
        }
      }

      /* 下方：每行的皇后所在列 */
      kr.html('__qt', S.text(500, 530, 'queens 数组（第 row 行皇后所在的列，紫色 = 已放置）', 'vs'));
      var cw2 = Math.min(46, Math.floor(600 / n)), xb = (1000 - n * cw2) / 2;
      for (r = 0; r < n; r++) {
        var placed = s.q[r] >= 0;
        kr.g('qc' + r, 'translate(' + (xb + r * cw2 + cw2 / 2) + ',562)', 'k',
          '<rect class="cell ' + (placed ? 'path' : '') + '" x="-18" y="-14" width="36" height="28" rx="4"/>' +
          S.text(0, 0, placed ? s.q[r] : '–', 'cell-txt') +
          S.text(0, 24, r, 'idx-txt'));
      }

      /* 解列表：已找到的所有摆放（缩略图，可点击放大） */
      if (solN) {
        kr.html('__st', S.text(500, 622, '已找到的解（' + solN + ' 个）· 点击缩略图可查看大图 · 紫色边框 = 最近找到', 'vs'));
        var g = Math.max(4, Math.min(12, Math.floor(60 / n)));
        var tile = g * n + 4;
        var gap = 10;
        var perRow = Math.max(1, Math.floor(930 / (tile + gap)));
        var ty = 652, tx0 = 35;
        DSV._queensCur = { n: n, solutions: sols };
        for (i = 0; i < sols.length; i++) {
          var sol = sols[i];
          var kx = tx0 + (i % perRow) * (tile + gap);
          var ky = ty + Math.floor(i / perRow) * (tile + 16);
          var inner = '';
          for (var rr = 0; rr < n; rr++) {
            for (var cc = 0; cc < n; cc++) {
              inner += '<rect x="' + (2 + cc * g) + '" y="' + (2 + rr * g) + '" width="' + (g - 1) + '" height="' + (g - 1) + '"' +
                ' fill="' + ((rr + cc) % 2 === 1 ? '#eef5ef' : '#ffffff') + '" stroke="#d7e4da" stroke-width="0.5"/>';
            }
          }
          for (rr = 0; rr < n; rr++) {
            inner += S.text(2 + sol[rr] * g + g / 2, 2 + rr * g + g / 2, '♛', '', ' style="font-size:' + (g * 1.2) + 'px; fill:#8a3f2f"');
          }
          var isCur = (i === sols.length - 1);
          kr.g('sol' + i, 'translate(' + kx + ',' + ky + ')', 'k',
            '<rect class="cell ' + (isCur ? 'path' : '') + '" x="0" y="0" width="' + (tile - 1) + '" height="' + (tile - 1) + '" rx="2"/>' + inner);
          var hit = kr.el('solhit' + i, 'rect', {
            x: kx, y: ky, width: tile, height: tile, fill: 'transparent',
            style: 'cursor:pointer'
          });
          (function (kk) {
            hit.addEventListener('click', function () {
              var cur = DSV._queensCur;
              if (cur && cur.solutions[kk]) { DSV.showQueensSol(cur.n, cur.solutions[kk], kk + 1, cur.solutions.length); }
            });
          })(i);
        }
      } else {
        kr.html('__st', S.text(500, 622, '尚未找到解：继续播放，每次放满一行就会记录一组摆放方案', 'vs'));
      }

      if (s.msg) { kr.html('__m', S.text(500, 838, s.msg, s.warn ? 'vwarn' : 'vs')); }
      kr.end();
    }
  });

})();
