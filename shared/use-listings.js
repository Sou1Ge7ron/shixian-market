import { computed, ref } from 'vue'
import { useSessionStore } from '../stores/session'
import { showError } from './api'

export function useListings(action, getFilters = () => ({}), pageSize = 8) {
  const session = useSessionStore()
  const items = ref([])
  const error = ref('')
  const loading = ref(false)
  const hasMore = ref(true)
  const empty = computed(() => !loading.value && !error.value && !items.value.length)
  let page = 0
  let sequence = 0

  async function load(reset = false) {
    if (!reset && (loading.value || !hasMore.value)) return
    const requestId = ++sequence
    const nextPage = reset ? 1 : page + 1
    if (reset) {
      items.value = []
      page = 0
      hasMore.value = true
    }
    loading.value = true
    error.value = ''
    try {
      const result = await session.call(action, { ...getFilters(), page: nextPage, pageSize })
      if (requestId !== sequence) return
      const seen = new Set(items.value.map((item) => item._id))
      items.value = [...items.value, ...result.items.filter((item) => !seen.has(item._id))]
      hasMore.value = result.hasMore
      page = nextPage
    } catch (problem) {
      if (requestId === sequence) error.value = showError(problem, '读取商品失败，请重试')
    } finally {
      if (requestId === sequence) loading.value = false
    }
  }

  return { items, error, loading, hasMore, empty, load }
}

