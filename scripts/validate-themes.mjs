#!/usr/bin/env node
/**
 * 校验 packages/ 下全部 JLStudio 主题子包：
 * - 包结构：package.json、README.md、src/theme.json、src/tokens.json
 * - theme.json / tokens.json 结构（与 JLStudio 主题格式规范保持一致）
 * - tokens.json.files 与 theme.css / tokens 中 url(KEY) 占位注册一致、资源文件存在
 * - package.json 与 theme.json 的 id / 版本 / 包名 / 目录名一致性
 *
 * 用法：npm run validate  或  node scripts/validate-themes.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PACKAGES_DIR = path.join(ROOT, 'packages')

const ID_PATTERN = /^[a-z0-9][a-z0-9_-]*$/
const RESOURCE_KEY_PATTERN = /^[A-Z][A-Z0-9_]*$/
const URL_PLACEHOLDER_PATTERN = /url\(\s*([A-Za-z_][A-Za-z0-9_]*)\s*\)/g
const FORBIDDEN_TOKEN_VALUE_PATTERN = /[;{}\u0000-\u0008\u000b\u000c\u000e-\u001f]/

const THEME_META_KEYS = ['schema', 'id', 'name', 'base', 'version', 'author', 'description', 'files', 'skillVersion', 'appVersion']
const TOKENS_FILE_KEYS = ['tokens', 'files']

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function readJsonFile(file, errors, label) {
  if (!fs.existsSync(file)) {
    errors.push(`缺少文件：${label}`)
    return null
  }
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    errors.push(`${label} 不是合法 JSON：${error.message}`)
    return null
  }
}

/** 校验相对路径：不能是绝对路径、不能越出主题目录，且必须指向存在的文件 */
function resolveInsideSrc(srcDir, relPath, errors, label) {
  if (typeof relPath !== 'string' || !relPath.trim()) {
    errors.push(`${label} 路径必须是非空字符串`)
    return null
  }
  if (path.isAbsolute(relPath) || /^[a-zA-Z]:[\\/]/.test(relPath) || relPath.startsWith('/')) {
    errors.push(`${label} 不能使用绝对路径：${relPath}`)
    return null
  }
  const normalized = relPath.replace(/\\/g, '/')
  if (normalized.split('/').includes('..')) {
    errors.push(`${label} 不能使用 .. 跳出主题目录：${relPath}`)
    return null
  }
  const resolved = path.resolve(srcDir, relPath)
  const srcRoot = path.resolve(srcDir) + path.sep
  if (!resolved.startsWith(srcRoot)) {
    errors.push(`${label} 必须位于 src/ 目录内：${relPath}`)
    return null
  }
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    errors.push(`${label} 指向的文件不存在：${relPath}`)
    return null
  }
  return resolved
}

function collectUrlPlaceholders(text) {
  const keys = []
  let match
  URL_PLACEHOLDER_PATTERN.lastIndex = 0
  while ((match = URL_PLACEHOLDER_PATTERN.exec(text)) !== null) {
    keys.push(match[1])
  }
  return keys
}

