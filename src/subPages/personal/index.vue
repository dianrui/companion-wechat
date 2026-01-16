<script setup lang="ts">
import type { UpdateUserProfileRequest } from '@/api/globals'
import { ref } from 'vue'
import { useUpload } from 'wot-design-uni'

const { chooseFile } = useUpload()

const userStore = useUserStore()
const globalToast = useGlobalToast()
const message = useGlobalMessage()
const router = useRouter()
function handleBack() {
  uni.navigateBack()
}
definePage({
  name: 'personal',
  layout: 'default',
})

const userInfo = computed(() => userStore.userInfo)

const { send: updateProfile, onSuccess } = useRequest(
  (data: UpdateUserProfileRequest) =>
    Apis.miniAppUserController.updateMyProfile({
      data,
    }),
  {
    immediate: false,
  },
)
onSuccess((data) => {
  console.log('请求成功:', data)
  globalToast.success('更新成功')
  userStore.fetchUserInfo()
})

const maxDate = Date.now()
const minDate = new Date('1970-01-01T00:00:00Z').getTime()
const show = ref(false)
const male = ref('请设置')
const nickName = ref('睿灵AI智能陪伴机器人')
const phoneNo = ref('123***789')
const birthday = ref('未知')
const birthdayTs = ref(Date.now())
const actions = ref([
  {
    name: '男',
    value: '2',
  },
  {
    name: '女',
    value: '1',
  },
])
watch(
  () => userStore.userInfo?.gender,
  (gender) => {
    male.value
      = gender === '2'
        ? '男'
        : gender === '1'
          ? '女'
          : '未知'
  },
  { immediate: true },
)
onMounted(() => {
  if (userInfo.value) {
    nickName.value = userInfo.value.nickname || `用户${userInfo.value.userId}`
    phoneNo.value = userInfo.value.phone
      ? `${userInfo.value.phone.slice(0, 3)}***${userInfo.value.phone.slice(-3)}`
      : '未绑定'
    birthday.value = userInfo.value.birthday || '未知'
    male.value = userInfo.value.gender === '0'
      ? '男'
      : userInfo.value.gender === '1'
        ? '女'
        : '未知'
    console.log('性别', male.value, userInfo.value.gender)
    console.log(
      'gender:',
      userInfo.value.gender,
      'typeof:',
      typeof userInfo.value.gender,
    )
  }
})
function showActions() {
  show.value = true
}

function close() {
  show.value = false
}
// 获取 calendar 组件实例
const calendarRef = ref(null)

function select({ item, index }) {
  male.value = item.name
  updateProfile({
    gender: item.value,
  })
}

