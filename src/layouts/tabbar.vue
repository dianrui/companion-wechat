<script lang="ts" setup>
const router = useRouter()

const route = useRoute()

const { activeTabbar, getTabbarItemValue, setTabbarItemActive, tabbarList } = useTabbar()

function handleTabbarChange({ value }: { value: string }) {
  setTabbarItemActive(value)
  router.pushTab({ name: value })
}

onMounted(() => {
  // #ifdef APP
  uni.hideTabBar()
  // #endif
  nextTick(() => {
    if (route.name && route.name !== activeTabbar.value.name) {
      setTabbarItemActive(route.name)
    }
  })
})
</script>

<script lang="ts">
export default {
  options: {
    addGlobalClass: true,
    virtualHost: true,
    styleIsolation: 'shared',
  },
}
</script>

<template>
  <view class="layout-container">
    <image class="bg-image" src="@/static/bg.png" mode="aspectFill" />
    <view class="content-wrapper">
      <slot />
      <wd-gap safe-area-bottom height="var(--wot-tabbar-height, 50px)" />
      <wd-tabbar
        custom-style="background-color:#1C2742"
        :model-value="activeTabbar.name" :bordered="false" safe-area-inset-bottom fixed
        @change="handleTabbarChange"
      >
        <wd-tabbar-item
          v-for="(item, index) in tabbarList" :key="index" :name="item.name"
          :value="getTabbarItemValue(item.name)" :title="item.title"
        >
          <template #icon>
            <wd-img mode="widthFix" width="40rpx" :src="item.icon" />
          </template>
        </wd-tabbar-item>
      </wd-tabbar>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.layout-container {
  position: relative;
  width: 100%;
  height: 100vh;
  overflow: hidden;
}

.bg-image {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

.content-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  z-index: 1;
}
</style>