function validateThemePackage(pkgDir) {
  const dirName = path.basename(pkgDir)
  const errors = []
  let meta = null
  let pkg = null

  // ---------- package.json ----------
  pkg = readJsonFile(path.join(pkgDir, 'package.json'), errors, 'package.json')
  if (pkg !== null) {
    if (!isPlainObject(pkg)) {
      errors.push('package.json 顶层必须是对象')
      pkg = null
    } else {
      if (typeof pkg.name !== 'string' || !pkg.name) errors.push('package.json 缺少 name')
      if (typeof pkg.version !== 'string' || !pkg.version) errors.push('package.json 缺少 version')
      if (pkg.private === true) errors.push('package.json 不应设置 private: true（主题子包需要可发布）')
      if (!Array.isArray(pkg.files) || !pkg.files.includes('src')) {
        errors.push('package.json 的 files 必须包含 "src"')
      }
    }
  }

  // ---------- README.md / screenshots ----------
  if (!fs.existsSync(path.join(pkgDir, 'README.md'))) {
    errors.push('缺少文件：README.md')
  }
  if (!fs.existsSync(path.join(pkgDir, 'screenshots')) || !fs.statSync(path.join(pkgDir, 'screenshots')).isDirectory()) {
    errors.push('缺少目录：screenshots/（主题使用截图）')
  }

  // ---------- src/theme.json ----------
  const srcDir = path.join(pkgDir, 'src')
  if (!fs.existsSync(srcDir) || !fs.statSync(srcDir).isDirectory()) {
    errors.push('缺少目录：src/')
    return { dirName, errors }
  }

  const themeJsonPath = path.join(srcDir, 'theme.json')
  meta = readJsonFile(themeJsonPath, errors, 'src/theme.json')
  if (meta !== null) {
    if (!isPlainObject(meta)) {
      errors.push('src/theme.json 顶层必须是对象')
      meta = null
    } else {
      for (const key of Object.keys(meta)) {
        if (!THEME_META_KEYS.includes(key)) errors.push(`src/theme.json 存在未知字段：${key}`)
      }
      if (meta.schema !== 'jlstudio-theme/1') errors.push('src/theme.json 的 schema 必须为 "jlstudio-theme/1"')
      if (typeof meta.id !== 'string' || !ID_PATTERN.test(meta.id)) {
        errors.push('src/theme.json 的 id 必须匹配 ^[a-z0-9][a-z0-9_-]*$')
      } else {
        if (meta.id.length > 32) errors.push(`src/theme.json 的 id 超过 32 字符：${meta.id}`)
        if (dirName !== `theme-${meta.id}`) {
          errors.push(`目录名应为 theme-${meta.id}（当前：${dirName}）`)
        }
        if (pkg && typeof pkg.name === 'string' && !pkg.name.endsWith(`theme-${meta.id}`)) {
          errors.push(`package.json 的 name 应以 theme-${meta.id} 结尾（当前：${pkg.name}）`)
        }
        if (pkg && typeof pkg.version === 'string' && typeof meta.version === 'string' && pkg.version !== meta.version) {
          errors.push(`package.json 版本（${pkg.version}）与 theme.json 版本（${meta.version}）不一致`)
        }
      }
      if (meta.skillVersion !== undefined && (typeof meta.skillVersion !== 'number' || !Number.isFinite(meta.skillVersion))) errors.push('src/theme.json 的 skillVersion 必须是数字')
      if (meta.appVersion !== undefined && typeof meta.appVersion !== 'string') errors.push('src/theme.json 的 appVersion 必须是字符串')
      if (typeof meta.name !== 'string' || !meta.name.trim()) errors.push('src/theme.json 缺少 name')
      if (meta.base !== 'light' && meta.base !== 'dark') errors.push('src/theme.json 的 base 必须为 "light" 或 "dark"')
      if (!isPlainObject(meta.files)) {
        errors.push('src/theme.json 缺少 files 对象')
      } else {
        for (const key of Object.keys(meta.files)) {
          if (key !== 'tokens' && key !== 'css') errors.push(`src/theme.json 的 files 存在未知字段：${key}`)
        }
        const cssFiles = typeof meta.files.css === 'string'
          ? [meta.files.css]
          : Array.isArray(meta.files.css) ? meta.files.css : null
        if (typeof meta.files.tokens !== 'string') errors.push('src/theme.json 的 files.tokens 必须为字符串路径')
        if (!cssFiles || cssFiles.length === 0 || cssFiles.some((item) => typeof item !== 'string' || !item)) {
          errors.push('src/theme.json 的 files.css 必须为字符串或非空字符串数组')
        }
      }
    }
  }

  // ---------- src/tokens.json ----------
  const tokensJsonPath = path.join(srcDir, 'tokens.json')
  const tokensFile = readJsonFile(tokensJsonPath, errors, 'src/tokens.json')
  const registeredFiles = {}

  if (tokensFile !== null) {
    if (!isPlainObject(tokensFile)) {
      errors.push('src/tokens.json 顶层必须是对象')
    } else {
      for (const key of Object.keys(tokensFile)) {
        if (!TOKENS_FILE_KEYS.includes(key)) errors.push(`src/tokens.json 存在未知字段：${key}`)
      }

      if (tokensFile.tokens !== undefined) {
        if (!isPlainObject(tokensFile.tokens)) {
          errors.push('src/tokens.json 的 tokens 必须是对象')
        } else {
          for (const [key, value] of Object.entries(tokensFile.tokens)) {
            if (typeof value === 'number') continue
            if (typeof value !== 'string') {
              errors.push(`tokens.${key} 的值必须为字符串或数字`)
              continue
            }
            if (FORBIDDEN_TOKEN_VALUE_PATTERN.test(value)) {
              errors.push(`tokens.${key} 的值包含非法字符（; { } 或控制字符）`)
            }
            if (value.includes('/*') || value.includes('*/')) {
              errors.push(`tokens.${key} 的值不能包含注释标记`)
            }
          }
        }
      }

      if (tokensFile.files !== undefined) {
        if (!isPlainObject(tokensFile.files)) {
          errors.push('src/tokens.json 的 files 必须是对象')
        } else {
          for (const [key, relPath] of Object.entries(tokensFile.files)) {
            if (!RESOURCE_KEY_PATTERN.test(key)) {
              errors.push(`资源占位 key 非法：${key}（需匹配 ^[A-Z][A-Z0-9_]*$）`)
              continue
            }
            const resolved = resolveInsideSrc(srcDir, relPath, errors, `files.${key}`)
            if (resolved) registeredFiles[key] = resolved
          }
        }
      }
    }
  }

  // 校验 tokens.tokens 中的 url(KEY) 占位（此时资源注册表已完整解析）
  if (tokensFile && isPlainObject(tokensFile) && isPlainObject(tokensFile.tokens)) {
    for (const [key, value] of Object.entries(tokensFile.tokens)) {
      if (typeof value !== 'string') continue
      for (const placeholder of collectUrlPlaceholders(value)) {
        if (!registeredFiles[placeholder]) {
          errors.push(`tokens.${key} 引用了未注册的资源占位：url(${placeholder})`)
        }
      }
    }
  }

  // ---------- theme.css ----------
  if (meta && isPlainObject(meta) && isPlainObject(meta.files)) {
    const cssFiles = typeof meta.files.css === 'string'
      ? [meta.files.css]
      : Array.isArray(meta.files.css) ? meta.files.css : []
    for (const cssRel of cssFiles) {
      if (typeof cssRel !== 'string' || !cssRel) continue
      const cssPath = resolveInsideSrc(srcDir, cssRel, errors, 'files.css')
      if (!cssPath) continue
      const cssText = fs.readFileSync(cssPath, 'utf8')
      for (const placeholder of collectUrlPlaceholders(cssText)) {
        if (!registeredFiles[placeholder]) {
          errors.push(`${cssRel} 引用了未注册的资源占位：url(${placeholder})`)
        }
      }
    }
  }

  return { dirName, errors, meta }
}

