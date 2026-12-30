const { randomBytes } = require('node:crypto')
const { writeFileSync } = require('node:fs')
const { join } = require('node:path')

const file = join(__dirname, '../uniCloud-alipay/cloudfunctions/shixian-market/identity.local.json')
const config = { tokenSecret: randomBytes(48).toString('hex'), tokenExpiresIn: 7200, maxTokenLength: 10 }
try {
  writeFileSync(file, JSON.stringify(config, null, 2) + '\n', { flag: 'wx' })
  console.log('已创建本地 uni-id 配置。')
} catch (error) {
  if (error.code !== 'EEXIST') throw error
  console.log('已有本地 uni-id 配置。')
}

