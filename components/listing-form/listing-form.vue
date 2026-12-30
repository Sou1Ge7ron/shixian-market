<template>
  <form class="panel editor" @submit="submit">
    <view class="field">
      <text class="label">商品图片 <text class="muted">{{ form.images.length }}/3</text></text>
      <view class="pictures">
        <view v-for="(photo, index) in form.images" :key="photo.src" class="picture">
          <image :src="photo.src" mode="aspectFill" />
          <button class="remove" aria-label="移除图片" :disabled="busy"
            @tap="form.images.splice(index, 1)">×</button>
        </view>
        <button v-if="form.images.length < 3" class="add-picture" :disabled="busy || picking"
          @tap="choosePictures">
          <text class="plus">+</text><text>添加图片</text>
        </button>
      </view>
      <text class="image-hint muted">第一张用作封面。{{ demoMode ? '演示图片单张最多 1 MB。' : '单张最多 5 MB。' }}</text>
    </view>
    <view class="field">
      <text class="label">商品标题</text>
      <input v-model="form.title" class="input" aria-label="商品标题" maxlength="40" placeholder="例如：九成新机械键盘"
        :disabled="busy" />
    </view>
    <view class="field pair">
      <view>
        <text class="label">分类</text>
        <picker :range="categories" range-key="name" :value="Math.max(0, categoryIndex)" :disabled="busy"
          @change="pickCategory">
          <view class="picker-value"><text>{{ categories[categoryIndex]?.name || '请选择' }}</text><text>⌄</text>
          </view>
        </picker>
      </view>
      <view>
        <text class="label">成色</text>
        <picker :range="conditions" :value="Math.max(0, conditions.indexOf(form.condition))" :disabled="busy"
          @change="pickCondition">
          <view class="picker-value"><text>{{ form.condition || '请选择' }}</text><text>⌄</text></view>
        </picker>
      </view>
    </view>
    <view class="field pair">
      <view>
        <text class="label">价格（元）</text>
        <input v-model="form.price" class="input" aria-label="价格（元）" type="digit" maxlength="8"
          placeholder="0.00" :disabled="busy" />
      </view>
      <view>
        <text class="label">交付方式</text>
        <picker :range="deliveryOptions" :value="Math.max(0, deliveryOptions.indexOf(form.delivery))"
          :disabled="busy" @change="pickDelivery">
          <view class="picker-value"><text>{{ form.delivery || '请选择' }}</text><text>⌄</text></view>
        </picker>
      </view>
    </view>
    <view class="field">
      <text class="label">商品描述</text>
      <textarea v-model="form.description" class="textarea" aria-label="商品描述" maxlength="500"
        placeholder="说说使用情况、配件和交付说明" :disabled="busy" />
      <text class="count muted">{{ form.description.length }}/500</text>
    </view>
    <text v-if="error" class="error">{{ error }}</text>
    <button class="button-primary save" form-type="submit" :disabled="busy || picking"
      :loading="busy">{{ item ? '保存修改' : '发布闲置' }}</button>
  </form>
</template>

<script setup>
import {
  computed,
  reactive,
  ref
} from 'vue'
import {
  demoMode,
  prepareImage,
  showError
} from '../../shared/api'
import {
  categories,
  conditions,
  deliveryOptions,
  validateListing
} from '../../shared/catalog'
import {
  useSessionStore
} from '../../stores/session'

const props = defineProps({
  item: Object
})
const emit = defineEmits(['saved'])
const session = useSessionStore()
const original = props.item
const form = reactive({
  title: original?.title || '',
  category: original?.category || '',
  condition: original?.condition || '',
  price: original ? (original.priceCents / 100).toFixed(2) : '',
  delivery: original?.delivery || '',
  description: original?.description || '',
  images: (original?.imageIds || original?.images || []).map((id, index) => ({
    id,
    src: original.images[index] || id
  }))
})
const categoryIndex = computed(() => categories.findIndex((category) => category.id === form.category))
const busy = ref(false)
const picking = ref(false)
const error = ref('')

function pickCategory(event) {
  form.category = categories[Number(event.detail.value)].id
}

function pickCondition(event) {
  form.condition = conditions[Number(event.detail.value)]
}

function pickDelivery(event) {
  form.delivery = deliveryOptions[Number(event.detail.value)]
}

async function choosePictures() {
  if (picking.value || busy.value) return
  picking.value = true
  error.value = ''
  try {
    const limit = 3 - form.images.length
    const response = await uni.chooseImage({
      count: limit,
      sizeType: ['compressed'],
      sourceType: ['album']
    })
    for (const [index, path] of response.tempFilePaths.slice(0, limit).entries()) {
      const file = response.tempFiles?.[index]
      const source = file?.name || path
      const extensionByType = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp'
      }
      const extension = extensionByType[file?.type] || source.match(/\.(jpe?g|png|webp)(?:$|\?)/i)?.[1]
        ?.toLowerCase()
      if (!extension || (file?.type && !extensionByType[file.type])) {
        error.value = '请选择 JPG、PNG 或 WebP 图片'
        continue
      }
      const max = (demoMode ? 1 : 5) * 1024 * 1024
      if (file?.size > max) {
        error.value = '图片太大，请压缩后再添加'
        continue
      }
      form.images.push({
        src: path,
        extension,
        id: ''
      })
    }
  } catch (problem) {
    if (!String(problem?.errMsg || '').includes('cancel')) error.value = showError(problem, '无法选择图片')
  } finally {
    picking.value = false
  }
}

async function submit() {
  if (busy.value || picking.value) return
  error.value = validateListing(form)
  if (error.value) return
  if (!session.signedIn()) {
    error.value = '登录已过期，请重新登录后发布'
    return
  }
  busy.value = true
  try {
    for (const photo of form.images) {
      if (!photo.id) photo.id = await prepareImage(photo.src, photo.extension)
    }
    const listing = {
      title: form.title.trim(),
      category: form.category,
      condition: form.condition,
      priceCents: Math.round(Number(form.price) * 100),
      delivery: form.delivery,
      description: form.description.trim(),
      images: form.images.map((photo) => photo.id)
    }
    await session.call(original ? 'update' : 'create', {
      id: original?._id,
      listing
    })
    session.markMarketChanged()
    emit('saved')
  } catch (problem) {
    error.value = showError(problem, '保存失败，请检查网络或本地存储后重试')
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.editor {
  padding: 26rpx;
}

.label .muted {
  font-weight: 400;
  margin-left: 10rpx;
  font-size: 22rpx;
}

.pictures {
  display: flex;
  gap: 14rpx;
  flex-wrap: wrap;
}

.picture,
.add-picture {
  position: relative;
  width: 142rpx;
  height: 142rpx;
  border-radius: 18rpx;
  overflow: hidden;
}

.picture image {
  width: 100%;
  height: 100%;
}

.remove {
  position: absolute;
  right: 5rpx;
  top: 5rpx;
  width: 44rpx;
  height: 44rpx;
  padding: 0;
  border-radius: 50%;
  background: #2b261ee0;
  color: white;
  line-height: 44rpx;
}

.add-picture {
  border: 1px dashed #ddc76e;
  background: #fff5ce;
  padding: 8rpx;
  color: #67531c;
  font-size: 21rpx;
}

.add-picture text {
  display: block;
}

.plus {
  font-size: 43rpx;
  line-height: 1.1;
}

.image-hint,
.count {
  display: block;
  margin-top: 9rpx;
  font-size: 22rpx;
}

.count {
  text-align: right;
}

.pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16rpx;
}

.save {
  width: 100%;
}
</style>
