<script setup lang="ts">
import type {
  RoleItemDTO,
  SetDevicePtsRoleNameRequest,
  SetDevicePtsRoleRequest,
  SetDevicePtsVoiceRequest,
} from "@/api/globals";
import type { MembershipCode } from "@/constants/membership";
import { computed, nextTick, ref, watch } from "vue";
import { useMessage } from "wot-design-uni";
import { createGlobalLoadingMiddleware } from "@/api/core/middleware";
import { isVip, MembershipByCode } from "@/constants/membership";

const message = useMessage("wd-message-box-slot");
const userStore = useUserStore();
const code: MembershipCode = (userStore.userInfo?.membership?.product
  ?.productCode || "vip_free") as MembershipCode;
definePage({
  name: "device",
  layout: "tabbar",
  style: {
    navigationBarTitleText: "设备",
  },
});
const globalMessage = useGlobalMessage();
const globalToast = useGlobalToast();

interface BatteryStatus {
  level: number; // 电量百分比
  isCharging: boolean; // 是否在充电
  icon: string; // 图标路径
  color: string; // 颜色
}
const {
  data: rolesResponse,
  send: fetchRoles,
  onSuccess: onRolesLoaded,
} = useRequest(Apis.miniAppRoleController.listRoles({}), {
  immediate: false,
  middleware: createGlobalLoadingMiddleware({
    delay: 500,
    loadingText: "正在获取角色...",
  }),
});
onShow(() => {
  console.log("Tab 页显示，刷新角色列表");
  fetchRoles();
});
const selectedRoleIndex = ref(0);
const currentRole = computed(() => {
  return rolesResponse.value?.roles?.[selectedRoleIndex.value];
});

// 角色加载成功后，根据设备的ptsRoleId初始化选中的角色
onRolesLoaded((res) => {
  if (currentDevice.value && currentDevice.value.ptsRoleId) {
    const index = res.data.roles.findIndex(
      (role) => role.roleId === currentDevice.value!.ptsRoleId,
    );
    if (index !== -1) {
      selectedRoleIndex.value = index;
    }
  }
});
const tempRoleIndex = ref(0);
const progress = ref(30); // 初始进度
const router = useRouter();
const currentDevice =
  computed(() => userStore.currentDevice) ||
  onShow(() => {
    // 页面显示时的逻辑
    console.log("当前设备:", userStore.currentDevice);
  });
// 点击
function onTap(e) {
  updateProgress(e.detail.x);
}

// 滑动
function onTouch(e) {
  updateProgress(e.touches[0].pageX);
}
function toBluetooth() {
  router.push({
    name: "bluetooth",
  });
}
function toRoleSetting() {
  globalMessage.confirm({
    title: "温馨提示",
    msg: "角色配置为会员专享功能，是否前往开通会员？",
    confirmButtonText: "去开通",
    success: (res) => {
      if (res.action === "confirm") {
        // 执行删除操作
        router.push({
          name: "renew",
        });
      }
    },
    fail: (res) => {},
  });
}
// 更新进度
function updateProgress(x) {
  const query = uni.createSelectorQuery();
  query
    .select(".slider-container")
    .boundingClientRect((rect) => {
      if (!rect) return;
      let p = ((x - rect.left) / rect.width) * 100;
      p = Math.max(0, Math.min(100, p)); // 限制 0-100
      progress.value = p;
    })
    .exec();
}
function getBatteryStatus(): BatteryStatus {
  if (!currentDevice.value) {
    return {
      level: 0,
      isCharging: false,
      icon: "i-carbon:battery-error",
      color: "#F44336",
    };
  }
  const level = Math.min(
    100,
    Math.max(0, currentDevice.value?.deviceInfo?.battery?.percent ?? 0),
  );

  if (level >= 80) {
    return {
      level,
      isCharging: false,
      icon: "i-carbon:battery-full",
      color: "#4CAF50",
    };
  }

  if (level >= 50) {
    return {
      level,
      isCharging: false,
      icon: "i-carbon:battery-half",
      color: "#8BC34A",
    };
  }

  if (level >= 40) {
    return {
      level,
      isCharging: false,
      icon: "i-carbon:battery-quarter",
      color: "#FFC107",
    };
  }

  if (level >= 20) {
    return {
      level,
      isCharging: false,
      icon: "i-carbon:battery-low",
      color: "#FF9800",
    };
  }

  return {
    level,
    isCharging: false,
    icon: "i-carbon:battery-empty",
    color: "#F44336",
  };
}
function navigateTo(name: string) {
  router.push({
    name,
  });
}

