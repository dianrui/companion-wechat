<script setup>
  import { ref, reactive, onMounted, nextTick } from 'vue'

  // --- Props 定义 ---
  const props = defineProps({
    // 初始值 (例如 1.0)
    modelValue: {
      type: [Number, String],
      default: 1.0
    },
    // 最小值 (例如 0.6)
    min: {
      type: Number,
      default: 0.6
    },
    // 最大值 (例如 2.0)
    max: {
      type: Number,
      default: 2.0
    },
    // 步长 (例如 0.05)
    step: {
      type: Number,
      default: 0.05
    }
  })

  const emit = defineEmits(['update:modelValue', 'change'])

  // --- 状态与配置 ---
  const scaleItems = reactive([]) // 存储刻度和其动态 scale/active 状态
  const selectedIndex = ref(0) // 当前选中刻度的索引
  const scrollLeft = ref(0) // 绑定 scroll-view 的滚动距离
  const itemWidth = 60 // 每个刻度的宽度 (px)
  const viewportWidth = 300 // scroll-view 的可见宽度 (px)
  const centerOffset = viewportWidth / 2 // 视口中心点偏移量 (150px)
  let isScrolling = false // 标记是否正在进行程序滚动（避免冲突）

  // 生成刻度数据列表
  const data = computed(() => {
    const arr = []
    // 处理浮点数精度
    const precision = props.step.toString().split('.')[1]?.length || 0

    for (let i = props.min; i <= props.max + 0.0001; i += props.step) {
      arr.push(Number(i.toFixed(precision)))
    }
    return arr
  })

  // --- 生命周期 ---
  onMounted(() => {
    // 初始化 scaleItems 状态
    data.value.forEach((v, index) =>
      scaleItems.push({
        value: v,
        scale: 0.6, // 默认最小缩放
        active: false,
        label: String(v)
      })
    )

    // 初始滚动到 modelValue 所在的位置
    const initialIndex = data.value.findIndex((v) => Math.abs(v - Number(props.modelValue)) < 0.001)
    if (initialIndex > -1) {
      selectedIndex.value = initialIndex
      nextTick(() => {
        scrollToIndex(initialIndex)
      })
    }
  })

  // --- 核心方法 ---

  /**
   * 监听滚动，动态计算每个刻度的缩放比例和选中状态
   */
  const handleScroll = (e) => {
    const currentScrollLeft = e.detail.scrollLeft
    scrollLeft.value = currentScrollLeft

    // 滚动中心点 = 当前滚动距离 + 视口中心偏移量
    const visualCenter = currentScrollLeft + centerOffset
    let closestIndex = -1
    let minDiff = Infinity

    scaleItems.forEach((item, index) => {
      // item 的物理中心点 = 索引 * 刻度宽度 + 半个刻度宽度
      const itemCenterPosition = index * itemWidth + itemWidth / 2
      const diff = Math.abs(visualCenter - itemCenterPosition)

      // 找出距离中心最近的刻度 (用于吸附)
      if (diff < minDiff) {
        minDiff = diff
        closestIndex = index
      }

      // 定义一个影响范围 (例如：150px 范围外最小)
      const maxDiff = 150

      // 计算缩放比例：线性递减，限制最大最小值
      let scale = Math.max(1 - diff / maxDiff, 0.6)
      scale = Math.min(scale, 1.4) // 最大缩放 1.4

      item.scale = scale
    })

    // 更新当前选中索引 (在滚动过程中实时更新)
    if (closestIndex !== -1 && selectedIndex.value !== closestIndex) {
      selectedIndex.value = closestIndex
    }
  }

  /**
   * 滚动到指定索引，并将其居中（包含小程序兼容性修复）
   * @param {number} index - 目标刻度的索引
   */
  const scrollToIndex = (index) => {
    if (index < 0 || index >= data.value.length) return

    // 目标滚动距离 = 目标刻度中心 - 视口中心偏移
    const targetScrollLeft = index * itemWidth - centerOffset + itemWidth / 2

    isScrolling = true // 标记开始程序滚动

    // 1. 核心修复：强制重置 scrollLeft，确保小程序 scroll-left 更新被捕获
    // 设置一个与目标值绝对不同的值（如 0 或 1），强制触发 scroll-view 重绘
    scrollLeft.value = targetScrollLeft === 0 ? 1 : 0

    // 2. 在下一个渲染周期，设置正确的滚动值
    nextTick(() => {
      scrollLeft.value = targetScrollLeft

      // 触发更新事件
      const val = data.value[index]
      emit('update:modelValue', val)
      emit('change', val)

      // 动画结束（约 350ms 后），解除锁定
      setTimeout(() => {
        isScrolling = false
      }, 350)
    })
  }

  /**
   * 触摸停止事件：用于实现滑动吸附
   */
  const handleTouchEnd = () => {
    if (isScrolling) return // 忽略程序滚动期间的触摸停止

    // 强制吸附到 handleScroll 中计算出的最近中心索引
    // (selectedIndex 已经在 handleScroll 中实时更新)
    scrollToIndex(selectedIndex.value)
  }

  // 计算当前激活项的样式
  const getActiveStyle = (index) => {
    const isActive = index === selectedIndex.value
    const item = scaleItems[index]

    // 确定最终的缩放和高亮，即使 scale 尚未更新到精确值
    const scaleValue = item ? item.scale : 0.6

    return {
      // 动态缩放
      transform: `scale(${scaleValue})`,
      // 选中时高亮颜色
      color: isActive ? '#FFC400' : '#fff',
      // 选中时字体略大，避免scale导致的模糊
      fontSize: isActive ? '24px' : '20px'
    }
  }
