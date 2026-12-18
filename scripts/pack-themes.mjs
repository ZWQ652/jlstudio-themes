#!/usr/bin/env node
/**
 * 将 packages/ 下各主题子包的 src/ 目录打包为可导入 JLStudio 的 ZIP 主题包，
 * 输出到 dist/<主题id>-v<版本>.zip（ZIP 内保持 src/ 根目录结构，与主题开发包 export 产物一致）。
 *
 * 仅使用 Node.js 内置模块（zlib），无第三方依赖。
 * 用法：npm run pack:themes
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(SCRIPT_DIR, '..')
const PACKAGES_DIR = path.join(ROOT, 'packages')
const DIST_DIR = path.join(ROOT, 'dist')

// ---------- ZIP 写入（deflate，UTF-8 文件名） ----------
const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    table[n] = c >>> 0
  }
  return table
})()

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

function toDosDateTime(date) {
  const d = date instanceof Date ? date : new Date()
  const year = Math.max(1980, d.getFullYear())
  const time = ((d.getHours() & 0x1f) << 11) | ((d.getMinutes() & 0x3f) << 5) | (Math.floor(d.getSeconds() / 2) & 0x1f)
  const day = (((year - 1980) & 0x7f) << 9) | (((d.getMonth() + 1) & 0x0f) << 5) | (d.getDate() & 0x1f)
  return { time, day }
}

function collectEntries(baseDir, rootName) {
  const entries = [{ name: `${rootName}/`, abs: baseDir, isDir: true }]
  function walk(absDir, relDir) {
    const items = fs
      .readdirSync(absDir, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name, 'en'))
    for (const item of items) {
      if (item.name === '.DS_Store' || item.name === 'Thumbs.db') continue
      const abs = path.join(absDir, item.name)
      const rel = relDir ? `${relDir}/${item.name}` : item.name
      if (item.isDirectory()) {
        entries.push({ name: `${rel}/`, abs, isDir: true })
        walk(abs, rel)
      } else if (item.isFile()) {
        entries.push({ name: rel, abs, isDir: false })
      }
    }
  }
  walk(baseDir, rootName)
  return entries
}

function createZip(entries) {
  const localChunks = []
  const centralChunks = []
  let offset = 0

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8')
    const stat = fs.statSync(entry.abs)
    const { time, day } = toDosDateTime(stat.mtime)

    let raw = Buffer.alloc(0)
    let data = raw
    let method = 0
    if (!entry.isDir) {
      raw = fs.readFileSync(entry.abs)
      const deflated = zlib.deflateRawSync(raw, { level: 9 })
      if (deflated.length < raw.length) {
        data = deflated
        method = 8
      } else {
        data = raw
      }
    }
    const crc = entry.isDir ? 0 : crc32(raw)

    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0) // local file header signature
    local.writeUInt16LE(20, 4) // version needed
    local.writeUInt16LE(0x0800, 6) // UTF-8 filename flag
    local.writeUInt16LE(method, 8)
    local.writeUInt16LE(time, 10)
    local.writeUInt16LE(day, 12)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(data.length, 18)
    local.writeUInt32LE(raw.length, 22)
    local.writeUInt16LE(nameBuf.length, 26)
    local.writeUInt16LE(0, 28) // extra length
    localChunks.push(local, nameBuf, data)

    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0) // central directory header signature
    central.writeUInt16LE(0x0314, 4) // version made by (Unix, 2.0)
    central.writeUInt16LE(20, 6) // version needed
    central.writeUInt16LE(0x0800, 8) // UTF-8 filename flag
    central.writeUInt16LE(method, 10)
    central.writeUInt16LE(time, 12)
    central.writeUInt16LE(day, 14)
    central.writeUInt32LE(crc, 16)
    central.writeUInt32LE(data.length, 20)
    central.writeUInt32LE(raw.length, 24)
    central.writeUInt16LE(nameBuf.length, 28)
    central.writeUInt16LE(0, 30) // extra length
    central.writeUInt16LE(0, 32) // comment length
    central.writeUInt16LE(0, 34) // disk number start
    central.writeUInt16LE(0, 36) // internal attributes
    central.writeUInt32LE(entry.isDir ? 0x41ed0010 : 0x81a40000, 38) // unix mode << 16
    central.writeUInt32LE(offset, 42)
    centralChunks.push(central, nameBuf)

    offset += local.length + nameBuf.length + data.length
  }

  const centralSize = centralChunks.reduce((sum, buf) => sum + buf.length, 0)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0) // end of central directory signature
  eocd.writeUInt16LE(0, 4) // disk number
  eocd.writeUInt16LE(0, 6) // central directory disk
  eocd.writeUInt16LE(entries.length, 8)
  eocd.writeUInt16LE(entries.length, 10)
  eocd.writeUInt32LE(centralSize, 12)
  eocd.writeUInt32LE(offset, 16)
  eocd.writeUInt16LE(0, 20) // comment length

  return Buffer.concat([...localChunks, ...centralChunks, eocd])
}

function main() {
  // 打包前先校验，避免产出不合格的主题包
  try {
    execFileSync(process.execPath, [path.join(SCRIPT_DIR, 'validate-themes.mjs')], { stdio: 'inherit' })
  } catch {
    console.error('\n校验未通过，已中止打包。')
    process.exit(1)
  }

  const pkgDirs = fs
    .readdirSync(PACKAGES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => path.join(PACKAGES_DIR, entry.name))
    .sort()
  fs.mkdirSync(DIST_DIR, { recursive: true })

  console.log('\n开始打包主题 ZIP...')
  for (const pkgDir of pkgDirs) {
    const srcDir = path.join(pkgDir, 'src')
    const themeMeta = JSON.parse(fs.readFileSync(path.join(srcDir, 'theme.json'), 'utf8'))
    const outFile = path.join(DIST_DIR, `${themeMeta.id}-v${themeMeta.version || '0.0.0'}.zip`)
    const entries = collectEntries(srcDir, 'src')
    const zipBuffer = createZip(entries)
    fs.writeFileSync(outFile, zipBuffer)
    const fileCount = entries.filter((entry) => !entry.isDir).length
    console.log(`✓ ${path.relative(ROOT, outFile)}  (${fileCount} 个文件, ${(zipBuffer.length / 1024).toFixed(1)} KB)`)
  }
  console.log(`\n打包完成，产物位于 ${path.relative(ROOT, DIST_DIR)}/`)
}

main()
