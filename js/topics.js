/* ============================================================
   主题清单（唯一需要手工维护的入口）
   ------------------------------------------------------------------
   · 新增主题：在对应章节目录新建 <id>.js，然后在本清单的 files 中登记文件名
   · 调整顺序：移动 files 中的位置（导航顺序 = 清单顺序）
   · 改完任意主题脚本后，把 version 改成新值即可统一刷新浏览器缓存
   ============================================================ */
window.DSV_TOPICS = {
  version: '20261129a',
  base: 'js/viz/',
  app: 'js/app.js',
  expected: 95,
  chapters: [
    // 基础结构：栈、队列、链表与栈的应用
    {
      key: 'basic',
      dir: 'basic',
      title: '基础结构',
      shared: '_shared.js',
      files: [
        'stack-array.js',
        'stack-ll.js',
        'queue-array.js',
        'queue-ll.js',
        'bas-sll.js',
        'bas-dll.js',
        'bas-infix-post.js',
        'bas-mono-stack.js',
        'bas-slip-max.js'
      ]
    },
    // 递归：阶乘、反转、N 皇后、汉诺塔、斐波那契
    {
      key: 'recursion',
      dir: 'recursion',
      title: '递归',
      shared: '_shared.js',
      files: [
        'rec-fact.js',
        'rec-reverse.js',
        'rec-queens.js',
        'rec-hanoi.js',
        'rec-fib.js'
      ]
    },
    // 索引结构：树结构、查找、哈希表、B 树与 B+ 树
    {
      key: 'indexing',
      dir: 'indexing',
      title: '索引结构',
      shared: '_shared.js',
      files: [
        'bst.js',
        'avl.js',
        'redblack.js',
        'splay.js',
        'skiplist.js',
        'idx-binary.js',
        'idx-tree-order.js',
        'idx-block-search.js',
        'idx-threaded.js',
        'idx-tree-convert.js',
        'idx-treap.js',
        'openhash.js',
        'closedhash.js',
        'closedhash-bucket.js',
        'btree.js',
        'bplustree.js'
      ]
    },
    // 排序：经典排序、外部排序与变体
    {
      key: 'sorting',
      dir: 'sorting',
      title: '排序',
      shared: '_shared.js',
      files: [
        'bubble.js',
        'selection.js',
        'insertion.js',
        'shell.js',
        'merge.js',
        'quick.js',
        'bucket.js',
        'counting.js',
        'radix.js',
        'heapsort.js',
        'srt-external.js',
        'srt-cocktail.js',
        'srt-comb.js'
      ]
    },
    // 动态规划：线性 DP、背包、区间 DP 与编辑距离
    {
      key: 'dp',
      dir: 'dp',
      title: '动态规划',
      shared: '_shared.js',
      files: [
        'dp-binomial.js',
        'dp-change.js',
        'dp-knapsack.js',
        'dp-lcs.js',
        'dp-edit.js',
        'dp-matrix-chain.js',
        'dp-lis.js',
        'dp-stone.js'
      ]
    },
    // 字符串算法：匹配、字典树、哈夫曼、后缀结构与自动机
    {
      key: 'strings',
      dir: 'strings',
      title: '字符串算法',
      shared: '_shared.js',
      files: [
        'boyer-moore.js',
        'kmp.js',
        'trie.js',
        'compressed-trie.js',
        'huffman.js',
        'str-rabin-karp.js',
        'str-manacher.js',
        'str-suffix-array.js',
        'str-ac.js'
      ]
    },
    // 堆结构：二叉堆、左倾堆、斜堆、二项队列、斐波那契堆、配对堆
    {
      key: 'heaps',
      dir: 'heaps',
      title: '堆结构',
      shared: '_shared.js',
      files: [
        'heap.js',
        'leftist.js',
        'skew.js',
        'binomial.js',
        'fibonacci.js',
        'pairing-heap.js'
      ]
    },
    // 图算法：遍历、最短路、最小生成树、拓扑、网络流与匹配
    {
      key: 'graph',
      dir: 'graph',
      title: '图算法',
      shared: '_shared.js',
      files: [
        'bfs.js',
        'dfs.js',
        'connected.js',
        'dijkstra.js',
        'prim.js',
        'topo-indegree.js',
        'topo-dfs.js',
        'floyd.js',
        'kruskal.js',
        'astar.js',
        'grp-aoe.js',
        'grp-bellman-ford.js',
        'grp-maxflow.js',
        'grp-tarjan.js',
        'grp-euler.js',
        'grp-hungarian.js'
      ]
    },
    // 几何算法：2D/3D 矩阵变换、凸包、最近点对
    {
      key: 'geo',
      dir: 'geo',
      title: '几何算法',
      shared: '_shared.js',
      files: [
        'rotate-scale-2d.js',
        'rotate-translate-2d.js',
        'changing-coords-2d.js',
        'rotate-scale-3d.js',
        'changing-coords-3d.js',
        'geo-convex-hull.js',
        'geo-closest-pair.js'
      ]
    },
    // 其他：并查集、线段树、树状数组、稀疏表、布隆过滤器、LRU
    {
      key: 'other',
      dir: 'other',
      title: '其他',
      shared: '_shared.js',
      files: [
        'disjoint.js',
        'oth-segtree.js',
        'oth-fenwick.js',
        'oth-sparse-table.js',
        'oth-bloom.js',
        'oth-lru.js'
      ]
    }
  ]
};