</script>

<template>
  <view class="ruler-container" style="background-color: #1c2742">
    <view class="center-indicator"></view>

       
    <view :style="{ width: viewportWidth + 'px', overflow: 'hidden', margin: 'auto' }">
           
      <scroll-view
        scroll-x
        :scroll-left="scrollLeft"
        scroll-with-animation
        :style="{ width: viewportWidth + 'px', whiteSpace: 'nowrap', height: '60px' }"
        @scroll="handleScroll"
        @touchend="handleTouchEnd"
        @scroll-end="handleTouchEnd"
      >
        <view class="spacer" :style="{ width: centerOffset + 'px' }"></view>

        <view
          v-for="(item, index) in scaleItems"
          :key="index"
          class="ruler-item"
          :style="{
            width: itemWidth + 'px',
            borderRight: index < scaleItems.length - 1 ? '1px solid rgba(255,255,255,0.3)' : 'none',
            // 绑定动态样式
            ...getActiveStyle(index)
          }"
          @click="scrollToIndex(index)"
        >
           <text class="item-text">{{ item.label }}</text>
        </view>

        <view class="spacer" :style="{ width: centerOffset + 'px' }"></view>

      </scroll-view>
    </view>
  </view>
</template>

<style scoped>
  .ruler-container {
    position: relative;
    /* 确保整个容器有足够的纵向空间 */
    padding: 20px 0;
    overflow: hidden;
    height: 100px; /* 容器总高度 */
  }

  /* 标记中心点的竖线 */
  .center-indicator {
    position: absolute;
    left: 50%;
    top: 0;
    bottom: 0;
    width: 2px;
    background-color: #ffc400;
    z-index: 10;
    transform: translateX(-50%);
  }

  .spacer {
    display: inline-block;
    height: 100%;
  }

  /* 刻度项容器 */
  .ruler-item {
    display: inline-block;
    text-align: center;
    /* 使用 transform 动画实现平滑放大缩小 */
    transition: transform 0.1s linear;
    height: 100%;
    box-sizing: border-box;
  }

  /* 刻度文本 */
  .item-text {
    /* 使用 line-height 实现垂直居中 (因为 height:60px) */
    line-height: 60px;
    display: inline-block;
    /* 颜色和字体大小的过渡 */
    transition:
      color 0.1s,
      font-size 0.1s;
  }
</style>
