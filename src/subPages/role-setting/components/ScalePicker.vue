<template>
  <view class="picker-wrapper">
    <scroll-view
      class="scroll"
      scroll-x
      :scroll-into-view="scrollId"
      scroll-with-animation
      @scroll="handleScroll"
    >
      <view class="items">
        <view v-for="(item, index) in visibleItems" :key="index" :id="'item-' + index" class="item">
          <!-- 上方刻度线 -->
          <view class="tick"></view>

          <!-- 数值（根据距离中间的距离进行缩放） -->
          <text
            class="value"
            :style="{
              transform: 'scale(' + calcScale(index) + ')',
              opacity: calcScale(index)
            }"
          >
            {{ item }}
          </text>

          <!-- 下方刻度线 -->
          <view class="tick"></view>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script>
  export default {
    name: 'ScalePicker',

    props: {
      /**
       * 数字列表（显示最多 5 个）
       * 示例: [0.6, 0.8, 1.0, 1.2, 1.4]
       */
      list: {
        type: Array,
        default: () => []
      },

      /** 当前值 */
      modelValue: {
        type: [Number, String],
        default: null
      }
    },

    data() {
      return {
        scrollId: '',
        visibleItems: []
      }
    },

    mounted() {
      this.visibleItems = this.list.slice(0, 5) // 最多显示 5 个

      // 定位到当前值
      const idx = this.visibleItems.indexOf(this.modelValue)
      if (idx !== -1) {
        this.scrollId = 'item-' + idx
      }
    },

    methods: {
      /** index 距离中心越远，缩放越小 */
      calcScale(index) {
        const center = 2 // 5个元素时，中心索引是 2
        const dist = Math.abs(index - center)

        // 中 = 1.3，近 = 1.1，远 = 1.0
        return [1.3, 1.1, 1.0][dist] ?? 1.0
      },

      /** 滚动事件（可扩展，使其变为联动选择器） */
      handleScroll(e) {
        // 可加入自动吸附逻辑
      }
    }
  }
</script>

<style scoped>
  .picker-wrapper {
    width: 100%;
    background: linear-gradient(90deg, #31436f 0%, #24345f 100%);
    padding: 20rpx 0;
  }

  .scroll {
    white-space: nowrap;
    width: 100%;
  }

  .items {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 600rpx;
    margin: auto;
  }

  .item {
    width: 120rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
  }

  .value {
    color: #fff;
    font-size: 36rpx;
    transition:
      transform 0.2s,
      opacity 0.2s;
  }

  .tick {
    width: 2rpx;
    height: 20rpx;
    background-color: rgba(255, 255, 255, 0.4);
  }
</style>
