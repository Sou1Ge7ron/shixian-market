export const categories = [
  { id: 'digital', name: '数码电子', icon: 'camera', tone: 'yellow' },
  { id: 'fashion', name: '服饰鞋包', icon: 'bag', tone: 'pink' },
  { id: 'books', name: '书籍教材', icon: 'book', tone: 'green' },
  { id: 'home', name: '生活用品', icon: 'lamp', tone: 'blue' },
  { id: 'other', name: '其他闲置', icon: 'box', tone: 'lilac' }
]
export const conditions = ['全新', '几乎全新', '轻微使用', '明显使用']
export const deliveryOptions = ['当面自提', '快递邮寄', '自提或邮寄']
export const categoryName = (id) => categories.find((category) => category.id === id)?.name || '其他闲置'
export const formatPrice = (cents) => (Number(cents) / 100).toFixed(2).replace(/\.?0+$/, '')

export function validateAccount(form, registering) {
  if (!/^[a-zA-Z0-9_]{4,20}$/.test(form.username.trim())) return '账号需为 4～20 位字母、数字或下划线'
  if (form.password.length < 8 || form.password.length > 64) return '密码需为 8～64 位'
  if (registering && form.nickname.trim().length < 2) return '昵称至少 2 个字'
  if (registering && form.password !== form.confirm) return '两次输入的密码不一致'
  return ''
}

export function validateListing(form) {
  if (form.title.trim().length < 2) return '标题至少 2 个字'
  if (!categories.some((category) => category.id === form.category)) return '请选择分类'
  if (!conditions.includes(form.condition)) return '请选择成色'
  if (!deliveryOptions.includes(form.delivery)) return '请选择交付方式'
  if (!/^(?:0|[1-9]\d{0,4})(?:\.\d{1,2})?$/.test(form.price.trim()) || Number(form.price) <= 0) {
    return '请输入 0.01～99999.99 元的价格'
  }
  if (form.description.trim().length < 5) return '描述至少 5 个字'
  if (!form.images.length) return '请添加至少 1 张商品图片'
  return ''
}
