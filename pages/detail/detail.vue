<template>
  <view class="screen narrow detail">
    <market-state v-if="!item" :loading="loading" :error="error" @retry="load" />
    <view v-else>
      <view class="gallery">
        <swiper class="slide" :indicator-dots="item.images.length > 1" @change="changeImage">
          <swiper-item v-for="(url, index) in item.images" :key="index">
            <image :src="url || '/static/ui/box.png'" mode="aspectFit" @tap="preview(index)" />
          </swiper-item>
        </swiper>
        <text class="gallery-count">{{ activeImage + 1 }}/{{ item.images.length }}</text>
      </view>
      <view class="panel overview">
        <text class="price"><text>¥</text> {{ formatPrice(item.priceCents) }}</text>
        <text class="item-title">{{ item.title }}</text>
        <view class="tags"><text>{{ categoryName(item.category) }}</text><text>{{ item.condition }}</text><text>{{ item.delivery }}</text></view>
      </view>
      <view class="panel description">
        <text class="label">商品描述</text>
        <text class="copy">{{ item.description }}</text>
      </view>
      <view class="panel seller">
        <view class="avatar">{{ item.seller.slice(0, 1) }}</view>
        <view><text class="seller-name">{{ item.seller }}</text><text class="muted">发布者</text></view>
      </view>
      <button v-if="session.user?.uid === item.ownerId" class="button-primary edit" @tap="openListing(item._id, true)">编辑这件闲置</button>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { useSessionStore } from '../../stores/session'
import { categoryName, formatPrice } from '../../shared/catalog'
import { openListing } from '../../shared/navigation'
import { showError } from '../../shared/api'

const session = useSessionStore()
const item = ref(null)
const loading = ref(false)
const error = ref('')
const activeImage = ref(0)
let id = ''
let version = -1

async function load() {
  item.value = null
  error.value = ''
  activeImage.value = 0
  if (!id || id.length > 100) {
    error.value = '商品参数有误'
    return
  }
  loading.value = true
  try {
    const result = await session.call('detail', { id })
    item.value = result.item
  } catch (problem) {
    error.value = showError(problem, '读取商品失败，请重试')
  } finally {
    loading.value = false
  }
}

function changeImage(event) { activeImage.value = event.detail.current }
function preview(index) {
  const current = item.value.images[index]
  if (current) uni.previewImage({ current, urls: item.value.images.filter(Boolean) })
}
onLoad((options) => { id = options?.id || '' })
onShow(() => {
  if (version === session.marketVersion) return
  version = session.marketVersion
  load()
})
</script>

<style scoped>
.gallery { position: relative; background: #e9e2d2; border-radius: 32rpx; overflow: hidden; }
.slide { height: 490rpx; }
.slide image { display: block; width: 100%; height: 100%; }
.gallery-count { position: absolute; right: 17rpx; bottom: 16rpx; padding: 5rpx 16rpx; border-radius: 999px; background: #29251ed9; color: #fff; font-size: 23rpx; pointer-events: none; }
.overview, .description, .seller { margin-top: 16rpx; padding: 24rpx; }
.price { display: block; font-size: 50rpx; font-weight: 850; color: #bd431b; }
.price text { font-size: 29rpx; }
.item-title { display: block; font-size: 39rpx; font-weight: 850; line-height: 1.2; margin: 4rpx 0 15rpx; }
.tags { display: flex; flex-wrap: wrap; gap: 9rpx; }
.tags text { background: #fff0bc; color: #604918; border-radius: 999px; padding: 6rpx 13rpx; font-size: 23rpx; }
.copy { display: block; white-space: pre-wrap; overflow-wrap: anywhere; }
.seller { display: flex; align-items: center; gap: 14rpx; }
.seller-name { display: block; font-weight: 700; }
.avatar { width: 67rpx; height: 67rpx; line-height: 67rpx; border-radius: 50%; text-align: center; background: #ffe074; font-weight: 800; }
.edit { width: 100%; margin-top: 19rpx; }
</style>
