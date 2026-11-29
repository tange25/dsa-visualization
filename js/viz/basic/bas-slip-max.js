/* ============================================================
   基础结构 · 滑动窗口最大值（单调队列）（bas-slip-max）
   自原 js/viz-basics.js 拆分而来
   ------------------------------------------------------------
   单主题单文件：只包含一个 DSV.register 调用，便于定位与维护。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;
  var H = DSV.h.basic;
  var push = H.push, zeros = H.zeros, ACT_RUN = H.ACT_RUN;

  DSV.register({
    id: 'bas-slip-max', name: '滑动窗口最大值（单调队列）', category: '基础结构',
    desc: '窗口大小为 k，每次右移一位求窗口内最大值。用单调双端队列存下标：队首是当前窗口最大值，队列内对应值严格递减。新元素入队时从队尾弹出所有更小者，窗口滑出左端时若队首过期则出队。每个元素入队出队各一次，时间 O(n)。',
    viewBox: '0 0 1000 620',
    code: [
      'slidingMax(A, k):',                          // 0
      '  deque = []  // 存下标，对应值严格递减',     // 1
      '  for i = 0 to n-1:',                        // 2
      '    while deque 队尾值 <= A[i]: 弹出队尾',    // 3
      '    deque.push(i)',                          // 4
      '    if deque.front <= i-k: 弹出队首(过期)',   // 5
      '    if i >= k-1: result[i-k+1] = A[deque.front]', // 6
      '  return result'                             // 7
    ],
    inputs: [
      { key: 'arr', label: '数组', def: '1,3,-1,-3,5,3,6,7', hint: '逗号分隔数字' },
      { key: 'k', label: '窗口大小 k', def: '3', hint: '2-6' }
    ],
    actions: ACT_RUN,
    samples: [
      { label: '示例：经典 k=3', values: { arr: '1,3,-1,-3,5,3,6,7', k: '3' } },
      { label: '示例：k=4', values: { arr: '4,3,5,4,7,1,2', k: '4' } }
    ],
    random: function () {
      return { arr: DSV.randArr(DSV.ri(7, 10), -5, 20).join(','), k: String(DSV.ri(3, 4)) };
    },
    run: function (v) {
      var a = DSV.nums(v.arr, 15), n = a.length;
      var k = parseInt(v.k, 10);
      if (!isFinite(k) || k < 1) { k = 3; }
      k = Math.min(n, k);
      var st = [];
      if (n < 1) {
        return [{ code: [0], desc: '数组为空',
          snap: { a: [], c: [], deque: [], result: [], winLo: 0, winHi: -1, i: -1, msg: '空输入', warn: true } }];
      }
      var deque = [], result = [], c = zeros(n), i;
      function snap(msg, warn) {
        return {
          a: a.slice(), c: c.slice(),
          deque: deque.slice(), result: result.slice(),
          winLo: (i - k + 1), winHi: i, i: i,
          msg: msg || '', warn: !!warn
        };
      }
      push(st, [0, 1], '开始：A = [' + a.join(', ') + ']，窗口大小 k = ' + k + '，双端队列空，result 空',
        snap('初始化'));

      for (i = 0; i < n; i++) {
        c = zeros(n); c[i] = 'active';
        push(st, [2], 'i = ' + i + '，A[i] = ' + a[i] + '，准备入队',
          snap('扫描 A[' + i + ']=' + a[i]));

        var poppedTail = [];
        while (deque.length && a[deque[deque.length - 1]] <= a[i]) {
          poppedTail.push(deque.pop());
        }
        if (poppedTail.length) {
          push(st, [3], '队尾 ' + poppedTail.map(function (x) { return 'A[' + x + ']=' + a[x]; }).join(', ') +
            ' ≤ ' + a[i] + '，不可能成为窗口最大值，从队尾弹出', snap('维护单调性'));
        }

        deque.push(i);
        c = zeros(n);
        for (var t = 0; t < deque.length; t++) { c[deque[t]] = 'compare'; }
        c[i] = 'active';
        push(st, [4], '把下标 i=' + i + ' 从队尾入队。队列内对应值自队首到队尾严格递减：' +
          deque.map(function (x) { return 'A[' + x + ']=' + a[x]; }).join(' > '),
          snap('入队 i=' + i));

        if (deque[0] <= i - k) {
          var front = deque.shift();
          c = zeros(n); c[front] = 'dead';
          push(st, [5], '队首下标 ' + front + ' 已滑出窗口（<= i - k = ' + (i - k) + '），从队首弹出',
            snap('队首过期'));
        }

        if (i >= k - 1) {
          result.push(a[deque[0]]);
          c = zeros(n);
          for (var t2 = 0; t2 < deque.length; t2++) { c[deque[t2]] = 'compare'; }
          c[deque[0]] = 'swap';
          push(st, [6], '窗口 [' + (i - k + 1) + '…' + i + '] 形成，队首 A[' + deque[0] + ']=' +
            a[deque[0]] + ' 是最大值 → result[' + (i - k + 1) + '] = ' + a[deque[0]],
            snap('窗口最大值 = ' + a[deque[0]]));
        } else {
          push(st, [6], '窗口还未成形（i < k-1=' + (k - 1) + '），暂不输出', snap('窗口成形中'));
        }
      }
      c = zeros(n);
      push(st, [7], '完成：共 ' + result.length + ' 个窗口，每个窗口最大值 = [' + result.join(', ') + ']',
        snap('完成'));
      return st;
    },
    render: function (kr, s) {
      if (!s) {
        kr.html('__t', S.text(500, 280, '滑动窗口最大值：输入数组与窗口大小后点击「开始演示」', 'vt'));
        kr.end(); return;
      }
      kr.html('__t', S.text(500, 26, '滑动窗口最大值：单调双端队列，队首即窗口最大值', 'vt'));
      kr.html('__t2', S.text(500, 50, '金色 = 当前 i · 蓝色 = 在队列中 · 红色 = 队首（最大值）', 'vs'));

      var a = s.a, n = a.length, i;
      var lay = DSV.barLayout(n, { baseY: 240, topY: 80, cw: 42 });
      var max = 1;
      for (i = 0; i < n; i++) { if (Math.abs(a[i]) > max) { max = Math.abs(a[i]); } }
      var maxH = 240 - 80 - 30;

      if (s.winHi >= 0 && s.winLo <= s.winHi) {
        var lx = lay[Math.max(0, s.winLo)].x - 4;
        var hiIdx = Math.min(n - 1, s.winHi);
        var rx = lay[hiIdx].x + lay[hiIdx].w + 4;
        kr.html('__wf', '<rect class="frame dash" x="' + lx + '" y="60" width="' + (rx - lx) +
          '" height="' + (240 - 60 + 10) + '" rx="6"/>' +
          S.text((lx + rx) / 2, 50, '当前窗口 [' + s.winLo + '…' + s.winHi + ']', 'vs'));
      }

      for (i = 0; i < n; i++) {
        var h = 22 + (Math.abs(a[i]) / max) * maxH;
        kr.g('b' + i, 'translate(' + lay[i].cx + ',240)', 'k',
          '<rect class="bar ' + (s.c[i] || '') + '" x="' + (-lay[i].w / 2) + '" y="' + (-h) +
          '" width="' + lay[i].w + '" height="' + h + '" rx="3"/>' +
          S.text(0, -h - 12, a[i], 'bar-val') + S.text(0, 18, i, 'idx-txt'));
      }

      kr.html('__dh', S.text(500, 310, '单调双端队列（队首在左，对应值严格递减）', 'vs'));
      var dq = s.deque || [];
      var dcw = 60, dgap = 6, dtotal = dq.length * dcw + Math.max(0, dq.length - 1) * dgap, dx0 = (1000 - dtotal) / 2;
      for (i = 0; i < dq.length; i++) {
        var isFront = (i === 0);
        kr.g('d' + i, 'translate(' + (dx0 + i * (dcw + dgap) + dcw / 2) + ',350)', 'k',
          '<rect class="cell ' + (isFront ? 'swap' : 'compare') + '" x="' + (-dcw / 2 + 2) + '" y="-16" width="' + (dcw - 4) + '" height="32" rx="4"/>' +
          S.text(0, 0, 'A[' + dq[i] + ']=' + a[dq[i]], 'cell-txt') +
          S.text(0, 26, isFront ? '队首(最大)' : '', 'idx-txt'));
      }
      if (!dq.length) { kr.html('__de', S.text(500, 350, '（队列空）', 'vs')); }

      kr.html('__rh', S.text(500, 430, 'result（每个窗口的最大值）', 'vs'));
      var res = s.result || [];
      var rcw = 56, rtotal = res.length * rcw + Math.max(0, res.length - 1) * 6, rx0 = (1000 - rtotal) / 2;
      for (i = 0; i < res.length; i++) {
        kr.g('r' + i, 'translate(' + (rx0 + i * (rcw + 6) + rcw / 2) + ',470)', 'k',
          '<rect class="cell done" x="' + (-rcw / 2 + 2) + '" y="-16" width="' + (rcw - 4) + '" height="32" rx="4"/>' +
          S.text(0, 0, res[i], 'cell-txt') +
          S.text(0, 26, '窗' + (i + 1), 'idx-txt'));
      }

      if (s.msg) { kr.html('__m', S.text(500, 560, s.msg, s.warn ? 'vwarn' : 'vs')); }
      kr.end();
    }
  });

})();
