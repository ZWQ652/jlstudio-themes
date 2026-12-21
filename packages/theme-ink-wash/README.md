# 水墨丹青主题（ink-wash）

面向 JLStudio 的水墨画风自定义主题（`base: light`）。

## 效果预览

| 主界面 | 新建项目弹窗 |
| --- | --- |
| ![主界面截图](screenshots/main.png) | ![新建项目弹窗截图](screenshots/dialog.png) |

![流程编辑页截图](screenshots/flow.png)

## 特性

- **水墨画背景**：主窗体背景为原创 SVG 水墨山水（远山、云雾、孤舟、芦苇、斜松与朱砂印章，`src/images/bg-main.svg`），固定铺满整个窗口；弹窗（`.jl-dialog`）与消息框带有水墨梅枝背景（`src/images/bg-dialog.svg`）；顶栏与主卡片叠加淡墨云纹纸纹（`src/images/pattern-ink.svg`）；
- **半透明墨韵面板**：顶栏、主页项目卡片、表格、弹窗、输入框、下拉浮层、流程画布、节点配置面板、左侧工程菜单等表面均使用带透明度的宣纸色，背景山水可透过面板显示；
- **高对比度护眼配色**：宣纸底色（`#f3efe4` 系）搭配近黑墨色正文（`#141619`），正文对比度约 14–17:1，次要文字约 7:1，占位符约 5:1；朱砂红（`#a52a1f`）作为品牌/选中强调色，白字对比度约 7:1；状态色（松绿、赭石、朱红、靛青）均按 AA 以上对比度选取；
- **字体**：正文使用 Noto Sans SC / 微软雅黑等无衬线字体保证代码与表格清晰；品牌名与弹窗标题使用楷体（KaiTi/STKaiti）体现水墨韵味；代码/日志使用 Cascadia Mono / Consolas 等宽回退栈；无外部字体文件；
- **细节点缀**：品牌名右侧“墨”字朱印、弹窗标题朱砂题签、项目侧栏选中项朱砂底 + 暖金竖线、顶部菜单朱砂下划线、水墨按钮渐变、圆角 `6px` 等。

## 文件结构

```
package.json                 npm 包信息（包名、版本、files）
README.md                    本说明
screenshots/                 主题使用截图（main.png 主界面、dialog.png 弹窗、flow.png 流程页）
src/theme.json               主题元信息与文件清单（主题 id：ink-wash）
src/tokens.json              变量覆盖（配色 / 字体 / 尺寸）与资源占位注册
src/theme.css                高级自定义样式（背景图、顶栏、按钮、弹窗、表格、流程页等）
src/images/bg-main.svg       主窗体水墨山水背景（原创 SVG）
src/images/bg-dialog.svg     弹窗水墨梅枝背景（原创 SVG）
src/images/pattern-ink.svg   可平铺淡墨云纹宣纸底纹（原创 SVG）
```

## 设计要点

- **背景图上层元素透明度**：`--jl-color-bg-page` / `--jl-color-bg-card` / `--jl-color-bg-header` / `--jl-color-bg-panel` / `--jl-color-bg-dialog` 等表面变量均带透明度，并在 `theme.css` 中对弹窗、左侧工程菜单等叠加半透明渐变；浮层菜单（下拉/选择器）使用 0.97 高不透明度避免背景内容透出影响阅读；
- **不使用 `backdrop-filter`**：半透明质感通过 rgba 颜色与渐变高光模拟，避免 Chromium 89 下文字发虚；
- **布局安全**：未改动默认字号（14px）、行高（1.5）与表格行高，避免首页 9 行表格出现横向滚动条或截断；仅调整圆角基准（6px）；
- **兼容性**：仅使用 Chromium 89 支持的特性，未使用 `@layer`、`:has()`、原生嵌套、`@scope`、`color-mix()`。

## 使用方式

- **导入主题包**：在仓库根目录执行 `npm run pack:themes` 生成 `dist/ink-wash-v1.0.3.zip`（或使用自定义主题弹窗导出 ZIP），在 JLStudio 主窗体右上角主题菜单 →「自定义主题」→「导入主题包」导入；或
- **开发预览**：使用 JLStudio 自动维护的主题工具（`%USERPROFILE%\.jlstudio\skills\theme\tools\jltheme.py`）执行 `py -3 "%USERPROFILE%\.jlstudio\skills\theme\tools\jltheme.py" watch on <本包路径>/src` 实时预览草稿。
- 主题 id 为 `ink-wash`，npm 包名为 `@jlstudio/theme-ink-wash`，安装后目录为 `%USERPROFILE%\.jlstudio\themes\custom-ink-wash`。

## 素材来源

- 背景、弹窗与底纹 SVG 均为本主题原创矢量绘制，无第三方版权素材；
- 字体均使用系统字体回退栈，未打包字体文件。
