# jr-wx-customize-header （微信小程序自定义头部，适配iphoneX）

## 使用方法

引入、注册组件 ，示例如下；

```vue
<template>
	<view class="content">
        <!-- #ifdef MP-WEIXIN -->
		<customize-header :backGroundColor="'#ffffff'">
             <!-- 在头部自定义内容 -->
			<view slot="headers"></view>
		</customize-header>
		<!-- #endif -->
	</view>
</template>
<script>
import customizeHeader from '@/uni_modules/jr-wx-customize-header/components/jr-wx-customize-header/jr-wx-customize-header.vue'
export default {
    components:{
        customizeHeader
    }
}
</script>
```

### Attributes

| 属性            | 说明   | 类型   | 默认值      |
| --------------- | ------ | ------ | :---------- |
| backGroundColor | 背景色 | string | transparent |

### Slots

| name    | 说明                         |
| ------- | ---------------------------- |
| headers | 头部的自定义内容，默认左对齐 |