const baseSpeed = ref(1.0);
const baseTone = ref(1.0);
const baseAge = ref(20);
const baseHumor = ref(1.0);
const actionType = ref("speed");
const actions = ref([
  {
    name: "0.6",
    value: 0.6,
  },
  {
    name: "0.8",
    value: 0.8,
  },
  {
    name: "1.0",
    value: 1.0,
  },
  {
    name: "1.2",
    value: 1.2,
  },
  {
    name: "1.4",
    value: 1.4,
  },
]);
const ages = [
  {
    name: "16",
    value: 16,
  },
  {
    name: "18",
    value: 18,
  },
  {
    name: "20",
    value: 20,
  },
  {
    name: "22",
    value: 22,
  },
  {
    name: "24",
    value: 24,
  },
];

// 预计算滚轮展示数据，避免模板计算报错
const speedOptions = computed(() =>
  actions.value.map((item) => ({
    value: item.value,
    labels: [
      (item.value - 0.4).toFixed(1),
      (item.value - 0.2).toFixed(1),
      item.value.toFixed(1),
      (item.value + 0.2).toFixed(1),
      (item.value + 0.4).toFixed(1),
    ],
  })),
);

const ageOptions = computed(() =>
  ages.map((item) => ({
    value: item.value,
    labels: [
      item.value - 4,
      item.value - 2,
      item.value,
      item.value + 2,
      item.value + 4,
    ],
  })),
);

// 独立的 current 变量，避免模板直接绑定函数导致的小程序报错
const speedCurrent = ref(0);
const toneCurrent = ref(0);
const ageCurrent = ref(0);
const humorCurrent = ref(0);

function getInitialIndex(value: number, type: string) {
  const list = type === "age" ? ages : actions.value;
  const idx = list.findIndex((i) => i.value === value);
  return idx > -1 ? idx : 0;
}

// 监听基础值变化并初始化索引
watch(
  [baseSpeed, baseTone, baseAge, baseHumor],
  () => {
    speedCurrent.value = getInitialIndex(baseSpeed.value, "speed");
    toneCurrent.value = getInitialIndex(baseTone.value, "tone");
    ageCurrent.value = getInitialIndex(baseAge.value, "age");
    humorCurrent.value = getInitialIndex(baseHumor.value, "humor");
  },
  { immediate: true },
);

function onRollerChange(e: any, type: string) {
  if (!currentDevice.value) {
    globalToast.warning("暂无绑定设备,请先绑定");
    return;
  }
  const index = e.detail.current;
  const list = type === "age" ? ages : actions.value;
  const item = list[index];

  // 同步更新对应的 current 变量，防止 UI 渲染不同步
  if (type === "speed") speedCurrent.value = index;
  else if (type === "tone") toneCurrent.value = index;
  else if (type === "age") ageCurrent.value = index;
  else if (type === "humor") humorCurrent.value = index;

  if (!isVip(code)) {
    toRoleSetting();
    // 如果不是 VIP，在下个周期切回原索引
    nextTick(() => {
      if (type === "speed")
        speedCurrent.value = getInitialIndex(baseSpeed.value, "speed");
      else if (type === "tone")
        toneCurrent.value = getInitialIndex(baseTone.value, "tone");
      else if (type === "age")
        ageCurrent.value = getInitialIndex(baseAge.value, "age");
      else if (type === "humor")
        humorCurrent.value = getInitialIndex(baseHumor.value, "humor");
    });
    return;
  }

  actionType.value = type;
  select({ item, index });
}

const { send: setDevicePtsRoleName, onSuccess: setDevicePtsRoleNameSuccess } =
  useRequest(
    (config: {
      pathParams: { deviceId: number };
      data: SetDevicePtsRoleNameRequest;
    }) => Apis.miniAppDeviceController.setDevicePtsRoleName(config),
    {
      immediate: false,
    },
  );
