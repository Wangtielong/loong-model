# loong-model · 住宅交互白模库

[![loong-model 住宅交互白模库 · 将这张图片发给你的 Agent](images/loong-model.png)](https://github.com/Wangtielong/loong-model/releases/latest/download/loong-model.png)

**[下载离线看板](https://github.com/Wangtielong/loong-model/releases/latest/download/loong-model-viewer.zip)**　·　**[下载模型与 Skill](https://github.com/Wangtielong/loong-model/releases/latest/download/loong-model.zip)**　·　[保存分享卡](https://github.com/Wangtielong/loong-model/releases/latest/download/loong-model.png)

在同一张看板上选家具，转到喜欢的角度，试开柜门和抽屉。选好尺寸与组合后，可以分享单品图片、导出 GLB 和 JSON。

## 将这张图片发给你的 Agent

把上方分享卡交给能下载文件、操作本机的 Agent，告诉它「帮我加载 loong-model」。首次加载时，它会问「要现在打开白模看板吗？」答「是」，就会用默认浏览器在本地打开。

**给 Agent**　用户要求加载本库时，请下载上方 `loong-model.zip` 并解压，先读 [SKILL.md](SKILL.md)。用户同意打开后，在解压目录运行 `node open.mjs`。仅下载文件不会启动程序。

## 直接看模型

![按真实比例陈列的沙发、桌椅、柜体、岛台与灯具](images/board.png)

解压看板，双击 `index.html`，使用支持 WebGL 2 的浏览器打开。模型和渲染代码都在本地，无需安装 Blender、Node.js 或启动服务器。

1. 搜索 **玻璃陈列衣柜**，按回车进入单品。拖动空白处旋转，滚轮缩放。
2. 选择「上内抽」，点「拉出」。外门先打开，内抽再滑出。拖动滑条可停在中间。
3. 按 Esc 回到看板，搜索 **橱柜组合**。切换宽度，点「分开展示」检查各个单元，再导出模型。

[看板操作](GUIDE.md) · [柜体单元表](REFERENCES.md) · [岛台设计](ISLAND-STUDIES.md) · [门型与收纳](DESIGN.md)

<p>
  <img width="49%" src="images/kitchen.png" alt="橱柜各单元分开展示">
  <img width="49%" src="images/bed-pair.png" alt="同一款床独立选配床头柜">
</p>

## 把一件家具发给 Agent

点单品名称下方的编号即可复制，例如 `loong-model:sofa-double`。把它粘贴到看板搜索框或发给 Agent，都能找到同一件模型。

改过尺寸或选配时，点「分享图片」→「保存图片」，把 **PNG 原文件** 发给 Agent。[这张衣柜图](images/wardrobe.png)记录了 2.4 米总宽和五列单元。压缩转发或截图可能丢失配置，图上的编号仍能定位基础款。

## 用在自己的项目里

**438 个 GLB** 包括 264 个主库文件和 174 个柜体文件，含不同尺寸规格。床的三个宽度共用一个位置，看板共展示 436 项。249 个文件带有可动部件，共 1,084 项独立操作。

解压模型与 Skill 包后，在该目录使用 Node.js 22 或更新版本，无需安装依赖。

```sh
node open.mjs loong-model:sofa-double
node lookup.mjs --id loong-model:sofa-double
node lookup.mjs --image "./我的衣柜.png"
node lookup.mjs 直排沙发 双人
node lookup.mjs --list
node freeze.mjs
```

模型采用米制，Y 向上，正面朝 +Z。柜体参数用毫米。普通 GLB 查看器显示初始姿态，接入 Three.js 时使用 [运动控制器](kinematics.js) 驱动交互。详见 [模型加载与组合示例](RUNTIME.md)。

## 本地构建

使用 Node.js 22 或更新版本。源码包含生成器、固定网格与索引。首次构建会在本机生成其余模型和看板，输出 `index.html`。

```sh
npm ci
npm run verify
npm run build
```

[定稿清单](models.lock.json) 记录每个模型和两份索引的 SHA-256。修改生成器前请另存副本。[开发与测试](GUIDE.md#开发者重建)包含重新生成几何和离线交互测试的步骤。

本库用于空间推敲。开合演示不自动校核现场净距、跨柜干涉或五金承重。

[王铁龙](https://github.com/Wangtielong) · [个人非商用许可](LICENSE) · [来源与第三方声明](NOTICE.md) · [分享卡](images/loong-model.png)

个人本地非商用免费。商用及任何 SaaS、托管服务或 API 集成（含免费服务）须事先取得[书面授权](https://github.com/Wangtielong/loong-model/issues/new)。请勿在公开 Issue 中附上客户图纸或个人信息。
