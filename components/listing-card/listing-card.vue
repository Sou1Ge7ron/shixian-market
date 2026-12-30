<template>
  <view class="card panel" @tap="openListing(item._id)">
    <view class="photo-wrap">
      <image class="photo" :src="cover" mode="aspectFill" lazy-load @error="failed = true" />
      <text class="condition">{{ item.condition }}</text>
    </view>
    <view class="card-info">
      <text class="item-title">{{ item.title }}</text>
      <view class="card-bottom">
        <text class="price"><text class="currency">¥</text> {{ formatPrice(item.priceCents) }}</text>
        <text class="delivery">{{ item.delivery }}</text>
      </view>
      <view class="seller">
        <view class="seller-dot">{{ item.seller.slice(0, 1) }}</view><text>{{ item.seller }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import {
  computed,
  ref,
  watch
} from 'vue'
import {
  formatPrice
} from '../../shared/catalog'
import {
  openListing
} from '../../shared/navigation'

const props = defineProps({
  item: {
    type: Object,
    required: true
  }
})
const failed = ref(false)
watch(() => props.item.images[0], () => {
  failed.value = false
})
const cover = computed(() => failed.value || !props.item.images[0] ? '/static/ui/box.png' : props.item.images[0])
</script>

<style scoped>
.card {
  overflow: hidden;
  cursor: pointer;
}

.photo-wrap {
  position: relative;
  background: #eee9db;
  height: 270rpx;
}

.photo {
  display: block;
  width: 100%;
  height: 100%;
}

.condition {
  position: absolute;
  left: 14rpx;
  top: 14rpx;
  background: #fffdf5;
  color: #343027;
  border-radius: 999px;
  padding: 5rpx 13rpx;
  font-size: 21rpx;
  font-weight: 700;
}

.card-info {
  padding: 18rpx;
}

.item-title {
  display: block;
  font-size: 27rpx;
  font-weight: 750;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-bottom {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6rpx;
  margin-top: 6rpx;
}

.price {
  color: #bd431b;
  font-size: 36rpx;
  font-weight: 850;
  white-space: nowrap;
}

.currency {
  font-size: 24rpx;
}

.delivery {
  color: #726956;
  font-size: 20rpx;
  white-space: nowrap;
}

.seller {
  display: flex;
  align-items: center;
  gap: 9rpx;
  color: #70695a;
  font-size: 21rpx;
  margin-top: 10rpx;
}

.seller-dot {
  background: #f4e9cc;
  color: #65501b;
  border-radius: 50%;
  width: 32rpx;
  height: 32rpx;
  text-align: center;
  line-height: 32rpx;
}

@media (min-width: 720px) {
  .photo-wrap {
    height: 156px;
  }
}
</style>
