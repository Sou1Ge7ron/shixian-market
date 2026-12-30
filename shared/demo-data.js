const products = [
  ['camera', '复古银色 CCD 数码相机', 'digital', 26800, '轻微使用', '相机小赵', '送腕带，开机和拍摄正常。机身边角有轻微使用痕迹，适合日常扫街。'],
  ['tote', '墨绿拼色帆布托特包', 'fashion', 3800, '几乎全新', '猫和晴天', '袋身干净，能放下 A4 课本和水杯。只背过两次，放着用不上。'],
  ['keyboard', '奶油色 68 键机械键盘', 'digital', 12900, '轻微使用', '橘子汽水', '有线机械键盘，附原装连接线和拔键器，按键测试正常。'],
  ['books', '三本周末闲读小书', 'books', 2600, '轻微使用', '图书馆阿白', '三本一起出，内页干净，书角有一点卷边。']
]

export const demoListings = products.map(([id, title, category, priceCents, condition, seller, description], index) => ({
  _id: 'demo-' + id,
  ownerId: 'seed',
  title, category, priceCents, condition, seller, description,
  images: ['/static/items/' + id + '.jpg'],
  delivery: index % 2 ? '自提或邮寄' : '当面自提',
  createdAt: Date.UTC(2026, 11, 7, 10 - index),
  updatedAt: Date.UTC(2026, 11, 7, 10 - index)
}))
