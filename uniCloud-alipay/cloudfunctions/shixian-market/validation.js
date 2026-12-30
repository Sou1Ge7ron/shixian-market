const categories = ['digital', 'fashion', 'books', 'home', 'other']
const conditions = ['全新', '几乎全新', '轻微使用', '明显使用']
const deliveries = ['当面自提', '快递邮寄', '自提或邮寄']

class BusinessError extends Error {
  constructor(message, code = 'INVALID_INPUT') {
    super(message)
    this.code = code
  }
}

function textValue(value, min, max, label) {
  const trimmed = typeof value === 'string' ? value.trim() : ''
  if (trimmed.length < min || trimmed.length > max) {
    throw new BusinessError(label + '需为 ' + min + '～' + max + ' 个字符')
  }
  return trimmed
}

function accountValues(event) {
  const username = textValue(event.username, 4, 20, '账号').toLowerCase()
  if (!/^[a-z0-9_]+$/.test(username)) throw new BusinessError('账号只能使用字母、数字和下划线')
  if (typeof event.password !== 'string' || event.password.length < 8 || event.password.length > 64) {
    throw new BusinessError('密码需为 8～64 位')
  }
  return { username, password: event.password }
}

function listingValues(value, ownerId) {
  if (!value || typeof value !== 'object') throw new BusinessError('请填写商品内容')
  const title = textValue(value.title, 2, 40, '标题')
  const description = textValue(value.description, 5, 500, '描述')
  const { category, condition, delivery, priceCents, images } = value
  if (!categories.includes(category) || !conditions.includes(condition) || !deliveries.includes(delivery)) {
    throw new BusinessError('分类、成色或交付方式有误')
  }
  if (!Number.isInteger(priceCents) || priceCents < 1 || priceCents > 9999999) {
    throw new BusinessError('请输入 0.01～99999.99 元的价格')
  }
  const imagePath = new RegExp('^cloud://[^/]+/shixian/' + ownerId + '/[a-z0-9-]+\\.(jpe?g|png|webp)$', 'i')
  if (!Array.isArray(images) || !images.length || images.length > 3 ||
      images.some((id) => typeof id !== 'string' || id.length > 400 || !imagePath.test(id))) {
    throw new BusinessError('请选择本人上传的 1～3 张商品图片')
  }
  return { title, titleLower: title.toLowerCase(), description, category, condition, delivery, priceCents, images: [...new Set(images)] }
}

function listingId(value) {
  if (typeof value !== 'string' || !/^[a-z0-9_-]{1,100}$/i.test(value)) throw new BusinessError('商品参数有误')
  return value
}

function listOptions(event) {
  const { page = 1, pageSize = 8, sort = 'newest', category = '' } = event
  const keyword = typeof event.keyword === 'string' ? event.keyword.trim().toLowerCase() : ''
  if (!Number.isInteger(page) || page < 1 || page > 5000 || !Number.isInteger(pageSize) ||
      pageSize < 1 || pageSize > 20 || !['newest', 'price'].includes(sort) ||
      (category && !categories.includes(category)) || keyword.length > 40) {
    throw new BusinessError('筛选或分页参数有误')
  }
  const search = Array.from(keyword, (character) => '\\^$.*+?()[]{}|'.includes(character) ? '\\' + character : character).join('')
  return { page, pageSize, sort, category, search }
}

module.exports = { BusinessError, accountValues, listingValues, listingId, listOptions, textValue }

