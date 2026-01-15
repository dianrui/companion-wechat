<template>
  <view class="scroll-box">
    <scroll-view
      ref="scrollView"
      scroll-x
      :scroll-left="scrollLeft"
      scroll-with-animation
      show-scrollbar="false"
      class="scroll-view"
    >
      <view class="scroll-inner">
        <view
          v-for="(item, idx) in list"
          :key="idx"
          class="item"
          :class="{ active: idx === current }"
          @click="clickItem(idx)"
        >
          {{ item }}
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup>
  import { ref, onMounted, watch, nextTick } from 'vue'

  const props = defineProps({
    list: { type: Array, default: () => [] },
    value: { type: Number, default: 0 }
  })
  const emit = defineEmits(['change'])

  const current = ref(props.value)

  // rpx -> px 转换
  const itemW = uni.upx2px(120)
  const winW = uni.getSystemInfoSync().windowWidth
  const centerSpace = (winW - itemW) / 2

  const scrollLeft = ref(0)

  // 点击 item
  function clickItem(idx) {
    current.value = idx
    emit('change', idx)
    scrollToCenter(idx)
  }

  // 滚动到中间
  function scrollToCenter(index) {
    nextTick(() => {
      const target = index * itemW - centerSpace
      scrollLeft.value = target < 0 ? 0 : target
    })
  }

  // 初始化自动居中
  onMounted(() => {
    scrollToCenter(current.value)
  })

  // 外部 value 改变也自动居中
  watch(
    () => props.value,
    (val) => {
      current.value = val
      scrollToCenter(val)
    }
  )
</script>

<style scoped>
  .scroll-box {
    width: 100vw;
    overflow: hidden;
    height: 120rpx;
  }

  .scroll-view {
    width: 100vw;
    position: relative;
  }

  .scroll-inner {
    display: inline-flex;
    flex-direction: row;
    align-items: center;
  }

  .item {
    width: 120rpx;
    text-align: center;
    padding: 20rpx 0;
    color: #fff;
    font-size: 32rpx;
    user-select: none;
    transition:
      transform 0.2s,
      font-size 0.2s;
  }

  .item.active {
    color: #4ea3ff;
    font-weight: bold;
    transform: scale(1.3);
    font-size: 40rpx;
  }
</style>
