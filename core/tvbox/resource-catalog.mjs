export const RESOURCE_CATALOG_URL = 'https://localcinema-zaiming11.netlify.app/tvbox/resources.json'
export const RESOURCE_CATALOG_CACHE_KEY = 'localvideo_tvbox_resource_catalog_v1'
export const MAX_CATALOG_LENGTH = 256 * 1024
const statuses = new Set(['valid', 'unsupported', 'unreachable'])

export function parseResourceCatalog(input, URLType = URL) {
  if (typeof input === 'string') {
    if (input.length > MAX_CATALOG_LENGTH) throw new Error('资源清单文件过大')
    try { input = JSON.parse(input) } catch { throw new Error('资源清单不是有效的 JSON') }
  }
  const entries = input?.resources
  if (input?.schemaVersion !== 1 || !Array.isArray(entries) || !entries.length || entries.length > 300) {
    throw new Error('资源清单格式不正确（需要 schemaVersion: 1 和 1–300 项 resources）')
  }
  const seen = new Set()
  const resources = entries.map((item, index) => {
    const name = typeof item?.name === 'string' ? item.name.trim() : ''
    const rawUrl = typeof item?.url === 'string' ? item.url.trim() : ''
    let address
    try { if (/^https?:\/\//i.test(rawUrl) && rawUrl.length <= 4096) address = new URLType(rawUrl) } catch { /* Report the invalid entry below. */ }
    if (!name || name.length > 120 || !address?.hostname || address.username || address.password || /[\x00-\x20]/.test(rawUrl)) {
      throw new Error(`第 ${index + 1} 项的名称或 HTTP(S) 地址无效`)
    }
    if (seen.has(address.href)) throw new Error(`第 ${index + 1} 项的地址重复`)
    seen.add(address.href)
    const source = item.validation
    const validStatus = statuses.has(source?.status) && Number.isFinite(source.checkedAt) && source.checkedAt > 0
    const validation = validStatus ? {
      status: source.status, checkedAt: source.checkedAt,
      label: typeof source.label === 'string' ? source.label.slice(0, 40) : '已验证',
      detail: typeof source.detail === 'string' ? source.detail.slice(0, 350) : ''
    } : { status: 'unchecked', checkedAt: 0, label: '未验证', detail: '可点击「验证有效性」检查此资源。' }
    return { name, url: rawUrl, public: item.public === true, validation }
  })
  return { schemaVersion: 1, resources }
}

export function fetchResourceCatalog(request, URLType, now = Date.now) {
  return new Promise((resolve, reject) => {
    request({
      url: `${RESOURCE_CATALOG_URL}?t=${now()}`,
      method: 'GET', timeout: 12000, dataType: 'text',
      success: result => {
        if (result.statusCode !== 200) return reject(new Error(`服务器返回 HTTP ${result.statusCode}`))
        try { resolve(parseResourceCatalog(result.data, URLType)) } catch (error) { reject(error) }
      },
      fail: () => reject(new Error('无法连接 Netlify，请检查网络后重试'))
    })
  })
}
