const { createHash, randomBytes, scrypt, timingSafeEqual } = require('node:crypto')
const { promisify } = require('node:util')
const uniId = require('uni-id-common')
const { BusinessError, accountValues, listingValues, listingId, listOptions, textValue } = require('./validation')

const database = uniCloud.database()
const users = database.collection('uni-id-users')
const listings = database.collection('shixian-listings')
const deriveKey = promisify(scrypt)
const dummySalt = '00000000000000000000000000000000'

const cardFields = {
  _id: 1, ownerId: 1, title: 1, category: 1, condition: 1,
  priceCents: 1, delivery: 1, images: 1, seller: 1, createdAt: 1, updatedAt: 1
}
const detailFields = { ...cardFields, description: 1 }

function profile(user) {
  return { uid: user._id, username: user.username, nickname: user.nickname }
}

async function authenticate(action, event, identity) {
  const { username, password } = accountValues(event)
  const uid = createHash('sha256').update('shixian:' + username).digest('hex').slice(0, 24)
  const userDocument = users.doc(uid)
  const existing = (await userDocument.get()).data[0]
  let user = existing

  if (action === 'register') {
    if (existing) throw new BusinessError('账号已存在', 'ACCOUNT_EXISTS')
    const nickname = textValue(event.nickname, 2, 16, '昵称')
    const salt = randomBytes(16).toString('hex')
    const key = await deriveKey(password, salt, 64)
    user = {
      _id: uid, username, nickname, salt, password: key.toString('hex'),
      status: 0, role: [], token: [], register_date: Date.now(), source: 'shixian'
    }
    try {
      await users.add(user)
    } catch (problem) {
      if ((await userDocument.get()).data[0]) throw new BusinessError('账号已存在', 'ACCOUNT_EXISTS')
      throw problem
    }
  } else {
    const key = await deriveKey(password, existing?.salt || dummySalt, 64)
    const expected = Buffer.from(existing?.password || '0'.repeat(128), 'hex')
    if (!existing || existing.source !== 'shixian' || expected.length !== key.length || !timingSafeEqual(expected, key)) {
      throw new BusinessError('账号或密码错误', 'BAD_CREDENTIALS')
    }
    if (existing.status !== 0) throw new BusinessError('账号暂不可用', 'ACCOUNT_UNAVAILABLE')
  }
  const result = await identity.createToken({ uid, role: [], permission: [] })
  if (result.errCode || !result.token) throw new BusinessError('登录失败，请重试', 'AUTH_FAILED')
  return { user: profile(user), token: result.token, tokenExpired: result.tokenExpired }
}

async function requireUser(identity, token) {
  if (typeof token !== 'string' || !token || token.length > 2048) throw new BusinessError('请先登录', 'LOGIN_REQUIRED')
  const claims = await identity.checkToken(token, { autoRefresh: false })
  if (claims.errCode || !claims.uid) throw new BusinessError('登录已失效，请重新登录', 'LOGIN_REQUIRED')
  const user = (await users.doc(claims.uid).field({ username: 1, nickname: 1, source: 1, status: 1, token: 1 }).get()).data[0]
  if (!user || user.source !== 'shixian' || user.status !== 0 || !user.token?.includes(token)) {
    throw new BusinessError('登录已失效，请重新登录', 'LOGIN_REQUIRED')
  }
  return user
}

async function uploadImage(event, uid) {
  const { extension, content } = event
  const maxBytes = 5 * 1024 * 1024
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(extension) || typeof content !== 'string' ||
      content.length > 4 * Math.ceil(maxBytes / 3) || !/^[a-z0-9+/]+={0,2}$/i.test(content)) {
    throw new BusinessError('请选择 5 MB 以内的 JPG、PNG 或 WebP 图片')
  }
  const fileContent = Buffer.from(content, 'base64')
  const jpeg = fileContent.subarray(0, 3).equals(Buffer.from([255, 216, 255]))
  const png = fileContent.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  const webp = fileContent.toString('ascii', 0, 4) === 'RIFF' && fileContent.toString('ascii', 8, 12) === 'WEBP'
  if (fileContent.length > maxBytes || !(extension === 'png' ? png : extension === 'webp' ? webp : jpeg)) {
    throw new BusinessError('图片格式或大小有误，请重新选择')
  }
  const cloudPath = 'shixian/' + uid + '/' + randomBytes(16).toString('hex') + '.' + extension
  const result = await uniCloud.uploadFile({ cloudPath, fileContent })
  if (!result.fileID) throw new BusinessError('图片上传失败，请重试', 'UPLOAD_FAILED')
  return { fileId: result.fileID }
}

