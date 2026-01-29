<script setup lang="ts">
import type { CategoryGroup, SubProblem } from '@/api/globals'
import { ref } from 'vue'

definePage({
  name: 'feedback',
  layout: 'default',
})

const globalToast = useGlobalToast()
const selectedIndex = ref(-1)
const feedbackContent = ref('') // 补充缺少的 ref 定义
const contact = ref('') // 补充缺少的 ref 定义
const showProblems = ref(false)
const { send, loading, data, error } = useRequest(
  form =>
    Apis.miniAppFeedbackController.submitFeedback({
      data: form,
    }),
  {
    immediate: false,
  },
)
const { data: feedbackTypes } = useRequest(
  () => Apis.miniAppFeedbackController.getFeedbackTypes(),
  {
    immediate: true,
    onSuccess(res: any) {
      console.log('获取反馈类型成功', res)
    },
    onError(err: any) {
      console.error('获取反馈类型失败', err)
    },
  },
)

function handleClickLeft() {
  uni.navigateBack()
}

function select(index: number) {
  selectedIndex.value = index
  showProblems.value = true
}
const currentCat = computed<CategoryGroup | null>(() => {
  if (selectedIndex.value === -1) {
    return null
  }
  return feedbackTypes.value.categories[selectedIndex.value]
})
const currentActions = computed(() => {
  const actions: Array<{ name: string, value: string }> = []
  if (currentCat.value) {
    actions.push(...currentCat.value.problems.map((item: SubProblem) => ({
      name: item.problem,
      value: item.code,
    })))
  }
  return actions
})
const currentProblem = ref()
function selectProblem({ item, index }) {
  console.log('选择的问题类型：', item, index)
  currentProblem.value = item
}

function submit() {
  if (!currentCat.value) {
    uni.showToast({
      title: '请选择类型',
      icon: 'error',
    })
    return
  }
  if (!currentProblem.value) {
    uni.showToast({
      title: '请选择具体问题',
      icon: 'error',
    })
    return
  }
  if (!feedbackContent.value) {
    uni.showToast({
      title: '请填写反馈内容',
      icon: 'error',
    })
    return
  }

  send({
    type: currentCat.value?.category,
    subType: currentProblem.value.value,
    content: feedbackContent.value,
    contact: contact.value,
  }).then(() => {
    globalToast.success('反馈提交成功')
    setTimeout(() => {
      uni.navigateBack()
    }, 1500)
  })
}
</script>

