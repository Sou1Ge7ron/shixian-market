import { demoListings } from './demo-data'

const userKey = 'shixian_demo_users'
const listingsKey = 'shixian_demo_listings'
const sampleUser = { uid: 'local-student', username: 'student', nickname: '小拾同学' }

const read = (key, fallback) => uni.getStorageSync(key) || fallback
const save = (key, data) => uni.setStorageSync(key, data)
const fail = (message, code) => Object.assign(new Error(message), { code })

// 演示账号的凭据只供本机课堂预览。真实账号由云端处理。
function demoPasswordCode(password) {
  let value = 2166136261
  for (let index = 0; index < password.length; index += 1) {
    value = Math.imul(value ^ password.charCodeAt(index), 16777619)
  }
  return value >>> 0
}

function requireUser(user) {
  if (!user?.uid) throw fail('请先登录', 'LOGIN_REQUIRED')
  return user
}

export async function demoRequest(action, args, user) {
  if (action === 'login' || action === 'register') {
    const accounts = read(userKey, [])
    const username = args.username.trim().toLowerCase()
    const existing = [sampleUser, ...accounts].find((entry) => entry.username === username)
    const passwordCode = demoPasswordCode(args.password)

    if (action === 'register') {
      if (existing) throw fail('账号已存在')
      const profile = { uid: 'local-' + username, username, nickname: args.nickname.trim() }
      save(userKey, [...accounts, { ...profile, passwordCode }])
      return { user: profile }
    }

    const expectedCode = existing === sampleUser ? demoPasswordCode('Student123') : existing?.passwordCode
    if (!existing || expectedCode !== passwordCode) throw fail('账号或密码错误')
    return { user: { uid: existing.uid, username, nickname: existing.nickname } }
  }

  const local = read(listingsKey, [])
  if (action === 'list' || action === 'mine') {
    const keyword = (args.keyword || '').toLowerCase()
    const pool = action === 'mine'
      ? local.filter((item) => item.ownerId === requireUser(user).uid)
      : [...local, ...demoListings]
    const matches = pool.filter((item) => (!args.category || item.category === args.category)
      && (!keyword || item.title.toLowerCase().includes(keyword)))
    matches.sort((a, b) => args.sort === 'price' ? a.priceCents - b.priceCents || b.createdAt - a.createdAt : b.createdAt - a.createdAt)
    const start = (args.page - 1) * args.pageSize
    return { items: matches.slice(start, start + args.pageSize), hasMore: start + args.pageSize < matches.length }
  }

  const item = [...local, ...demoListings].find((listing) => listing._id === args.id)
  if (action === 'editDetail') {
    if (!item || item.ownerId !== requireUser(user).uid) throw fail('商品不存在或你无权操作', 'NOT_FOUND')
    return { item }
  }
  if (action === 'detail') {
    if (!item) throw fail('商品已删除或不存在', 'NOT_FOUND')
    return { item }
  }
  const owner = requireUser(user)
  if (action === 'create') {
    const id = 'local-' + Date.now() + '-' + Math.random().toString(36).slice(2, 9)
    save(listingsKey, [{ ...args.listing, _id: id, ownerId: owner.uid, seller: owner.nickname, createdAt: Date.now(), updatedAt: Date.now() }, ...local])
    return { id }
  }
  if (!item || item.ownerId !== owner.uid) throw fail('商品不存在或你无权操作', 'NOT_FOUND')
  if (action === 'update') {
    save(listingsKey, local.map((listing) => listing._id === args.id ? { ...listing, ...args.listing, updatedAt: Date.now() } : listing))
    return { id: args.id }
  }
  if (action === 'remove') {
    save(listingsKey, local.filter((listing) => listing._id !== args.id))
    return {}
  }
  throw fail('未知操作')
}

