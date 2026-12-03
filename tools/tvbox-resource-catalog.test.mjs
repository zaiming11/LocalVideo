import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { UniversalURL } from '../core/tvbox/vendor.mjs'
import { parseResourceCatalog, fetchResourceCatalog, RESOURCE_CATALOG_URL } from '../core/tvbox/resource-catalog.mjs'

const item = { name: '测试资源', url: 'https://example.com/config.json', public: true }
const catalog = (...resources) => ({ schemaVersion: 1, resources })

test('the upload catalog parses in the server and the app, and preserves explicit default visibility', async () => {
  const text = await readFile(new URL('../netlify/tvbox-resources.json', import.meta.url), 'utf8')
  const parsed = parseResourceCatalog(text)
  assert.deepEqual(parseResourceCatalog(text, UniversalURL), parsed)
  assert.deepEqual(parsed.resources.filter(resource => resource.public).map(resource => resource.url),
    JSON.parse(text).resources.filter(resource => resource.public === true).map(resource => resource.url.trim()))
  assert.equal(parseResourceCatalog(JSON.stringify(parsed), UniversalURL).resources.length, parsed.resources.length)
})

test('a partially invalid or non-catalog response cannot replace the current list', () => {
  assert.throws(() => parseResourceCatalog('<!DOCTYPE html>'), /JSON/)
  assert.throws(() => parseResourceCatalog(catalog()), /格式/)
  assert.throws(() => parseResourceCatalog(catalog(item, { ...item, url: 'https://EXAMPLE.COM/config.json' })), /重复/)
  assert.throws(() => parseResourceCatalog(catalog(item, { name: '带密码的地址', url: 'https://user:pass@example.com/' })), /地址无效/)
  const parsed = parseResourceCatalog(catalog(item, { name: '新源', url: 'http://example.com/live.m3u' }))
  assert.equal(parsed.resources[0].validation.label, '未验证')
  assert.equal(parsed.resources[1].public, false)
})

test('the manual refresh bypasses cache and rejects HTTP and network failures', async () => {
  const parsed = await fetchResourceCatalog(options => {
    assert.equal(options.url, `${RESOURCE_CATALOG_URL}?t=42`)
    assert.equal(options.dataType, 'text')
    options.success({ statusCode: 200, data: JSON.stringify(catalog(item)) })
  }, UniversalURL, () => 42)
  assert.equal(parsed.resources[0].url, item.url)
  await assert.rejects(fetchResourceCatalog(({ success }) => success({ statusCode: 503 })), /HTTP 503/)
  await assert.rejects(fetchResourceCatalog(({ fail }) => fail()), /无法连接/)
})