// 注册成功回调
setDevicePtsRoleNameSuccess((res) => {
  console.log("设置角色名成功", res.data.message);
  globalToast.success(res.data.message);
});

const {
  send: setDevicePtsRole,
  onError: setDevicePtsRoleError,
  onSuccess: setDevicePtsRoleSuccess,
} = useRequest(
  (config: {
    pathParams: { deviceId: string };
    data: SetDevicePtsRoleRequest;
  }) => Apis.miniAppDeviceController.setDevicePtsRole(config),
  {
    immediate: false,
    middleware: createGlobalLoadingMiddleware({
      loadingText: "正在设置角色...",
    }),
  },
);
setDevicePtsRoleError((res) => {
  console.error("setDevicePtsRoleError", res);
  if (res.error.code === 2003) {
    toRoleSetting();
    return;
  }
  globalToast.error(res.error.message);
});
setDevicePtsRoleSuccess((res) => {
  selectedRoleIndex.value = tempRoleIndex.value;
  globalToast.success("设置角色成功");
});
const { send: setDevicePtsVoice } = useRequest(
  (config: {
    pathParams: { deviceId: string };
    data: SetDevicePtsVoiceRequest;
  }) => Apis.miniAppDeviceController.setDevicePtsVoice(config),
  {
    immediate: false,
  },
);
function changeName() {
  if (!currentDevice.value) {
    globalToast.warning("暂无绑定设备,请先绑定");
    return;
  }
  globalMessage.prompt({
    title: "修改名称",
    inputValue: "",
    inputPlaceholder: "请输入新的名称",
    success: async (res) => {
      if (res.action === "confirm") {
        console.log("用户输入:", res.value);
        await setDevicePtsRoleName({
          pathParams: {
            deviceId: currentDevice.value!.deviceId,
          },
          data: {
            name: String(res.value),
          },
        });
      }
    },
    fail: (res) => {
      console.log("用户取消输入");
    },
  });
}
function select({
  item,
  index,
}: {
  item: { name: string; value: number };
  index: number;
}) {
  switch (actionType.value) {
    case "speed":
      setDevicePtsVoice({
        pathParams: {
          deviceId: currentDevice.value!.deviceId,
        },
        data: {
          speed: item.value,
        },
      });
      baseSpeed.value = item.value;
      break;
    case "tone":
      setDevicePtsVoice({
        pathParams: {
          deviceId: currentDevice.value!.deviceId,
        },
        data: {
          tone: item.value,
        },
      });
      baseTone.value = item.value;
      break;
    case "age":
      setDevicePtsVoice({
        pathParams: {
          deviceId: currentDevice.value!.deviceId,
        },
        data: {
          age: item.value,
        },
      });
      baseAge.value = item.value;
      break;
    case "humor":
      setDevicePtsVoice({
        pathParams: {
          deviceId: currentDevice.value!.deviceId,
        },
        data: {
          humor: item.value,
        },
      });
      baseHumor.value = item.value;
      break;
  }
}
function bindPtsRole(item: RoleItemDTO, index: number) {
  console.log("currentDevice", currentDevice.value);
  // if (!currentDevice.value) {
  //   globalToast.warning("暂无绑定设备,请先绑定");
  //   return;
  // }
  if (selectedRoleIndex.value === index) {
    return;
  }
  tempRoleIndex.value = index;
  if(userStore.touristMode){
    selectedRoleIndex.value = index
    console.log('selectedRoleIndex',selectedRoleIndex.value,index)
  }
  if (!userStore.touristMode) {
    message
      .confirm({
        title: "确定选择?",
      })
      .then(() => {
        setDevicePtsRole({
          pathParams: {
            deviceId: currentDevice.value!.deviceId,
          },
          data: {
            ptsRoleId: item.roleId,
          },
        });
      })
      .catch((error) => {
        console.log(error);
      });
  } else {
    globalToast.success("设置角色成功");
  }
}
const tagList = computed(() =>
  (currentRole.value?.tags || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean),
);
const tagTypes = ["primary", "success", "warning", "danger", "info"];
</script>