function prompt(type: string) {
  let name = ''
  switch (type) {
    case 'nick':
      name = '请输入昵称'
      break
    case 'phone':
      name = '请输入手机号码'
      break
    default:
      name = ''
  }
  message.prompt({
    title: name,
    inputValue: '',
    inputPlaceholder: '请输入内容',
    success: (res) => {
      if (res.action === 'confirm') {
        switch (type) {
          case 'nick':
            if (res.value) {
              nickName.value = String(res.value)
              updateProfile({
                nickname: String(res.value),
              })
            }
            break
          case 'phone':
            if (res.value) {
              phoneNo.value = String(res.value)
              updateProfile({
                phone: String(phoneNo.value),
              })
            }
            break
          default:
            name = ''
        }
      }
    },
    fail: (res) => {
      console.log('用户取消输入')
    },
  })
}
function handleConfirm({ value }) {
  console.log(value)
  birthdayTs.value = value
  birthday.value = formatTimestamp(value)
  updateProfile({
    birthday: birthday.value,
  })
}
// 打开日历
function showCalendar() {
  if (calendarRef.value) {
    calendarRef.value.open() // 调用 open() 方法弹出日历
  }
}
function formatTimestamp(ts) {
  const d = new Date(ts)
  return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`
}
function toVip() {
  router.push({ name: 'vip' })
}
async function chooseAvatar() {
// 选择文件
  const avatar = await chooseFile({
    accept: 'image',
    multiple: false,
    maxCount: 1,
  })
  console.log('chooseAvatar', avatar)
}
</script>

<template>
  <wd-navbar
    custom-style="background-color: transparent !important; border-bottom: none !important;" :bordered="false"
    placeholder safe-area-inset-top left-arrow fixed @click-left="handleBack"
  >
    <template #title>
      <text style="color: #ffffff; font-size: 16px; font-weight: bold">
        个人信息
      </text>
    </template>
    <template #left>
      <image style="width: 7px; height: 14px" src="@/static/icon-arrow-left.png" mode="aspectFill" />
    </template>
  </wd-navbar>

  <!-- 页面内容 -->
  <view class="content">
    <wd-gap />

    <view v-if="false" class="custom-card">
      <view v-if="false" class="card-row" @click="chooseAvatar">
        <!-- 左侧文本 -->
        <text class="card-title">
          头像
        </text>

        <!-- 右侧区域：头像 + 箭头 -->
        <view class="card-right">
          <image src="@/static/avatar-default.png" mode="aspectFit" class="card-avatar" />
          <image src="@/static/icon-arrow-right.png" mode="aspectFit" class="card-arrow" />
        </view>
      </view>
    </view>
    <wd-gap />
    <view class="custom-card">
      <view class="card-row">
        <!-- 左侧文本 -->
        <text class="card-title">
          昵称
        </text>

        <!-- 右侧区域：头像 + 箭头 -->
        <view class="card-right" @click="prompt('nick')">
          <text class="card-title">
            {{ nickName }}
          </text>
          <image src="@/static/icon-arrow-right.png" mode="aspectFit" class="card-arrow" />
        </view>
      </view>
    </view>
    <wd-gap />
    <view class="custom-card">
      <view class="card-row">
        <!-- 左侧文本 -->
        <text class="card-title">
          性别
        </text>

        <!-- 右侧区域：头像 + 箭头 -->
        <view class="card-right" @click="showActions">
          <text class="card-title">
            {{ male }}
          </text>
          <image src="@/static/icon-arrow-right.png" mode="aspectFit" class="card-arrow" />
        </view>
      </view>
    </view>
    <wd-gap />
    <view class="custom-card">
      <view class="card-row">
        <!-- 左侧文本 -->
        <text class="card-title">
          手机号码
        </text>

        <!-- 右侧区域：头像 + 箭头 -->
        <view class="card-right" @click="prompt('phone')">
          <text class="card-title">
            {{ phoneNo }}
          </text>
          <image src="@/static/icon-arrow-right.png" mode="aspectFit" class="card-arrow" />
        </view>
      </view>
    </view>
    <wd-gap />
    <view class="custom-card">
      <view class="card-row">
        <!-- 左侧文本 -->
        <text class="card-title">
          生日
        </text>

        <!-- 右侧区域：头像 + 箭头 -->
        <view class="card-right" @click="showCalendar">
          <text class="card-title">
            {{ birthday }}
          </text>
          <image src="@/static/icon-arrow-right.png" mode="aspectFit" class="card-arrow" />
        </view>
      </view>
    </view>
    <wd-gap />
    <view class="custom-card" v-if="false">
      <view class="card-row" @click="toVip">
        <!-- 左侧文本 -->
        <text class="card-title">
          权益详情
        </text>

        <!-- 右侧区域：头像 + 箭头 -->
        <view class="card-right">
          <text class="card-title">
            更多
          </text>
          <image src="@/static/icon-arrow-right.png" mode="aspectFit" class="card-arrow" />
        </view>
      </view>
    </view>
  </view>
  <wd-action-sheet v-model="show" :actions="actions" @close="close" @select="select" />
  <wd-datetime-picker
    ref="calendarRef" v-model="birthdayTs" label="日期选择" type="date" :max-date="maxDate"
    :min-date="minDate" @confirm="handleConfirm"
  />
</template>

<style scoped>
.custom-card {
  background-color: #31436f;
  width: 90%;
  height: 80px;
  border-radius: 12px;
  box-sizing: border-box;
  display: flex;
  padding: 0 16px;
  align-items: center;
}

/* 单行布局 */
.card-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

/* 左侧文本 */
.card-title {
  color: #fff;
  font-size: 16px;
  font-weight: bold;
}

/* 右侧区域：头像 + 箭头 */
.card-right {
  display: flex;
  align-items: center;
}

/* 头像 */
.card-avatar {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  margin-right: 8px;
}

/* 箭头 */
.card-arrow {
  width: 16px;
  height: 16px;
}

.page-bg {
  position: relative;
  width: 100%;
  height: 100vh;
}

.content {
  width: 100%;
  display: flex;
  height: 100vh;
  flex-direction: column;
  align-items: center;
  /* ⬅︎ 水平居中关键 */
}

.bg-img {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
}

/* 导航栏容器 */
.header-wrapper {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  height: 44px;
  /* 可根据导航栏高度调整 */
}

/* 左侧图标靠左 */
.header-left {
  display: flex;
  position: absolute;
  left: 16px;
  align-items: center;
}

.icon {
  width: 14px;
  height: 14px;
  margin-right: 14px;
}

/* 中间文字水平居中 */
.header-center {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
}

.header-text {
  color: white;
  font-size: 16px;
  font-weight: bold;
}
</style>
