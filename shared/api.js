import { dataMode } from './config'
import { demoRequest } from './demo-api'

export const demoMode = dataMode === 'demo'

export async function request(action, args = {}, user = null) {
  if (demoMode) return demoRequest(action, args, user)
  const response = await uniCloud.callFunction({
    name: 'shixian-market',
    data: { action, ...args }
  })
  const result = response.result
  if (!result || result.errCode) {
    throw Object.assign(new Error(result?.errMsg || '服务暂不可用，请稍后重试'), { code: result?.errCode })
  }
  return result
}

export async function prepareImage(filePath, extension) {
  // #ifdef H5
  const response = await fetch(filePath)
  if (!response.ok) throw new Error('无法读取图片')
  const blob = await response.blob()
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('无法读取图片'))
    reader.readAsDataURL(blob)
  })
  if (demoMode) return dataUrl
  return (await request('uploadImage', { extension, content: dataUrl.split(',')[1] })).fileId
  // #endif
  // #ifdef MP-WEIXIN
  const files = uni.getFileSystemManager()
  if (!demoMode) {
    const content = await new Promise((resolve, reject) => {
      files.readFile({
        filePath,
        encoding: 'base64',
        success: (result) => resolve(result.data),
        fail: () => reject(new Error('无法读取图片'))
      })
    })
    return (await request('uploadImage', { extension, content })).fileId
  }
  return new Promise((resolve, reject) => {
    files.saveFile({
      tempFilePath: filePath,
      success: ({ savedFilePath }) => resolve(savedFilePath),
      fail: () => reject(new Error('无法保存演示图片'))
    })
  })
  // #endif
}

export function showError(error, fallback = '操作失败，请重试') {
  const message = error?.errMsg || error?.message || ''
  return message && /[\u3400-\u9fff]/.test(message) && message.length < 52 ? message : fallback
}

