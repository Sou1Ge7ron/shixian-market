<template>
  <view class="screen home">
    <view class="masthead">
      <view class="brand-mark"><image src="/static/ui/brand.png" mode="aspectFit" /></view>
      <view><text class="brand-name">拾闲集</text><text class="brand-note">校园二手市集</text></view>
    </view>

    <view class="hero">
      <view class="hero-copy">
        <text class="eyebrow">校园闲置交换</text>
        <view class="hero-title"><text>让闲置</text><text>再派上用场。</text></view>
        <button class="hero-button" @tap="openPublish">发个闲置 <text>↗</text></button>
      </view>
      <view class="hero-art" aria-hidden="true">
        <view class="hero-orbit"></view>
        <view class="hero-photo"><image src="/static/items/camera.jpg" mode="aspectFill" /></view>
        <view class="hero-star">✦</view>
        <view class="hero-sticker">↺</view>
      </view>
    </view>

    <view class="search" role="search">
      <image src="/static/ui/search.png" mode="aspectFit" />
      <input v-model="draftKeyword" confirm-type="search" maxlength="40" placeholder="搜闲置，例如相机、键盘、教材" aria-label="搜索闲置" @confirm="applySearch" />
      <button v-if="draftKeyword" class="clear-search" aria-label="清除搜索" @tap="clearSearch">×</button>
      <button class="search-button" @tap="applySearch">搜索</button>
    </view>

    <view class="categories">
      <view v-for="category in categories" :key="category.id" class="category" role="button" @tap="selectCategory(category.id)">
        <view class="category-icon" :class="[category.tone, { selected: category.id === activeCategory }]">
          <image :src="'/static/ui/' + category.icon + '.png'" mode="aspectFit" />
        </view>
        <text>{{ category.name }}</text>
      </view>
    </view>

    <view class="section-head">
      <view class="section-name"><view class="section-dot"></view>{{ heading }}</view>
      <view class="sort">
        <text :class="{ 'sort-active': sort === 'newest' }" @tap="setSort('newest')">最新</text>
        <text :class="{ 'sort-active': sort === 'price' }" @tap="setSort('price')">价格↑</text>
      </view>
    </view>
    <market-state v-if="!items.length" :loading="loading" :error="error" title="这里还没有闲置" message="试试其他分类或关键词" @retry="load(true)" />
    <view v-else class="products">
      <listing-card v-for="item in items" :key="item._id" :item="item" />
    </view>
    <view v-if="items.length" class="list-foot">
      <button v-if="hasMore" class="button-outline" :disabled="loading" @tap="load()">{{ loading ? '加载中…' : error ? '重试加载' : '加载更多' }}</button>
      <text v-else class="muted">已经逛到底啦</text>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { onShow, onReachBottom, onPullDownRefresh } from '@dcloudio/uni-app'
import { useSessionStore } from '../../stores/session'
import { categories, categoryName } from '../../shared/catalog'
import { routes } from '../../shared/navigation'
import { useListings } from '../../shared/use-listings'

const session = useSessionStore()
const draftKeyword = ref('')
const keyword = ref('')
const activeCategory = ref('')
const sort = ref('newest')
const heading = computed(() => keyword.value ? '搜索结果' : activeCategory.value ? categoryName(activeCategory.value) : '最新闲置')
const { items, error, loading, hasMore, load } = useListings('list', () => ({
  keyword: keyword.value, category: activeCategory.value, sort: sort.value
}), 4)
let version = -1

function openPublish() { uni.switchTab({ url: routes.publish }) }
function applySearch() {
  keyword.value = draftKeyword.value.trim()
  load(true)
}
function clearSearch() {
  draftKeyword.value = ''
  applySearch()
}
function selectCategory(id) {
  activeCategory.value = activeCategory.value === id ? '' : id
  load(true)
}
function setSort(value) {
  if (value === sort.value) return
  sort.value = value
  load(true)
}
onShow(() => {
  if (version === session.marketVersion) return
  version = session.marketVersion
  load(true)
})
onReachBottom(() => { if (!error.value) load() })
onPullDownRefresh(async () => {
  try { await load(true) } finally { uni.stopPullDownRefresh() }
})
</script>

