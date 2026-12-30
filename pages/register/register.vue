<template><account-form registering :next="next" /></template>

<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'

const next = ref('')
onLoad((options) => {
  if (['publish', 'mine'].includes(options?.next)) next.value = options.next
})
</script>
