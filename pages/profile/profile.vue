<template>
  <view class="screen narrow profile">
    <view class="screen-head"><text class="title">我的</text></view>
    <view class="profile-card">
      <view class="avatar">{{ session.user?.nickname?.slice(0, 1) || '拾' }}</view>
      <view class="identity">
        <text class="name">{{ session.user?.nickname || '欢迎来到拾闲集' }}</text>
        <text v-if="session.user" class="account">@{{ session.user.username }}</text>
        <text v-else class="account">登录后就能发布和管理闲置</text>
      </view>
    </view>
    <view v-if="!session.user" class="guest-actions">
      <button class="button-primary" @tap="openLogin()">登录</button>
      <button class="button-outline" @tap="openRegister">注册</button>
    </view>
    <view class="panel profile-menu">
      <view class="menu-row" role="button" @tap="openMine"><text>我的发布</text><text class="muted">›</text></view>
      <view class="menu-row" role="button" @tap="openPublish"><text>发布闲置</text><text class="muted">›</text></view>
    </view>
    <button v-if="session.user" class="button-outline logout" :disabled="leaving" @tap="logout">退出登录</button>
    <text v-if="demoMode" class="demo-note muted">本地演示 · 数据仅保存在当前设备</text>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { demoMode } from '../../shared/api'
import { openLogin, routes } from '../../shared/navigation'
import { useSessionStore } from '../../stores/session'

const session = useSessionStore()
const leaving = ref(false)
onShow(() => session.signedIn())

function openRegister() { uni.navigateTo({ url: routes.register }) }
function openPublish() { uni.switchTab({ url: routes.publish }) }
function openMine() {
  if (session.requireLogin(routes.mine)) uni.navigateTo({ url: routes.mine })
}
async function logout() {
  leaving.value = true
  try {
    await session.logout()
    uni.showToast({ title: '已退出登录', icon: 'none' })
  } catch {
    uni.showToast({ title: '已退出本机，服务端暂不可用', icon: 'none' })
  } finally {
    leaving.value = false
  }
}
</script>

<style scoped>
.profile-card { display: flex; align-items: center; gap: 25rpx; padding: 35rpx 28rpx; border-radius: 33rpx; background: #ffe06c; }
.avatar { width: 100rpx; height: 100rpx; flex: none; border-radius: 50%; background: #28231b; color: #ffedb0; font-size: 48rpx; font-weight: 850; text-align: center; line-height: 100rpx; }
.name { display: block; font-size: 35rpx; font-weight: 850; overflow-wrap: anywhere; }
.account { color: #645027; font-size: 25rpx; }
.guest-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 16rpx; margin-top: 20rpx; }
.profile-menu { margin-top: 22rpx; padding: 0 25rpx; }
.menu-row { display: flex; align-items: center; justify-content: space-between; padding: 27rpx 5rpx; font-weight: 700; cursor: pointer; }
.menu-row + .menu-row { border-top: 1px solid #eee8d9; }
.logout { width: 100%; margin-top: 28rpx; }
.demo-note { display: block; text-align: center; margin-top: 26rpx; font-size: 24rpx; }
</style>
