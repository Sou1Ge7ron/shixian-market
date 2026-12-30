const test = require('node:test')
const assert = require('node:assert/strict')
const Module = require('node:module')
const { accountValues, listingValues, listOptions } = require('../uniCloud-alipay/cloudfunctions/shixian-market/validation')

const fakeOwner = 'abcdef0123456789abcdef01'
const photo = (ownerId) => 'cloud://fixture/shixian/' + ownerId + '/photo.jpg'
const product = (ownerId, extra = {}) => ({
  title: '学生书包', description: '没有破损，校门口自取。', category: 'fashion',
  condition: '轻微使用', priceCents: 2000, delivery: '当面自提', images: [photo(ownerId)], ...extra
})

test('账号规范化并拒绝非法账号、短密码', () => {
  assert.equal(accountValues({ username: ' Alice_1 ', password: 'DemoPass123' }).username, 'alice_1')
  assert.throws(() => accountValues({ username: '中学生用户', password: 'DemoPass123' }), /字母/)
  assert.throws(() => accountValues({ username: 'alice1', password: '123' }), /密码/)
})

test('商品价格、图片数量、图片命名空间和分类由服务端校验', () => {
  assert.equal(listingValues(product(fakeOwner), fakeOwner).priceCents, 2000)
  for (const priceCents of [0, -1, 1.5, 10000000, '500']) {
    assert.throws(() => listingValues(product(fakeOwner, { priceCents }), fakeOwner), /价格/)
  }
  for (const images of [[], ['https://example.invalid/a.png'], [photo('someoneelse')], Array(4).fill(photo(fakeOwner))]) {
    assert.throws(() => listingValues(product(fakeOwner, { images }), fakeOwner), /图片/)
  }
  assert.throws(() => listingValues(product(fakeOwner, { category: 'wrong' }), fakeOwner), /分类/)
})

test('关键词按字面匹配，分页输入有上限', () => {
  const { search } = listOptions({ keyword: ' .*[A] ', page: 2, pageSize: 4 })
  assert.ok(new RegExp(search).test('abc.*[a]'))
  assert.equal(new RegExp(search).test('abcaaa'), false)
  assert.throws(() => listOptions({ page: 0 }), /分页/)
  assert.throws(() => listOptions({ pageSize: 21 }), /分页/)
  assert.throws(() => listOptions({ keyword: 'a'.repeat(41) }), /分页/)
})

