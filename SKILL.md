---
name: loong-model
description: 在住宅白模和 Three.js 项目中查找、选配和放置家具、柜体与软装，组合标准柜体单元，驱动柜门、抽屉和窗帘，或查询模型尺寸与 GLB 文件。
---

# loong-model

从本目录读取文件。优先使用现有模型和米制比例。只做查询时不需要安装依赖。若从 GitHub 源码目录调用且缺少模型，请使用发布页的 loong-model.zip，或在独立副本执行 `npm ci` 后运行 `npm run build`。

## 检索和选型

1. 在本目录运行 `node lookup.mjs` 查看分类。用 `node lookup.mjs 直排沙发 双人`、`node lookup.mjs 中定 衣帽` 或 `node lookup.mjs kitchen-2400` 查看尺寸和文件。多词取交集，结果最多显示 12 条，路径相对本目录。
2. 需要完整结果或无法运行 Node.js 时，读取 `catalog.json` 和 `units/catalog.json`。每份索引的 file 相对该索引文件。只载入选中的 GLB。
3. 按实际空间、功能、外包尺寸和朝向选型。尺寸不合适时，给出最接近的规格和差值。不要单轴缩放家具。平面图明确指定的分缝、座位数或转角方向也要匹配。床按床垫宽度选择，再核对床架外包尺寸，床头柜单独选配。
4. 给出中文名称、id、宽 × 深 × 高（毫米）、相对文件路径和可动项数。用户只要选型时就到这里。

## 置入场景和交互

- 模型坐标单位米，Y 向上，正面为 +Z，原点在支撑面中心。按场景坐标系转换。检查 placement、baseHeight、countertopOffset 和墙面朝向。柜体尺寸和组合参数使用毫米。
- 固定件直接加载 GLB。柜体需要改尺寸时，按 [RUNTIME.md](RUNTIME.md) 中的示例调用 `units.js` 的 assemble。现成组合可用主库的 modules。每列按正面从左往右排列。
- 索引中 actions 大于 0 的模型，加载后对每个实例调用一次 `kinematics.js` 的 mechanisms。保留节点层级和 motion 数据。用 set 控制开合，必要时更新世界矩阵。
- 把选定的模型和所需运行文件复制到目标项目。保持原库不变。复核单位、姿态、落地、静态干涉和实际开合效果，明确列出没有验证的内容。静态包围盒不含开合扫过的空间。
