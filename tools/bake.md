# 烘焙室内环境光遮蔽

游戏直接读取 `src/maps/ao/` 下的十二张灰度 WebP。正常试玩、运行服务器和打包都无需安装烘焙工具。

调整某间房的静态模型尺寸、位置或生成顺序后，重新烘焙该房间。调整 `src/render/kit.js` 中的几何合并顺序、材质编号或 `src/render/baked.js` 的排布算法时，重新烘焙全部房间。灯光颜色、剧情和互动点的改动不影响遮蔽贴图。

## 在 Linux 上生成

需要项目的 Node.js 依赖、支持 C++17 和 OpenMP 的编译器、Embree 4 及 libwebp 的开发文件。在 Debian 13 上对应的软件包为 `g++`、`libembree-dev` 和 `libwebp-dev`。

在仓库根目录编译工具并生成全部贴图。

```sh
c++ -O3 -std=c++17 -fopenmp tools/bake.cpp -lembree4 -lwebp -o /tmp/bake
node tools/bake.mjs /tmp/bake
```

可以指定房间并限制计算线程数。

```sh
OMP_NUM_THREADS=3 node tools/bake.mjs /tmp/bake home office
```

可选房间为 `home`、`office`、`ward`、`wedding`、`zero`、`archive`、`laundry`、`refuge`、`foyer`、`cinema`、`wings` 和 `booth`。工具会覆盖对应的 WebP。每间房完成后打印主表面每米纹素数、贴图区域数、三角形数、编码大小和用时。检查效果时可在游戏里查看桌面与杯底、柜脚与地面、墙壁与管道接触的位置。

## 排布和采样

- Node.js 和浏览器共同调用 `prepareBake(id, geometry)`。它识别合并后的矩形及圆角面板，按毫米量化尺寸，并写入每个几何体的 `bakeUV`。贴图尺寸为 2048 × 2048，左下角留白供没有独立贴图区域的顶点使用。
- 曲面、细杆和小零件也会遮挡光线。透明文字平面不参与求交。每个纹素向外半球发射 56 条余弦加权射线，最大距离为 0.92 米。越靠近表面的遮挡物影响越大。
- 每个区域单独保边滤波并向外延展两个纹素。WebP 使用红通道保存可见度，白色表示完全通光。渲染时保留默认的纵向翻转和边缘钳制，启用线性过滤，关闭多级渐远纹理和 sRGB 转换。