function main() {
  if (!fs.existsSync(PACKAGES_DIR)) {
    console.error(`未找到 packages 目录：${PACKAGES_DIR}`)
    process.exit(1)
  }
  const pkgDirs = fs.readdirSync(PACKAGES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => path.join(PACKAGES_DIR, entry.name))
    .sort()

  if (pkgDirs.length === 0) {
    console.error('packages/ 下没有主题子包')
    process.exit(1)
  }

  console.log(`校验 ${pkgDirs.length} 个主题子包...`)
  const seenIds = new Map()
  let failed = 0

  for (const pkgDir of pkgDirs) {
    const { errors, meta } = validateThemePackage(pkgDir)
    const id = meta && typeof meta.id === 'string' ? meta.id : null
    if (id) {
      if (seenIds.has(id)) {
        errors.push(`主题 id 重复：${id}（已存在于 ${seenIds.get(id)}）`)
      } else {
        seenIds.set(id, path.basename(pkgDir))
      }
    }
    const label = meta && meta.id ? `${path.basename(pkgDir)} (${meta.id})` : path.basename(pkgDir)
    if (errors.length > 0) {
      failed++
      console.error(`✗ ${label}`)
      for (const error of errors) console.error(`  - ${error}`)
    } else {
      console.log(`✓ ${label}`)
    }
  }

  if (failed > 0) {
    console.error(`\n${failed}/${pkgDirs.length} 个主题子包校验失败`)
    process.exit(1)
  }
  console.log(`\n全部 ${pkgDirs.length} 个主题子包校验通过。`)
}

main()
