<template>
  <view class="screen narrow account-page">
    <view class="account-head">
      <view class="badge">
        <image src="/static/ui/brand.png" mode="aspectFit" />
      </view>
      <text class="title">{{ registering ? '创建拾闲集账号' : '登录拾闲集' }}</text>
      <text class="muted">{{ registering ? '给你的闲置找个新主人' : '登录后发布和管理你的闲置' }}</text>
    </view>
    <form class="panel account-form" @submit="submit">
      <view class="field">
        <text class="label">账号</text>
        <input v-model="form.username" class="input" aria-label="账号" maxlength="20"
          placeholder="4～20 位字母、数字或下划线" />
      </view>
      <view v-if="registering" class="field">
        <text class="label">昵称</text>
        <input v-model="form.nickname" class="input" aria-label="昵称" maxlength="16" placeholder="2～16 个字" />
      </view>
      <view class="field">
        <text class="label">密码</text>
        <input v-model="form.password" class="input" aria-label="密码" password maxlength="64"
          placeholder="8～64 位密码" />
      </view>
      <view v-if="registering" class="field">
        <text class="label">确认密码</text>
        <input v-model="form.confirm" class="input" aria-label="确认密码" password maxlength="64"
          placeholder="再次输入密码" />
      </view>
      <text v-if="error" class="error">{{ error }}</text>
      <button class="button-primary action" form-type="submit" :disabled="busy"
        :loading="busy">{{ registering ? '注册并登录' : '登录' }}</button>
    </form>
    <text class="block-link" role="link" @tap="goToOther">{{ registering ? '已有账号？去登录' : '还没有账号？去注册' }}</text>
    <button v-if="demoMode && !registering" class="button-outline demo-button" :disabled="busy"
      @tap="useDemo">填入演示账号</button>
    <text v-if="demoMode" class="muted demo-note">本地演示，请使用演示专用密码</text>
  </view>
</template>

<script setup>
import {
  reactive,
  ref
} from 'vue'
import {
  demoMode,
  showError
} from '../../shared/api'
import {
  validateAccount
} from '../../shared/catalog'
import {
  finishLogin,
  routes
} from '../../shared/navigation'
import {
  useSessionStore
} from '../../stores/session'

const props = defineProps({
  registering: Boolean,
  next: String
})
const session = useSessionStore()
const form = reactive({
  username: '',
  nickname: '',
  password: '',
  confirm: ''
})
const busy = ref(false)
const error = ref('')

async function submit() {
  if (busy.value) return
  error.value = validateAccount(form, props.registering)
  if (error.value) return
  busy.value = true
  try {
    await session.authenticate(props.registering ? 'register' : 'login', {
      username: form.username.trim(),
      password: form.password,
      ...(props.registering ? {
        nickname: form.nickname.trim()
      } : {})
    })
    finishLogin(props.next)
  } catch (problem) {
    error.value = showError(problem, '提交失败，请检查网络后重试')
  } finally {
    busy.value = false
  }
}

function goToOther() {
  const destination = props.registering ? routes.login : routes.register
  uni.redirectTo({
    url: destination + '?next=' + encodeURIComponent(props.next || '')
  })
}

function useDemo() {
  form.username = 'student'
  form.password = 'Student123'
  error.value = ''
}
</script>

<style scoped>
.account-head {
  padding: 10rpx 0 26rpx;
}

.badge {
  margin-bottom: 18rpx;
  background: #ffdf66;
  border-radius: 23rpx;
  width: 76rpx;
  height: 76rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.badge image {
  width: 56rpx;
  height: 56rpx;
}

.account-head .muted {
  display: block;
  margin-top: 10rpx;
}

.account-form {
  padding: 26rpx;
}

.action {
  width: 100%;
}

.demo-button {
  min-height: 64rpx;
  margin: 20rpx auto 0;
}

.demo-note {
  display: block;
  text-align: center;
  margin-top: 14rpx;
  font-size: 22rpx;
}
</style>
