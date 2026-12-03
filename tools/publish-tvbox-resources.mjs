import { spawnSync } from 'node:child_process'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseResourceCatalog } from '../core/tvbox/resource-catalog.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const source = path.resolve(process.argv[2] || path.join(root, 'netlify/tvbox-resources.json'))
const cli = path.join(root, '.backup/netlify-cli/node_modules/netlify-cli/bin/run.js')
const expectedSite = 'e689e3e5-508c-40da-a3ef-cf4a189a6538'

try {
  const catalog = parseResourceCatalog(readFileSync(source, 'utf8'))
  const liveNames = catalog.resources.filter(item => item.name.startsWith('直播 · ')).map(item => item.name.slice('直播 · '.length).trim())
  if (!liveNames.length || liveNames.length > 24 || liveNames.length === catalog.resources.length || new Set(liveNames).size !== liveNames.length || catalog.resources.some(item => item.name === '直播 ·')) {
    throw new Error('共用目录须同时包含点播和 1–24 个不重名的直播源，直播名称用「直播 · 」开头')
  }
  const linked = JSON.parse(readFileSync(path.join(root, '.netlify/state.json'), 'utf8'))
  if (linked.siteId !== expectedSite) throw new Error('当前工作区没有绑定映序的 Netlify 站点')
  if (!existsSync(cli)) throw new Error('找不到本地 Netlify CLI，请先安装并登录项目使用的 Netlify CLI')
  const result = spawnSync(process.execPath, ['--use-system-ca', cli, 'blobs:set', 'tvbox-catalog', 'resources.json', '--input', source, '--force'], { cwd: root, stdio: 'inherit' })
  if (result.error || result.status !== 0) throw result.error || new Error('上传资源配置失败')
  console.log(`已上传 ${catalog.resources.length} 项资源；在应用设置点击「更新资源」即可同步。`)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