<template>
  <wd-navbar
    custom-style="background-color: transparent !important; border-bottom: none !important;"
    :bordered="false"
    placeholder
    safe-area-inset-top
    fixed
  >
    <template #title>
      <text style="color: #ffffff; font-size: 16px; font-weight: bold">
        设备
      </text>
    </template>
    <template #left>
      <view class="header-left">
        <image
          src="@/static/icon-notification.png"
          mode="aspectFit"
          class="icon"
          @click.stop="navigateTo('notice')"
        />
      </view>
    </template>
  </wd-navbar>
  <scroll-view class="content-scroll" scroll-y enable-back-to-top>
    <!-- 页面内容 -->
    <view class="content">
      <wd-gap />

      <view class="device-avatar-container">
        <image
          :src="currentRole?.avatarUrl || '@/static/avatar-default.png'"
          mode="aspectFit"
          class="device-avatar-img"
        />
      </view>
      <wd-gap />
      <view style="display: flex; align-items: flex-end">
        <wd-text
          :text="
            currentDevice?.ptsRoleName ||
            currentDevice?.ptsRoleNameAlias ||
            '暂无绑定设备'
          "
          custom-style="color:#fff; font-size:36rpx;"
        />

        <image
          src="@/static/icon-edit.png"
          mode="aspectFit"
          style="
            width: 12px;
            height: 12px;
            margin-left: 2px;
            margin-bottom: 4px;
          "
          @click="changeName"
        />
      </view>
      <view class="wrap">
        <!-- 左侧组：图标在左，文字在右 -->
        <view class="group">
          <app-icon
            :name="getBatteryStatus().icon"
            :color="getBatteryStatus().color"
            :size="24"
          />
          <wd-text
            :text="`电池电量: ${currentDevice?.deviceInfo?.battery?.percent ? `${currentDevice?.deviceInfo?.battery?.percent}%` : '--'}`"
            custom-style="color:#fff;margin-left:12rpx"
          />
        </view>
        <!-- 右侧组：文字在左，图标在右 -->
        <view class="group">
          <!-- <image
            src="@/static/icon-endurance.png"
            mode="aspectFit"
            style="width: 20px; height: 20px; margin-right: 4px"
          />
          <wd-text text="续航时间:3小时" custom-style="color:#fff" /> -->
        </view>
      </view>
      <view class="gradient-divider" />
      <view v-if="false" class="wrap">
        <wd-text text="角色配置" custom-style="color:#fff;font-size=52px" />
        <wd-text
          text="更多>"
          custom-style="color:#fff;font-size=52px"
          @click="toRoleSetting"
        />
      </view>

      <wd-gap />
      <view style="width: 90%; display: flex; align-items: center">
        <image
          src="@/static/icon-role.png"
          mode="aspectFit"
          style="width: 24rpx; height: 29rpx; margin-right: 4rpx"
        />
        <text style="color: #ffffff; font-size: 36rpx"> 我的角色 </text>
      </view>
      <wd-gap />
      <scroll-view scroll-x class="roles-scroll" :show-scrollbar="false">
        <view class="roles-container">
          <view
            v-for="(item, index) in rolesResponse?.roles || []"
            :key="item.roleId"
            class="role-item"
            @click="bindPtsRole(item, index)"
          >
            <view
              class="avatar-wrapper"
              :class="{ 'avatar-selected': selectedRoleIndex === index }"
            >
              <image
                :src="
                  item.avatarUrl
                    ? item.avatarUrl
                    : selectedRoleIndex === index
                      ? '/static/avatar-connected.png'
                      : '/static/avatar-unconnected.png'
                "
                mode="aspectFill"
                class="role-avatar"
              />
            </view>
            <text class="role-name">
              {{ item?.name || "未命名" }}
            </text>
          </view>
        </view>
      </scroll-view>
      <wd-gap />
      <wd-card
        v-if="selectedRoleIndex !== -1"
        custom-style="background-color:#31436F;width:85%;padding: 20rpx;"
      >
        <wd-text
          :text="`性别:${
            currentRole?.gender === '2'
              ? '男'
              : currentRole?.gender === '1'
                ? '女'
                : '未知'
          }`"
        />
        <wd-gap />
        <view style="gap: 12rpx; display: flex">
          <wd-tag
            v-for="(tag, index) in tagList"
            :key="index"
            :type="tagTypes[index % tagTypes.length]"
          >
            {{ tag }}
          </wd-tag>
        </view>
        <wd-gap />
        <wd-text :text="currentRole?.shortDescription || ''" />
      </wd-card>
      <wd-gap />
      <view style="width: 90%; display: flex; align-items: center">
        <image
          src="@/static/icon-heart.png"
          mode="aspectFit"
          style="width: 24rpx; height: 29rpx; margin-right: 4rpx"
        />
        <text style="color: #ffffff; font-size: 36rpx"> 偏好设置 </text>
      </view>
      <wd-gap />
      <view style="position: relative; width: 100%">
        <view
          style="
            width: 100%;
            display: flex;
            flex-direction: column;
            align-items: center;
          "
        >
          <!-- 第一行 -->
          <view
            style="
              width: 90%;
              display: flex;
              flex-direction: row;
              justify-content: space-between;
              margin-bottom: 20rpx;
            "
          >
            <!-- 左侧 -->
            <view
              style="
                flex: 1;
                display: flex;
                flex-direction: column;
                justify-content: center;
                margin-right: 10rpx;
              "
            >
              <text style="color: #ffffff; font-size: 30rpx"> 语速 </text>
              <view class="preference-card">
                <swiper
                  class="roller-swiper"
                  :current="speedCurrent"
                  @change="(e) => onRollerChange(e, 'speed')"
                >
                  <swiper-item
                    v-for="(item, index) in speedOptions"
                    :key="index"
                  >
                    <view class="roller-item">
                      <text class="roller-label-small">
                        {{ item.labels[0] }}
                      </text>
                      <wd-divider vertical />
                      <text class="roller-label-medium">
                        {{ item.labels[1] }}
                      </text>
                      <wd-divider vertical />
                      <text class="roller-label-large">
                        {{ item.labels[2] }}
                      </text>
                      <wd-divider vertical />
                      <text class="roller-label-medium">
                        {{ item.labels[3] }}
                      </text>
                      <wd-divider vertical />
                      <text class="roller-label-small">
                        {{ item.labels[4] }}
                      </text>
                    </view>
                  </swiper-item>
                </swiper>
              </view>
            </view>

            <!-- 右侧 -->
            <view
              style="
                flex: 1;
                display: flex;
                flex-direction: column;
                justify-content: center;
                margin-left: 10rpx;
              "
            >
              <text style="color: #ffffff; font-size: 30rpx"> 语气 </text>
              <view class="preference-card">
                <swiper
                  class="roller-swiper"
                  :current="toneCurrent"
                  @change="(e) => onRollerChange(e, 'tone')"
                >
                  <swiper-item
                    v-for="(item, index) in speedOptions"
                    :key="index"
                  >
                    <view class="roller-item">
                      <text class="roller-label-small">
                        {{ item.labels[0] }}
                      </text>
                      <wd-divider vertical />
                      <text class="roller-label-medium">
                        {{ item.labels[1] }}
                      </text>
                      <wd-divider vertical />
                      <text class="roller-label-large">
                        {{ item.labels[2] }}
                      </text>
                      <wd-divider vertical />
                      <text class="roller-label-medium">
                        {{ item.labels[3] }}
                      </text>
                      <wd-divider vertical />
                      <text class="roller-label-small">
                        {{ item.labels[4] }}
                      </text>
                    </view>
                  </swiper-item>
                </swiper>
              </view>
            </view>
          </view>

          <!-- 第二行 -->
          <view
            style="
              width: 90%;
              display: flex;
              flex-direction: row;
              justify-content: space-between;
            "
          >
            <!-- 左侧 -->
            <view
              style="
                flex: 1;
                display: flex;
                flex-direction: column;
                justify-content: center;
                margin-right: 10rpx;
              "
            >
              <text style="color: #ffffff; font-size: 30rpx"> 年龄 </text>
              <view class="preference-card">
                <swiper
                  class="roller-swiper"
                  :current="ageCurrent"
                  @change="(e) => onRollerChange(e, 'age')"
                >
                  <swiper-item v-for="(item, index) in ageOptions" :key="index">
                    <view class="roller-item">
                      <text class="roller-label-small">
                        {{ item.labels[0] }}
                      </text>
                      <wd-divider vertical />
                      <text class="roller-label-medium">
                        {{ item.labels[1] }}
                      </text>
                      <wd-divider vertical />
                      <text class="roller-label-large">
                        {{ item.labels[2] }}
                      </text>
                      <wd-divider vertical />
                      <text class="roller-label-medium">
                        {{ item.labels[3] }}
                      </text>
                      <wd-divider vertical />
                      <text class="roller-label-small">
                        {{ item.labels[4] }}
                      </text>
                    </view>
                  </swiper-item>
                </swiper>
              </view>
            </view>

            <!-- 右侧 -->
            <view
              style="
                flex: 1;
                display: flex;
                flex-direction: column;
                justify-content: center;
                margin-left: 10rpx;
              "
            >
              <text style="color: #ffffff; font-size: 30rpx"> 幽默度 </text>
              <view class="preference-card">
                <swiper
                  class="roller-swiper"
                  :current="humorCurrent"
                  @change="(e) => onRollerChange(e, 'humor')"
                >
                  <swiper-item
                    v-for="(item, index) in speedOptions"
                    :key="index"
                  >
                    <view class="roller-item">
                      <text class="roller-label-small">
                        {{ item.labels[0] }}
                      </text>
                      <wd-divider vertical />
                      <text class="roller-label-medium">
                        {{ item.labels[1] }}
                      </text>
                      <wd-divider vertical />
                      <text class="roller-label-large">
                        {{ item.labels[2] }}
                      </text>
                      <wd-divider vertical />
                      <text class="roller-label-medium">
                        {{ item.labels[3] }}
                      </text>
                      <wd-divider vertical />
                      <text class="roller-label-small">
                        {{ item.labels[4] }}
                      </text>
                    </view>
                  </swiper-item>
                </swiper>
              </view>
            </view>
          </view>
        </view>
      </view>

      <wd-gap />
    </view>
    <wd-gap safe-area-bottom height="80" />
  </scroll-view>
  <wd-message-box selector="wd-message-box-slot">
    <view
      style="
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 12rpx;
      "
    >
      <view class="avatar-wrapper">
        <image
          :src="rolesResponse?.roles?.[tempRoleIndex]?.avatarUrl"
          mode="aspectFill"
          class="role-avatar"
        />
      </view>
      <wd-text
        :text="rolesResponse?.roles?.[tempRoleIndex]?.shortDescription"
      />
    </view>
  </wd-message-box>
</template>

<style scoped>
.device-avatar-container {
  width: 100px;
  height: 100px;
  background-image: url("@/static/avatar-default.png");
  background-size: cover;
  background-position: center;
  border-radius: 50%;
  overflow: hidden;
}

.device-avatar-img {
  width: 100%;
  height: 100%;
}

.slider-container {
  position: relative;
  width: 100%;
  height: 14px;
  margin: 20px 0;
}
.bg-wrapper {
  width: 60px; /* 你想要的宽高 */
  height: 60px;
  position: relative;
  overflow: hidden;
  border-radius: 16px; /* 可选圆角 */
}

.bg-img {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}
.content-scroll {
  width: 100%;
  height: calc(100vh - 44px - 50px); /* navbar + tabbar */
  padding-bottom: calc(50px + env(safe-area-inset-bottom));
  box-sizing: border-box;
}
.square-content {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%); /* 垂直 + 水平居中 */
  color: white;
  font-size: 20px;
  font-weight: bold; /* 可选，加粗更醒目 */
  text-align: center;
}
.slider-track {
  position: absolute;
  top: 50%;
  width: 100%;
  height: 11px;
  background-image: linear-gradient(90deg, #49beff 0%, #8048ff 100%);
  border-radius: 6px;
  transform: translateY(-50%);
}

.slider-fill {
  position: absolute;
  left: 0;
  top: 50%;
  height: 11px;
  background: #657db3;
  border-radius: 3px;
  transform: translateY(-50%);
}

.slider-thumb {
  position: absolute;
  top: 50%;
  width: 20px;
  height: 20px;
  background:
    linear-gradient(90deg, #8048ff, #ff9ab1) border-box,
    transparent padding-box;
  border-radius: 50%;
  transform: translate(-50%, -50%);
}
/* 外层容器，用于边框和圆角 */
.textarea-wrap {
  border: 1px solid #707070; /* 边框颜色 */
  border-radius: 12px; /* 圆角 */
  background-color: #1c2742; /* 内部背景色 */
  padding: 4px; /* 内边距，防止文字贴边 */
  width: 100%; /* 宽度可根据需求调整 */
  box-sizing: border-box;
}

/* textarea 本身 */
.custom-textarea {
  width: 90%;
  min-height: 80px; /* 高度可调 */
  background-color: #1c2742; /* 与外层一致，保持深色背景 */
  color: #fff; /* 输入文字颜色 */
  font-size: 16px;
  border: none; /* 去掉默认边框 */
  outline: none; /* 去掉聚焦边框 */
  resize: none; /* 禁止用户拖动改变大小（H5有效） */
  padding: 8px;
  border-radius: 8px; /* 内部圆角，可略小于外层圆角 */
}

.gradient-divider {
  width: 90%;
  height: 2px;
  background: linear-gradient(90deg, #8048ff 0%, #ff9ab1 100%);
  border-radius: 999px; /* 圆角让线更柔和，SVG 默认也有 */
}
.wrap {
  display: flex;
  justify-content: space-between; /* 两组分别靠左右 */
  align-items: center;
  padding: 16px;
  width: 90%;
  /* 如果需要占满屏幕宽度，外层父容器通常就是 body/页面根，不用额外设置 */
}

.group {
  display: flex;
  align-items: center; /* icon 和 text 垂直居中 */
}

.preference-card {
  width: 324rpx;
  height: 128rpx;
  margin-top: 12rpx;
  background-image: linear-gradient(90deg, #31436f 0%, #24345f 100%);
  border: 1rpx solid #ffffff;
  border-radius: 12rpx;
  box-sizing: border-box;
  overflow: hidden;
}

.roller-swiper {
  width: 100%;
  height: 128rpx;
}

.roller-item {
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: space-around;
  align-items: center;
  padding: 0 20rpx;
  box-sizing: border-box;
}

.roller-label-small {
  color: white;
  font-size: 16rpx;
  opacity: 0.6;
}

.roller-label-medium {
  color: white;
  font-size: 28rpx;
  opacity: 0.8;
}

.roller-label-large {
  color: white;
  font-size: 40rpx;
  font-weight: bold;
}

.page-bg {
  position: relative;
  width: 100%;
  height: 100vh;
}

.content {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center; /* ⬅︎ 水平居中关键 */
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
  height: 44px; /* 可根据导航栏高度调整 */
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

.api-test-section {
  width: 90%;
  margin-top: 20px;
}

.result-display {
  background-color: rgba(28, 39, 66, 0.8);
  border: 1px solid #707070;
  border-radius: 8px;
  padding: 12px;
  margin-top: 8px;
}

.user-status {
  background-color: rgba(28, 39, 66, 0.6);
  border: 1px solid #707070;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 16px;
}

.button-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.roles-scroll {
  width: 90%;
  white-space: nowrap;
}

.roles-container {
  display: flex;
  gap: 16px;
}

.role-item {
  width: 70px;
  text-align: center;
  flex-shrink: 0; /* 🔥关键：不被压缩，才能横向滚动 */
}

.avatar-wrapper {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  border: solid 2rpx #fff;
  overflow: hidden; /* 关键 */
  margin: 0 auto;
  background: #222; /* 可选，防止透明图穿帮 */
  transition: border-color 0.3s ease;
}

.avatar-wrapper.avatar-selected {
  border: solid 3rpx #ff0000; /* 选中时红色边框 */
}

.role-avatar {
  width: 100%;
  height: 100%;
}
.role-name {
  display: block;
  margin-top: 8rpx;
  font-size: 32rpx;
  font-weight: 500;
  color: #ffffff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