<template>
  <view class="page-bg">
    <wd-navbar
      custom-style="background-color: transparent !important; border-bottom: none !important;"
      :bordered="false" placeholder safe-area-inset-top left-arrow fixed @click-left="handleClickLeft"
    >
      <template #title>
        <text style="color: #ffffff; font-size: 16px; font-weight: bold">
          咨询反馈
        </text>
      </template>
      <template #left>
        <image style="width: 7px; height: 14px" src="@/static/icon-arrow-left.png" mode="aspectFill" />
      </template>
    </wd-navbar>

    <view style="display: flex; justify-content: center; align-items: center; width: 100%">
      <image src="@/static/about-line.png" mode="widthFix" style="width: 80%" />
    </view>

    <scroll-view scroll-y class="scroll-wrapper" enable-back-to-top>
      <view class="content">
        <view style="width: 80%; margin-top: 20rpx">
          <text style="color: #ffffff; font-size: 36rpx">
            类型选择
          </text>
        </view>
        <wd-gap />

        <view class="card-container">
          <view
            v-for="(item, index) in feedbackTypes.categories" :key="index"
            :class="selectedIndex === index ? 'card-normal active' : 'card-normal'" @click="select(index)"
          >
            <text class="card-text">
              {{ item.categoryName }}
            </text>
          </view>
        </view>
        <wd-gap />
        <wd-card
          custom-style="width: 82%;background-image: linear-gradient(90deg, #31436F 0%, #24345F 100%);padding:30rpx"
        >
          <view
            style="
              justify-content: space-between;
              align-items: center;
              display: flex;
              color: #ffffff;
            "
          >
            <text style="color: #ffffff; font-size: 30rpx">
              {{ currentProblem?.name || '请选择具体问题' }}
            </text>
            <image
              v-if="false" style="width: 7px; height: 14px" src="@/static/icon-arrow-right.png"
              mode="aspectFill"
            />
          </view>
        </wd-card>
        <wd-gap />
        <view style="width: 80%">
          <text style="color: #ffffff; font-size: 36rpx">
            反馈内容
          </text>
        </view>
        <wd-gap />
        <view style="width: 90%">
          <view class="textarea-wrap">
            <textarea
              v-model="feedbackContent" class="custom-textarea" placeholder="请填写评价"
              placeholder-style="color:#999;" auto-height :show-confirm-bar="true" :clearable="true" :maxlength="300"
            />
          </view>
        </view>
        <wd-gap />
        <view style="width: 90%">
          <view class="input-wrap">
            <view class="custom-input">
              <text
                style="
                  color: white;
                  font-size: 30rpx;
                  background-color: transparent;
                  margin: 24rpx;
                  white-space: nowrap;
                "
              >
                联系方式
              </text>
              <input
                v-model="contact" placeholder="请输入手机号/QQ/邮箱" placeholder-style="color:#999;" auto-height
                show-confirm-bar="true"
              >
            </view>
          </view>
        </view>
        <wd-gap />
        <view
          style="
            background-image: linear-gradient(90deg, #8048ff 0%, #ff9ab1 100%);
            padding: 20rpx 24rpx;
            border-radius: 12rpx;
            text-align: center;
            width: 40%;
            color: white;
            margin-bottom: 60rpx; /* 底部留白，防止到底部很难点 */
          " @click="submit"
        >
          提交
        </view>
      </view>
    </scroll-view>
    <wd-action-sheet
      v-model="showProblems" :actions="currentActions" @close="showProblems = false"
      @select="selectProblem"
    />
  </view>
</template>

<style scoped>
/* 页面整体容器：核心修改 */
.page-bg {
  position: relative;
  width: 100%;
  height: 100vh;
  /* 锁定屏幕高度 */
  display: flex;
  /* 使用Flex布局 */
  flex-direction: column;
  /* 垂直排列：Nav + ScrollView */
  overflow: hidden;
  /* 禁止外层滚动 */
}

/* 背景图固定：核心修改 */
.bg-img {
  position: absolute;
  /* 绝对定位在 page-bg 内 */
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  /* 置于底层 */
}

/* 滚动区域容器：核心修改 */
.scroll-wrapper {
  flex: 1;
  /* 占据除 Navbar 外的所有剩余空间 */
  height: 0;
  /* 兼容性写法，确保flex生效 */
  width: 100%;
}

/* 内容容器 */
.content {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-bottom: 40rpx;
  /* 底部安全留白 */
  /* 删除了 height: 100vh，让内容自然撑开 scroll-view */
}

/* --- 以下保持原有样式，微调部分细节 --- */

.textarea-wrap {
  background-image: linear-gradient(90deg, #8048ff 0%, #ff9ab1 100%);
  border-radius: 12rpx;
  padding: 2rpx;
  width: 100%;
  box-sizing: border-box;
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
}

.custom-input {
  flex: 1;
  height: 76rpx;
  background-color: #31436f;
  color: #fff;
  font-size: 16px;
  border: none;
  outline: none;
  padding: 12rpx 12rpx;
  border-radius: 10rpx;
  box-sizing: border-box;
  display: flex;
  flex-direction: row;
  justify-content: flex-start;
  align-items: center;
}

.input-wrap {
  background-image: linear-gradient(90deg, #8048ff 0%, #ff9ab1 100%);
  border-radius: 12rpx;
  padding: 2rpx;
  width: 100%;
  height: 80rpx;
  box-sizing: border-box;
}

.custom-textarea {
  width: 100%;
  min-height: 150rpx;
  background-image: linear-gradient(90deg, #31436f 0%, #24345f 100%);
  color: #fff;
  font-size: 16px;
  border: none;
  outline: none;
  resize: none;
  border-radius: 10rpx;
  padding: 12rpx;
  box-sizing: border-box;
}

.card-container {
  width: 90%;
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
  justify-content: space-between;
}

.card-normal.active {
  background-image: linear-gradient(90deg, #8048ff 0%, #ff9ab1 100%);
}

.card-normal {
  padding: 24rpx 0;
  margin: 0;
  flex-basis: 30%;
  /* 每行 3 个 */
  background-image: linear-gradient(90deg, #31436f 0%, #24345f 100%);
  border-radius: 16rpx;
}

.card-text {
  font-size: 30rpx;
  color: #ffffff;
  text-align: center;
  width: 100%;
  display: block;
}

.divider {
  height: 1px;
  background-color: rgba(255, 255, 255, 0.2);
}
</style>
