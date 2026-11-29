/* ============================================================
   loader.js —— 按 js/topics.js 清单顺序加载全部可视化主题
   ------------------------------------------------------------------
   为什么要动态插入：主题已拆成「一章一目录、一主题一文件」，
   手工维护 95 个 <script> 标签既冗长又容易漏；清单驱动能保证
   章节公共助手 → 本章主题 → app.js 的固定顺序。
   · script.async = false：动态脚本仍按插入顺序执行（file:// 亦可用）
   · 统一追加 ?v=<topics.version>：改一个版本号即可刷新全部主题缓存
   ============================================================ */
(function () {
  'use strict';

  var M = window.DSV_TOPICS;
  if (!M || !M.chapters) {
    console.error('[DSV] 未找到 js/topics.js 主题清单，无法加载可视化模块。');
    return;
  }

  var base = M.base || 'js/viz/';
  var ver = M.version ? ('?v=' + encodeURIComponent(M.version)) : '';
  var queue = [];

  M.chapters.forEach(function (ch) {
    if (!ch || !ch.dir) { return; }
    var shared = ch.shared ? (Array.isArray(ch.shared) ? ch.shared : [ch.shared]) : [];
    shared.forEach(function (f) { queue.push(base + ch.dir + '/' + f); });
    (ch.files || []).forEach(function (f) { queue.push(base + ch.dir + '/' + f); });
  });

  if (M.app) { queue.push(M.app); }

  var failed = [];
  window.DSV_LOAD = { total: queue.length, failed: failed };

  queue.forEach(function (src) {
    var s = document.createElement('script');
    s.src = src + ver;
    s.async = false;   // 关键：保持清单顺序（公共助手必须先于主题）
    s.onerror = function () {
      failed.push(src);
      console.error('[DSV] 脚本加载失败：' + src);
    };
    document.body.appendChild(s);
  });

  // 开发自检：清单登记数与实际注册数不一致时给出提示（不影响正常运行）
  window.addEventListener('load', function () {
    var n = (window.DSV && window.DSV.order) ? window.DSV.order.length : 0;
    if (M.expected && n !== M.expected) {
      console.warn('[DSV] 主题数量不符：清单期望 ' + M.expected + ' 个，实际注册 ' + n + ' 个。' +
        '请检查 js/topics.js 中的文件名是否齐全、路径是否正确。');
    }
  });
})();