<style scoped>
.masthead { display: flex; gap: 14rpx; align-items: center; padding: calc(var(--status-bar-height, 0px) + 18rpx) 0 24rpx; }
.brand-mark { display: flex; align-items: center; justify-content: center; width: 66rpx; height: 66rpx; border-radius: 21rpx; background: #ffd63c; }
.brand-mark image { width: 48rpx; height: 48rpx; }
.brand-name, .brand-note { display: block; }
.brand-name { font-size: 34rpx; font-weight: 900; line-height: 1.13; }
.brand-note { color: #72695a; font-size: 20rpx; margin-top: 3rpx; }
.hero {
  display: flex; align-items: center; justify-content: space-between; position: relative;
  overflow: hidden; min-height: 360rpx; border-radius: 34rpx;
  background: linear-gradient(125deg, #ffe57b, #ffcf39);
}
.hero-copy { position: relative; z-index: 2; padding: 36rpx; }
.hero-title { display: block; font-weight: 900; color: #2d2619; font-size: 53rpx; line-height: 1.14; letter-spacing: -1rpx; margin: 12rpx 0 24rpx; }
.hero-title text { display: block; }
.hero-button { color: #ffedaa; background: #2c261c; border-radius: 999px; padding: 12rpx 22rpx; line-height: 1.4; width: fit-content; font-size: 25rpx; }
.hero-button text { margin-left: 10rpx; }
.hero-art { position: absolute; right: -6rpx; width: 51%; height: 100%; pointer-events: none; }
.hero-orbit { position: absolute; width: 310rpx; height: 310rpx; border: 2px dashed #f7b91f; border-radius: 50%; top: 19rpx; right: 2rpx; }
.hero-photo {
  position: absolute; top: 50%; right: 38rpx; transform: translateY(-50%) rotate(10deg);
  width: 225rpx; height: 248rpx; padding: 10rpx 10rpx 28rpx; border-radius: 18rpx;
  background: #fffae8; box-shadow: 0 14rpx 30rpx #ad75113d;
}
.hero-photo image { width: 100%; height: 100%; border-radius: 10rpx; }
.hero-star { position: absolute; top: 34rpx; right: 22rpx; font-size: 53rpx; color: #fff9dc; }
.hero-sticker {
  position: absolute; bottom: 39rpx; right: 218rpx; width: 78rpx; height: 78rpx;
  border-radius: 50%; background: #f7f1c2; border: 2px solid #302a20; transform: rotate(-18deg);
  line-height: 70rpx; text-align: center; font-size: 56rpx; font-weight: 700;
}
.search { margin-top: 22rpx; gap: 12rpx; display: flex; align-items: center; padding: 8rpx 8rpx 8rpx 19rpx; border: 1px solid #ece2c6; background: #fffdf8; border-radius: 999px; }
.search image { width: 38rpx; height: 38rpx; flex: none; }
.search input { flex: 1; min-width: 0; height: 56rpx; font-size: 26rpx; }
.clear-search { background: transparent; color: #51493d; padding: 0 8rpx; line-height: 1.3; }
.search-button { padding: 10rpx 24rpx; background: #ffd63c; border-radius: 999px; font-size: 24rpx; font-weight: 700; line-height: 1.4; }
.categories { display: flex; justify-content: space-between; margin: 25rpx 0 32rpx; gap: 6rpx; }
.category { flex: 1; text-align: center; font-size: 23rpx; white-space: nowrap; cursor: pointer; }
.category-icon { display: flex; align-items: center; justify-content: center; width: 82rpx; height: 77rpx; border: 2px solid transparent; border-radius: 23rpx; margin: 0 auto 8rpx; }
.category-icon image { width: 47rpx; height: 47rpx; }
.category-icon.selected { border-color: #2e271b; }
.yellow { background: #ffebaa; } .pink { background: #f9dfd4; } .green { background: #e2eac9; }
.blue { background: #dfebf4; } .lilac { background: #ebe2f6; }
.section-head { display: flex; align-items: center; justify-content: space-between; gap: 16rpx; margin-bottom: 15rpx; }
.section-name { display: flex; align-items: center; gap: 12rpx; font-size: 35rpx; font-weight: 850; }
.section-dot { width: 14rpx; height: 30rpx; border-radius: 99px; background: #ffcc22; }
.sort { display: flex; gap: 5rpx; padding: 5rpx; background: #f0ecdf; border-radius: 999px; font-size: 23rpx; }
.sort text { padding: 6rpx 15rpx; border-radius: 999px; color: #625c4f; cursor: pointer; }
.sort .sort-active { color: #28241b; background: #fffdf7; font-weight: 700; }
.products { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16rpx; }
.list-foot { text-align: center; margin-top: 22rpx; }
.list-foot button { min-height: 66rpx; display: inline-flex; }
@media (min-width: 860px) {
  .products { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .hero { min-height: 255px; }
  .hero-art { right: 40px; }
}
</style>
