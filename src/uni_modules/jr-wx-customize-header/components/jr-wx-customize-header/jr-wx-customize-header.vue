<template>
	<view>
		<view class="top_bgimg" :style="'height:'+topBarHeight+'px;background-color:'+ backGroundColor +''">
			<view class="top_cont" :style="'height:'+ tabBarHeight+'px;margin-top:'+stateBarHeight+'px;'">
				<slot name="headers"></slot>
			</view>
		</view>
		<view :style="'height:'+topBarHeight+'px;'"></view>
	</view>
</template>

<script>
	export default {
		mounted: function() {
			var self = this;
			uni.getSystemInfo({
				success: function(res) {
					self.stateBarHeight = res.statusBarHeight
					// #ifdef MP-WEIXIN
					let menuButtonInfo = uni.getMenuButtonBoundingClientRect()
					let paddingSize = menuButtonInfo.top - self.stateBarHeight
					self.tabBarHeight = (menuButtonInfo.bottom - self.stateBarHeight) + paddingSize
					self.topBarHeight = menuButtonInfo.bottom + paddingSize
					// #endif

					// #ifdef APP-NVUE || APP-PLUS 
					let menuRect = wx.getMenuButtonBoundingClientRect()
					self.topBarHeight = menuRect.top + menuRect.height
					// #endif
					//向父组件传回头部高度
					self.$emit("sendDefault", self.topBarHeight)
				},
			})
		},
		data() {
			return {
				topBarHeight: 0, //状态栏加导航栏高度
				stateBarHeight: 0, //导航栏高度
				tabBarHeight: 50, //状态栏高度
			};
		},
		props: {
			title: {
				type: String,
				default: ''
			},
			isBack: {
				type: Boolean,
				default: false
			},
			backGroundColor:{
				type: String,
				default: 'transparent'
			}
		},
	}
</script>

<style lang="scss" scoped>
	.top_bgimg{width: 100%;position: fixed;top: 0;left: 0;z-index: 99999;}
	.top_cont{display: flex;align-items: center;padding: 20rpx;box-sizing: border-box;}
</style>