test('云函数通过真实 uni-id-common 校验身份，完成分类分页、增删改查、越权拦截与退出', async () => {
  const tables = new Map()
  let serial = 0
  const pulled = Symbol('pull')
  class Query {
    constructor(table) { this.table = table; this.offset = 0; this.size = 100 }
    where(where) { const query = new Query(this.table); query.filter = where; return query }
    doc(id) { return this.where({ _id: id }) }
    field(fields) { this.fields = fields; return this }
    project(fields) { return this.field(fields) }
    limit(size) { this.size = size; return this }
    skip(offset) { this.offset = offset; return this }
    aggregate() { return new Query(this.table) }
    match(where) { return this.where(where) }
    sort(order) { this.order = order; return this }
    end() { return this.get() }
    matching() {
      return [...this.table.values()].filter((item) => Object.entries(this.filter || {}).every(([key, value]) =>
        value instanceof RegExp ? value.test(item[key]) : item[key] === value))
    }
    async get() {
      const items = this.matching()
      if (this.order) items.sort((a, b) => {
        for (const [field, direction] of Object.entries(this.order)) {
          if (a[field] !== b[field]) return (a[field] > b[field] ? 1 : -1) * direction
        }
        return 0
      })
      return { data: items.slice(this.offset, this.offset + this.size).map((item) =>
        this.fields ? Object.fromEntries(Object.entries(item).filter(([key]) => key === '_id' || this.fields[key])) : { ...item }) }
    }
    async count() { return { total: this.matching().length } }
    async add(value) {
      const id = value._id || 'id-' + ++serial
      if (this.table.has(id)) throw new Error('Duplicate')
      this.table.set(id, { ...value, _id: id })
      return { id }
    }
    async update(values) {
      const matched = this.matching()
      for (const item of matched) {
        for (const [key, value] of Object.entries(values)) {
          item[key] = value?.[pulled] ? item[key].filter((entry) => entry !== value[pulled]) : value
        }
      }
      return { updated: matched.length }
    }
    async remove() {
      const matched = this.matching()
      for (const item of matched) this.table.delete(item._id)
      return { deleted: matched.length }
    }
  }
  global.uniCloud = {
    database: () => ({
      command: { pull: (value) => ({ [pulled]: value }) },
      collection(name) {
        if (!tables.has(name)) tables.set(name, new Map())
        return new Query(tables.get(name))
      }
    }),
    initI18n: ({ locale }) => ({ locale, setLocale() {}, t: (key) => key }),
    uploadFile: async ({ cloudPath }) => ({ fileID: 'cloud://fixture/' + cloudPath }),
    getTempFileURL: async ({ fileList }) => ({ fileList: fileList.map((fileID) => ({ fileID, tempFileURL: 'https://images.invalid/preview.jpg' })) })
  }
  const originalLoad = Module._load
  Module._load = function (name, ...args) {
    if (name === 'uni-config-center') return () => ({ hasFile: () => false })
    if (name === './identity.local.json') return { tokenSecret: 'test-fixture-key-only', tokenExpiresIn: 7200 }
    if (name === 'uni-id-common') return require('../uni_modules/uni-id-common/uniCloud/cloudfunctions/common/uni-id-common')
    return originalLoad.call(this, name, ...args)
  }
  try {
    const { main } = require('../uniCloud-alipay/cloudfunctions/shixian-market')
    const context = { APPID: '__UNI__65E90F2', PLATFORM: 'h5', LOCALE: 'zh-Hans', CLIENTIP: '127.0.0.1' }
    const invoke = (action, args = {}, uniIdToken) => main({ action, ...args, uniIdToken }, context)
    const account = { username: 'seller', nickname: '拾闲同学', password: 'DemoPass123' }
    const first = await invoke('register', account)
    assert.equal(first.errCode, 0)
    assert.equal((await invoke('register', account)).errCode, 'ACCOUNT_EXISTS')
    assert.equal((await invoke('login', { ...account, password: 'wrongpassword' })).errCode, 'BAD_CREDENTIALS')
    const loggedIn = await invoke('login', account)
    assert.equal(loggedIn.errCode, 0)
    assert.notEqual(tables.get('uni-id-users').get(first.user.uid).password, account.password)
    const token = loggedIn.token
    const owner = first.user.uid
    const bytes = Buffer.from([255, 216, 255, 0]).toString('base64')
    assert.equal((await invoke('uploadImage', { extension: 'jpg', content: bytes })).errCode, 'LOGIN_REQUIRED')
    assert.equal((await invoke('uploadImage', { extension: 'jpg', content: 'dGV4dA==' }, token)).errCode, 'INVALID_INPUT')
    const upload = await invoke('uploadImage', { extension: 'jpg', content: bytes }, token)
    assert.equal(upload.errCode, 0)
    assert.ok(upload.fileId.startsWith('cloud://fixture/shixian/' + owner + '/'))
    const outsider = await invoke('register', { ...account, username: 'buyer' })
    assert.equal((await invoke('create', { listing: product(owner) })).errCode, 'LOGIN_REQUIRED')
    const created = await invoke('create', { listing: product(owner) }, token)
    assert.equal(created.errCode, 0)
    const second = await invoke('create', { listing: product(owner, { priceCents: 9900, title: '第二件书包' }) }, token)
    assert.equal(second.errCode, 0)
    const firstPage = await invoke('list', { category: 'fashion', keyword: '书包', sort: 'price', pageSize: 1 })
    const secondPage = await invoke('list', { category: 'fashion', keyword: '书包', sort: 'price', pageSize: 1, page: 2 })
    assert.deepEqual([firstPage.items[0]._id, firstPage.hasMore], [created.id, true])
    assert.deepEqual([secondPage.items[0]._id, secondPage.hasMore], [second.id, false])
    assert.equal((await invoke('mine', {}, outsider.token)).items.length, 0)
    assert.equal((await invoke('editDetail', { id: created.id }, outsider.token)).errCode, 'NOT_FOUND')
    assert.equal((await invoke('update', { id: created.id, listing: product(outsider.user.uid) }, outsider.token)).errCode, 'NOT_FOUND')
    assert.equal((await invoke('remove', { id: created.id }, outsider.token)).errCode, 'NOT_FOUND')
    assert.equal((await invoke('editDetail', { id: created.id }, token)).item.imageIds[0], photo(owner))
    assert.equal((await invoke('update', { id: created.id, listing: product(owner, { priceCents: 1000 }) }, token)).errCode, 0)
    assert.equal((await invoke('detail', { id: created.id })).item.priceCents, 1000)
    assert.equal((await invoke('remove', { id: created.id }, token)).errCode, 0)
    assert.equal((await invoke('detail', { id: created.id })).errCode, 'NOT_FOUND')
    assert.equal((await invoke('logout', {}, token)).errCode, 0)
    assert.equal((await invoke('mine', {}, token)).errCode, 'LOGIN_REQUIRED')
  } finally {
    Module._load = originalLoad
    delete global.uniCloud
  }
})

