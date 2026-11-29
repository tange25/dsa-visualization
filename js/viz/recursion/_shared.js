/* ============================================================
   递归 · 章节公共助手
   挂在 DSV.h.recursion，供本章 5 个主题解构使用
   ------------------------------------------------------------
   本文件由 topics.js 清单保证先于本章主题加载；请勿直接修改共享助手的行为。
   ============================================================ */
(function () {
  'use strict';
  var DSV = window.DSV, S = DSV.svg;

  function push(steps, code, desc, snap) { steps.push({ code: code, desc: desc, snap: snap }); }

  var ACT_RUN = [{ key: 'run', label: '开始演示', primary: true }];

  DSV.showQueensSol = function (n, q, k, total) {
    var old = document.getElementById('qmodal');
    if (old && old.parentNode) { old.parentNode.removeChild(old); }
    var div = document.createElement('div');
    div.id = 'qmodal';
    div.className = 'qmodal';
    var box = document.createElement('div');
    box.className = 'qmodal-box';

    var title = document.createElement('div');
    title.className = 'qmodal-title';
    title.textContent = '第 ' + k + ' 个解' + (total ? '（共 ' + total + ' 个）' : '') + '　·　列序列 [' + q.join(', ') + ']';

    var cs2 = Math.min(52, Math.floor(440 / n));
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', n * cs2);
    svg.setAttribute('height', n * cs2);
    svg.setAttribute('viewBox', '0 0 ' + (n * cs2) + ' ' + (n * cs2));
    var frag = '';
    var rr, cc;
    for (rr = 0; rr < n; rr++) {
      for (cc = 0; cc < n; cc++) {
        frag += '<rect x="' + (cc * cs2) + '" y="' + (rr * cs2) + '" width="' + cs2 + '" height="' + cs2 + '"' +
          ' fill="' + ((rr + cc) % 2 === 1 ? '#eef5ef' : '#ffffff') + '" stroke="#d7e4da" stroke-width="1"/>';
      }
    }
    for (rr = 0; rr < n; rr++) {
      frag += S.text(q[rr] * cs2 + cs2 / 2, rr * cs2 + cs2 / 2, '♛', '', ' style="font-size:' + Math.round(cs2 * 0.62) + 'px; fill:#8a3f2f"');
    }
    svg.innerHTML = frag;

    var close = document.createElement('button');
    close.className = 'qmodal-close';
    close.type = 'button';
    close.textContent = '关闭';
    close.onclick = function () { if (div.parentNode) { div.parentNode.removeChild(div); } };

    box.appendChild(title); box.appendChild(svg); box.appendChild(close);
    div.appendChild(box);
    div.onclick = function (e) { if (e.target === div && div.parentNode) { div.parentNode.removeChild(div); } };
    document.body.appendChild(div);
  };

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var m = document.getElementById('qmodal');
      if (m && m.parentNode) { m.parentNode.removeChild(m); }
    }
  });

  /* ---------------- 导出给本章主题 ---------------- */
  DSV.h.recursion = {
    push: push,
    ACT_RUN: ACT_RUN
  };
})();
