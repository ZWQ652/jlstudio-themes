# 樱色时光主题（anime-sakura）

面向 JLStudio 的二次元风格自定义主题（`base: light`）。

## 效果预览

| 主界面 | 新建项目弹窗 |
| --- | --- |
| ![主界面截图](screenshots/main.png) | ![新建项目弹窗截图](screenshots/dialog.png) |

![流程编辑页截图](screenshots/flow.png)

## 特性

- **窗体背景图**：主窗体背景为樱色和风插画（`src/images/bg-main.webp`），铺满整个窗口并固定不随内容滚动；
- **弹窗背景图**：弹窗（`.jl-dialog`）与消息框自带柔焦插画背景（`src/images/bg-dialog.webp`），配合半透明渐变遮罩保证文字可读；
- **半透明面板**：顶栏、主卡片、表格、输入框、下拉浮层、分页等表面均使用带透明度的配色，背景插画可透过面板显示；各主要表面叠加可平铺的樱瓣/星芒图案（`src/images/pattern-sakura.svg`）；
- **字体**：
  - 正文：霞鹜文楷 Screen（`src/fonts/wenkai-screen-subset.woff2`，按 GB2312 常用字 + 拉丁字符 + 假名/符号子集化，约 2 MB）；
  - 标题/表头/品牌名：得意黑 Smiley Sans Oblique（`src/fonts/smiley-sans-oblique.woff2`，约 1.1 MB）；
  - 代码/日志：Consolas 回退栈；
- **间距与圆角**：基准间距步长 `2.25px`、圆角基准 `8px`、控件高度 `34px`、顶部菜单项高度 `44px`、表格行高 `26px`、侧边栏宽度 `196px` 等。

## 文件结构

```
package.json                 npm 包信息（包名、版本、files）
README.md                    本说明
screenshots/                 主题使用截图（main.png 主界面、dialog.png 弹窗、flow.png 流程页）
src/theme.json               主题元信息与文件清单（主题 id：anime-sakura）
src/tokens.json              变量覆盖（配色 / 字体 / 尺寸）与资源占位注册
src/theme.css                高级自定义样式（@font-face、背景图、圆角、按钮/表格/弹窗装饰等）
src/images/bg-main.webp         主窗体背景插画
src/images/bg-dialog.webp       弹窗背景插画（柔焦处理）
src/images/pattern-sakura.svg   可平铺樱瓣装饰图案（原创绘制）
src/fonts/wenkai-screen-subset.woff2   霞鹜文楷 Screen 子集
src/fonts/smiley-sans-oblique.woff2    得意黑 Oblique
src/fonts/LICENSE-*.txt                字体授权文件
```

## 导入方式

- **方式一（命令行 / AI 开发流程）**：使用 JLStudio 自动维护的主题工具（`%USERPROFILE%\.jlstudio\skills\theme\tools\jltheme.py`）执行 `py -3 "%USERPROFILE%\.jlstudio\skills\theme\tools\jltheme.py" import <本包路径>/src --overwrite` 导入并切换预览，或使用 `py -3 "%USERPROFILE%\.jlstudio\skills\theme\tools\jltheme.py" watch on <本包路径>/src` 实时预览；
- **方式二（导入主题包）**：在仓库根目录执行 `npm run pack:themes` 生成 `dist/anime-sakura-v1.0.3.zip`（或使用自定义主题弹窗导出 ZIP），在 JLStudio 主窗体右上角主题菜单 →「自定义主题」→「导入主题包」导入。

主题 id 为 `anime-sakura`，npm 包名为 `@jlstudio/theme-anime-sakura`，安装后目录为 `%USERPROFILE%\.jlstudio\themes\custom-anime-sakura`。

## 素材来源与授权

- 字体：
  - LXGW WenKai Screen（霞鹜文楷屏幕阅读版）© LXGW，SIL Open Font License 1.1，https://github.com/lxgw/LxgwWenKai-Screen
  - Smiley Sans（得意黑）© atelierAnchor，SIL Open Font License 1.1，https://github.com/atelier-anchor/smiley-sans
- 插画背景：取自公开随机二次元壁纸接口（loliapi.com）的图片素材，仅供本地主题预览/个人使用；如用于对外分发请替换为自有版权图片（替换 `src/images/bg-main.webp`、`src/images/bg-dialog.webp` 即可，无需改动其他文件）。
- 樱瓣图案 `src/images/pattern-sakura.svg` 为本主题原创绘制。
