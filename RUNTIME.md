# 住宅白模资产包

给已有 Three.js / WebGL2 项目提供模型。解压后保留目录结构。使用项目现有的 Three.js，开发时以 0.183.2 验证。看板、截图和开发测试不需要装进 Skill。

- 只需静态模型时，用 GLTFLoader 加载匹配的 GLB。无需执行生成器。
- 如果有 Node，可以用 `node lookup.mjs 中定 衣帽`、`node lookup.mjs 岛台` 或 `node lookup.mjs form-loop` 检索。检索只读两份 JSON，返回最多 12 个条目和总匹配数。输出中的 file 相对本目录。
- 直接读索引时，catalog.json 的 file 相对本目录，units/catalog.json 的 file 相对 units 目录。两份原始索引均以自身文件夹为基准。
- 单位为米，Y 向上，正面为 +Z，原点在支撑面中心。落地、台面、墙面和吊装要按 placement、baseHeight 与房间标高定位。固定模型按实际外包选型，避免单轴缩放。床宽按床垫标称尺寸选择，组合时可用 bed-set.js。
- 参数柜体以毫米输入。把独立单元的 id、width、height、depth、base 和可选的 stack 传给 units.js 的 assemble。调整支持换门型的单元时，将门型键传给单元配置的 front，例如 reed。索引的 front 值 +Z 表示朝向，默认门型键见 defaultFront。整组高定保留其构成。组合默认背面靠齐，叠放取前件顶标高与最小安装标高的较大者。
- 相同家具建议缓存一次，再进行多次实例化。模型尺寸用于住宅布局和空间推敲，下单前需按实物规格复核。

```js
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { assemble } from './units.js'

const loader = new GLTFLoader()
const island = await loader.loadAsync(new URL('./models/isle-halo.glb', import.meta.url).href)
const storage = assemble([
  {id: 'home-long', width: 750},
  {id: 'home-double', width: 1000},
  {id: 'home-top', width: 1000, stack: true}
])
```

## 柜门、抽屉与联动

主库和单元库共 438 个 GLB。249 个文件包含 1,084 项独立操作，单元库 174 件中有 153 件可动，其余 21 件为开放架、挂杆、预留空位等固定构造。索引的 actions 为控制数，缺省表示 0。单元和由它们拼装的整柜分列，文件数含尺寸规格。

节点的 glTF extras.motion 记录运动参数。Three.js 加载后可从 node.userData.motion 读取。使用随包的 [kinematics.js](kinematics.js) 驱动，模型实例各自保存状态。通用 GLB 查看器可显示初始姿态。看板的拖动、按钮和投影属于应用交互，其他查看器需自行绑定。

```js
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { mechanisms } from './kinematics.js'

const { scene } = await new GLTFLoader().loadAsync('./units/design-gallery.glb')
const controls = mechanisms(scene)
const tray = controls.find(c => c.kind === 'drawer' && c.requires.length)
tray.set(.65)                  // 先将外门定位到全开，再拉出内抽
tray.requires[0].set(0)        // 收回依赖的内抽，合上外门
for (const c of controls) c.seek(c.initial)
```

- 对同一个模型实例只创建一次 controls。复制模型时从初始状态 clone，再对新实例调用 mechanisms。用同一函数也可驱动 assemble 返回的参数组合。
- 每项有 label、kind、value、initial、parts 和可选的 bay 序号。set 接收 0 到 1，处理先决部件。seek 只控制本组，适合逐帧动画。自定义动画先依次打开 requires，关闭时先收回 dependents。联动部件共用一个控制。原始位置可在行程中间或末端。
- 射线点选时，从命中 mesh 沿 parent 向上找第一个带 motion 的节点，匹配 control.parts 中的 node。标记在父节点，拉手和门板会一起运动。改变姿态后按正常渲染循环更新矩阵。立即做拾取或计算尺寸前可调用 scene.updateMatrixWorld(true)。
- pivot 和 delta 使用关节父级坐标。随包 GLB 的坐标已换算为米。正转采用右手定则，angle 单位为度。分段轨迹 path 的结点使用绝对进度 t，位移与转角相对建模姿态。部分帘体还使用局部 scale。不要缩放整件家具来匹配尺寸。
- 碰撞包络与索引尺寸均指建模初态。开合展示用于空间推敲，不能替代现场净距、承重和五金校核。包装内不含安装到其他软件的步骤。

[项目许可](LICENSE) · [第三方声明](NOTICE.md) · [Three.js 许可](THREE-LICENSE.txt)