async function fileURLs(ids) {
  if (!ids.length) return new Map()
  const result = await uniCloud.getTempFileURL({ fileList: [...new Set(ids)] })
  return new Map((result.fileList || []).filter((file) => file.tempFileURL).map((file) => [file.fileID, file.tempFileURL]))
}

async function resolveImages(items, editing = false) {
  const files = await fileURLs(items.flatMap((item) => item.images))
  return items.map((item) => ({
    ...item,
    ...(editing ? { imageIds: item.images } : {}),
    images: item.images.map((id) => files.get(id) || '')
  }))
}

async function list(event, ownerId) {
  const { page, pageSize, sort, category, search } = listOptions(event)
  const filter = {}
  if (ownerId) filter.ownerId = ownerId
  if (category) filter.category = category
  if (search) filter.titleLower = new RegExp(search)
  const order = sort === 'price' ? { priceCents: 1, createdAt: -1, _id: -1 } : { createdAt: -1, _id: -1 }
  let query = listings.aggregate().match(filter).sort(order)
  if (page > 1) query = query.skip((page - 1) * pageSize)
  const { data } = await query.limit(pageSize + 1).project(cardFields).end()
  return { items: await resolveImages(data.slice(0, pageSize)), hasMore: data.length > pageSize }
}

async function detail(id, ownerId) {
  const filter = { _id: listingId(id) }
  if (ownerId) filter.ownerId = ownerId
  const { data } = await listings.where(filter).field(detailFields).limit(1).get()
  if (!data.length) throw new BusinessError('商品不存在或你无权操作', 'NOT_FOUND')
  const [item] = await resolveImages(data, Boolean(ownerId))
  return { item }
}

async function writeListing(event, user) {
  const creating = event.action === 'create'
  const value = listingValues(event.listing, user._id)
  const files = await fileURLs(value.images)
  if (value.images.some((id) => !files.has(id))) throw new BusinessError('部分图片无法读取，请重新上传')
  const now = Date.now()
  if (creating) {
    const result = await listings.add({ ...value, ownerId: user._id, seller: user.nickname, createdAt: now, updatedAt: now })
    return { id: result.id }
  }
  const id = listingId(event.id)
  const owned = listings.where({ _id: id, ownerId: user._id })
  if (!(await owned.count()).total) throw new BusinessError('商品不存在或你无权操作', 'NOT_FOUND')
  const result = await owned.update({ ...value, updatedAt: now })
  if (result.updated === 0) throw new BusinessError('商品不存在或你无权操作', 'NOT_FOUND')
  return { id }
}

exports.main = async function (event, context) {
  try {
    const { action, uniIdToken } = event
    if (action === 'list') return { errCode: 0, ...await list(event) }
    if (action === 'detail') return { errCode: 0, ...await detail(event.id) }
    const config = require('./identity.local.json')
    const identity = uniId.createInstance({ context, config })
    if (action === 'register' || action === 'login') {
      return { errCode: 0, ...await authenticate(action, event, identity) }
    }
    const user = await requireUser(identity, uniIdToken)
    switch (action) {
      case 'uploadImage':
        return { errCode: 0, ...await uploadImage(event, user._id) }
      case 'mine':
        return { errCode: 0, ...await list(event, user._id) }
      case 'editDetail':
        return { errCode: 0, ...await detail(event.id, user._id) }
      case 'create':
      case 'update':
        return { errCode: 0, ...await writeListing(event, user) }
      case 'remove': {
        const where = { _id: listingId(event.id), ownerId: user._id }
        const result = await listings.where(where).remove()
        if (!result.deleted) throw new BusinessError('商品不存在或你无权操作', 'NOT_FOUND')
        return { errCode: 0 }
      }
      case 'logout':
        await users.doc(user._id).update({ token: database.command.pull(uniIdToken) })
        return { errCode: 0 }
      default:
        throw new BusinessError('无法识别的操作')
    }
  } catch (problem) {
    if (problem instanceof BusinessError) return { errCode: problem.code, errMsg: problem.message }
    console.error('shixian-market', event?.action, problem?.code || problem?.errCode, problem?.message)
    return { errCode: 'SERVER_ERROR', errMsg: '服务暂不可用，请稍后重试' }
  }
}

