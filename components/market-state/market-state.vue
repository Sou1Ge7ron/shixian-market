<template>
  <view class="state panel">
    <view class="state-icon">{{ loading ? '…' : error ? '!' : '○' }}</view>
    <text class="state-title">{{ loading ? '正在加载' : error || title }}</text>
    <text v-if="message && !loading && !error" class="muted">{{ message }}</text>
    <button v-if="error && !loading" class="button-outline" @tap="$emit('retry')">重新加载</button>
  </view>
</template>

<script setup>
defineProps({
  loading: Boolean,
  error: String,
  title: {
    type: String,
    default: '这里还没有内容'
  },
  message: String
})
defineEmits(['retry'])
</script>

<style scoped>
.state {
  text-align: center;
  padding: 56rpx 28rpx;
}

.state-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  margin: 0 auto 20rpx;
  background: #fff0b5;
  font-size: 42rpx;
  font-weight: 700;
}

.state-title {
  display: block;
  font-weight: 700;
  margin-bottom: 8rpx;
}

.state button {
  margin: 20rpx auto 0;
  min-height: 62rpx;
  width: fit-content;
}
</style>
