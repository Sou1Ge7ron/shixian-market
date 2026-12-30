<template>
  <view class="screen narrow">
    <market-state v-if="!items.length" :loading="loading" :error="error" title="还没有发布闲置" message="发布后可在这里编辑或删除商品" @retry="refresh" />
    <view v-for="item in items" :key="item._id" class="panel row">
      <view class="item" @tap="openListing(item._id)">
        <image class="thumb" :src="item.images[0] || '/static/ui/box.png'" mode="aspectFill" />
        <view class="text">
          <text class="name">{{ item.title }}</text>
          <text class="muted">{{ categoryName(item.category) }} · {{ item.condition }}</text>
          <text class="price">¥ {{ formatPrice(item.priceCents) }}</text>
        </view>
      </view>
      <view class="actions">
        <button class="button-outline" :disabled="Boolean(removing)" @tap="remove(item)">删除</button>
        <button class="button-light" :disabled="Boolean(removing)" @tap="openListing(item._id, true)">编辑</button>
      </view>
    </view>
    <button v-if="items.length && hasMore" class="button-outline more" :disabled="loading" @tap="load()">{{ loading ? '加载中…' : error ? '重试加载' : '加载更多' }}</button>
    <button v-if="empty" class="button-primary more" @tap="openPublish">发布一件闲置</button>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow, onReachBottom } from '@dcloudio/uni-app'
import { useSessionStore } from '../../stores/session'
import { categoryName, formatPrice } from '../../shared/catalog'
import { openListing, routes } from '../../shared/navigation'
import { showError } from '../../shared/api'
import { useListings } from '../../shared/use-listings'

const session = useSessionStore()
const { items, error, loading, hasMore, empty, load } = useListings('mine')
const removing = ref('')
function refresh() {
  if (session.requireLogin(routes.mine)) load(true)
}
function openPublish() { uni.switchTab({ url: routes.publish }) }
onShow(refresh)
onReachBottom(() => { if (!error.value) load() })

async function remove(item) {
  if (removing.value) return
  removing.value = item._id
  try {
    const decision = await uni.showModal({ title: '删除闲置', content: '确定删除「' + item.title + '」吗？', confirmText: '删除', confirmColor: '#a73521' })
    if (!decision.confirm) return
    await session.call('remove', { id: item._id })
    session.markMarketChanged()
    await load(true)
    uni.showToast({ title: '已删除', icon: 'success' })
  } catch (problem) {
    uni.showToast({ title: showError(problem, '删除失败，请重试'), icon: 'none' })
  } finally {
    removing.value = ''
  }
}
</script>

<style scoped>
.row { padding: 20rpx; margin-bottom: 16rpx; }
.item { display: flex; gap: 18rpx; align-items: center; cursor: pointer; }
.thumb { width: 119rpx; height: 119rpx; flex: none; border-radius: 18rpx; background: #f0e9d8; }
.text text { display: block; }
.name { font-size: 30rpx; font-weight: 750; }
.price { color: #bd431b; font-size: 30rpx; font-weight: 800; }
.actions { display: flex; justify-content: flex-end; gap: 12rpx; margin-top: 15rpx; }
.actions button { min-height: 58rpx; }
.more { margin: 20rpx auto 0; min-height: 72rpx; }
</style>
