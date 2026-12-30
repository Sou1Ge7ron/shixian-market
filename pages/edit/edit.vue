<template>
  <view class="screen narrow">
    <market-state v-if="!item" :loading="loading" :error="error" @retry="load" />
    <listing-form v-else :item="item" @saved="saved" />
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { showError } from '../../shared/api'
import { routes } from '../../shared/navigation'
import { useSessionStore } from '../../stores/session'

const session = useSessionStore()
const loading = ref(false)
const item = ref(null)
const error = ref('')
let id = ''

async function load() {
  error.value = ''
  if (!id || id.length > 100) {
    error.value = '商品参数有误'
    return
  }
  if (!session.requireLogin(routes.mine)) {
    error.value = '请先登录'
    return
  }
  loading.value = true
  try {
    const result = await session.call('editDetail', { id })
    item.value = result.item
  } catch (problem) {
    error.value = showError(problem, '无法读取商品')
  } finally {
    loading.value = false
  }
}

onLoad((options) => { id = options?.id || ''; load() })

function saved() {
  uni.showToast({ title: '修改已保存', icon: 'success' })
  if (getCurrentPages().length > 1) uni.navigateBack()
  else uni.redirectTo({ url: routes.mine })
}
</script>
