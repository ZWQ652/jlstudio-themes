# jlstudio-themes

JLStudio 官方自定义主题库，采用 npm workspaces 管理的 monorepo：每个子包对应一个可独立安装、导入的 JLStudio 主题，支持二次开发。

## 主题列表

| 主题 | 主题 ID | 基准 | npm 包 | 简介 |
| --- | --- | --- | --- | --- |
| [水墨丹青](packages/theme-ink-wash/README.md) | `ink-wash` | light | `@jlstudio/theme-ink-wash` | 宣纸山水与墨梅背景、半透明墨韵面板、朱砂点缀与高对比度护眼配色 |
| [樱色时光](packages/theme-anime-sakura/README.md) | `anime-sakura` | light | `@jlstudio/theme-anime-sakura` | 二次元樱色插画背景、半透明面板、霞鹜文楷 + 得意黑字体 |

各主题的使用截图、详细特性与素材授权见对应主题的 README。

## 目录结构

```
jlstudio-themes/
├── package.json                     根包（private，npm workspaces）
├── scripts/
│   ├── validate-themes.mjs          校验所有主题子包
│   └── pack-themes.mjs              将主题打包为可导入的 ZIP
└── packages/
    ├── theme-ink-wash/              水墨丹青主题包（@jlstudio/theme-ink-wash）
    │   ├── package.json
    │   ├── README.md                 主题说明与使用截图
    │   ├── screenshots/              使用截图（main.png 主界面、dialog.png 弹窗、flow.png 流程页）
    │   └── src/                      主题源文件（theme.json / tokens.json / theme.css / images）
    └── theme-anime-sakura/          樱色时光主题包（@jlstudio/theme-anime-sakura）
        ├── package.json
        ├── README.md
        ├── screenshots/
        └── src/                      主题源文件（theme.json / tokens.json / theme.css / images / fonts）
```

## 使用主题

- **导入主题包**：在仓库根目录执行 `npm run pack:themes`，在 `dist/` 下生成 `<主题id>-v<版本>.zip`；在 JLStudio 主窗体右上角主题菜单 →「自定义主题」→「导入主题包」选择对应的 ZIP 导入。
- **命令行 / AI 开发流程**：使用 JLStudio 自动维护的 CDP 主题工具（`%USERPROFILE%\.jlstudio\skills\theme\tools\jltheme.py`）执行 `py -3 "%USERPROFILE%\.jlstudio\skills\theme\tools\jltheme.py" import <本仓库>/packages/theme-<id>/src --overwrite` 导入并切换预览，或使用 `py -3 "%USERPROFILE%\.jlstudio\skills\theme\tools\jltheme.py" watch on <目录>` 实时预览。
- 主题安装后的目录为 `%USERPROFILE%\.jlstudio\themes\custom-<主题id>`。

## 开发

```bash
npm install            # 建立 workspace 链接
npm run validate       # 校验所有主题子包（元信息、资源占位、文件引用、版本一致性等）
npm run pack:themes    # 将各主题 src/ 打包为 dist/<id>-v<version>.zip
```

### 新增主题

1. 在 `packages/theme-<id>/` 下新建主题包（目录名与 `src/theme.json` 的 `id` 保持一致，即 `theme-<id>`）；
2. 放入 `package.json`（包名 `@jlstudio/theme-<id>`，版本与 `src/theme.json` 的 `version` 保持一致，`files` 包含 `src`、`screenshots`）；
3. 放入 `README.md`（包含 `screenshots/main.png` 等使用截图）与 `src/`（`theme.json`、`tokens.json`、`theme.css` 及图片/字体资源，规范见 JLStudio 主题开发包（主题工程）中的 `README.md`、`docs/` 与 `examples/`）；
4. 运行 `npm run validate` 校验通过后提交。

## 发布 Release

主题 ZIP 由 GitHub Actions 在推送 `v*` 标签时自动生成并创建 Release（工作流见 [.github/workflows/release.yml](.github/workflows/release.yml)）：

1. 修改要发布的主题内容；如需升级版本，同步修改 `packages/theme-<id>/src/theme.json` 与同目录 `package.json` 的 `version`（`npm run validate` 会校验二者一致）；
2. 本地校验与打包预览：`npm run validate && npm run pack:themes`；
3. 提交改动并推送标签：
   ```bash
   git add .
   git commit -m "release: v1.0.0"
   git push origin main
   git tag v1.0.0
   git push origin v1.0.0
   ```
4. Actions 会自动校验、打包并创建 GitHub Release，附带 `dist/<主题id>-v<版本>.zip`（例如 `ink-wash-v1.0.0.zip`、`anime-sakura-v1.0.0.zip`）；标签版本（如 `v1.0.0`）与主题包内版本（`theme.json` 的 `version`）彼此独立。

> 如需补传/覆盖附件，可在 Actions 页面重新运行该工作流，工作流会对已存在的 Release 使用 `gh release upload --clobber` 覆盖附件。

## 许可

仓库代码与主题配置采用 [MIT License](LICENSE)；各主题内第三方素材（字体、插画等）的授权说明见对应主题 README。
