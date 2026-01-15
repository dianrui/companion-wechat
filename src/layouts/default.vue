<script lang="ts" setup>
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
    <!-- <image class="bg-image" src="@/static/bg.png" mode="aspectFill" /> -->
    <view class="content-wrapper">
      <slot />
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
  background-color: #1C2742;
}
</style>
