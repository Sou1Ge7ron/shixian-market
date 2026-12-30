<template>
  <view class="screen narrow">
    <view class="screen-head">
      <text class="title">发布闲置</text>
      <text class="muted">写清成色、价格和交付方式</text>
    </view>
    <listing-form v-if="session.user" :key="formVersion" @saved="published" />
    <view v-else class="panel guest">
      <text>登录后即可发布闲置</text>
      <button class="button-primary" @tap="openLogin(routes.publish)">去登录</button>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { openLogin, routes } from '../../shared/navigation'
import { useSessionStore } from '../../stores/session'

const session = useSessionStore()
const formVersion = ref(0)
onShow(() => session.signedIn())
function published() {
  formVersion.value += 1
  uni.showToast({ title: '发布成功', icon: 'success' })
  uni.navigateTo({ url: routes.mine })
}
</script>

<style scoped>
.guest { padding: 45rpx 30rpx; text-align: center; }
.guest button { margin: 22rpx auto 0; max-width: 260rpx; }
</style>
