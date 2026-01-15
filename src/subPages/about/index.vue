<script setup lang="ts">
definePage({
  name: "about",
  layout: "default",
});
function handleClickLeft() {
  uni.navigateBack();
}
const agreement = `
<div style="padding: 20px; line-height: 1.6; color: #fff;">

  <h3 style="color: #fff; margin-bottom: 16px;">
    睿灵娃娃（Realing）品牌介绍
  </h3>

  <p style="margin-bottom: 16px;">
    睿灵娃娃创立于 2019 年，是艺术与科技融合的卓越品牌，在硅胶仿真智能机器人领域处于领军地位。
  </p>

  <p style="margin-bottom: 16px;">
    品牌采用进口医用级硅胶材料，安全无毒无味；通过精细的三维建模设计与高标准模具精修工艺，使产品仿真度极高，手感贴近真人。细节处理严谨自然，整体形态逼真生动。
  </p>

  <p style="margin-bottom: 16px;">
    睿灵娃娃持续投入 AI 智能技术研发，结合先进的人机交互系统，为用户提供更具真实感的生理与情感陪伴体验。品牌在设计与生产环节实行严格质量控制，确保每一件产品的安全性与品质稳定性。
  </p>

  <p style="margin-bottom: 24px;">
    睿灵娃娃秉持“专注智能情绪陪伴，乐享互动情趣生活”的品牌理念，定位中高端市场，以精致、悦目、匠心独具的设计风格拓展爱的表达方式，探索更深层次的亲密关系体验。产品以高品质材料、精湛工艺和独特设计著称，质感上乘、体验卓越，致力于以高性价比回馈用户，打造真实细腻的陪伴体验，成为用户值得信赖的伙伴与伴侣。
  </p>

  <h3 style="color: #fff; margin-bottom: 16px;">
    用户协议
  </h3>

  <p style="margin-bottom: 16px;">
    欢迎您使用本产品。在使用本产品前，请您仔细阅读并充分理解本《用户协议》。当您开始使用本产品时，即表示您已阅读、理解并同意接受本协议的全部内容。
  </p>

  <h4 style="color: #fff; margin: 20px 0 12px 0;">
    一、使用规则
  </h4>

  <p style="margin-bottom: 16px;">
    用户在使用本产品过程中，应遵守中华人民共和国相关法律法规，不得利用本产品从事任何违法、违规或侵害他人合法权益的行为。
  </p>

  <p style="margin-bottom: 16px;">
    未经许可，用户不得对本产品进行反向工程、反编译、反汇编，或以其他方式尝试获取本产品的源代码、核心逻辑或商业机密。
  </p>

  <h4 style="color: #fff; margin: 20px 0 12px 0;">
    二、用户责任
  </h4>

  <p style="margin-bottom: 16px;">
    用户应对其在使用本产品过程中所发布、上传或产生的内容承担全部责任。如因用户行为导致任何第三方索赔、损失或纠纷，用户应自行承担相应责任。
  </p>

  <h4 style="color: #fff; margin: 20px 0 12px 0;">
    三、免责声明
  </h4>

  <p style="margin-bottom: 16px;">
    本产品按「现状」提供，开发者不对产品的稳定性、准确性、完整性或适用性作出任何明示或暗示的保证。因使用或无法使用本产品所产生的任何直接、间接、附带或后果性损失，开发者不承担任何责任。
  </p>

  <h4 style="color: #fff; margin: 20px 0 12px 0;">
    四、协议变更
  </h4>

  <p style="margin-bottom: 16px;">
    开发者有权根据实际情况对本协议内容进行调整或更新，协议变更后将以适当方式进行公示。若用户在协议变更后继续使用本产品，即视为同意更新后的协议内容。
  </p>

</div>
`;
</script>

<template>
  <wd-navbar
    custom-style="background-color: transparent !important; border-bottom: none !important;"
    :bordered="false"
    placeholder
    safe-area-inset-top
    left-arrow
    fixed
    @click-left="handleClickLeft"
  >
    <template #title>
      <text style="color: #ffffff; font-size: 16px; font-weight: bold">
        关于睿灵REALING
      </text>
    </template>
    <template #left>
      <image
        style="width: 7px; height: 14px"
        src="@/static/icon-arrow-left.png"
        mode="aspectFill"
      />
    </template>
  </wd-navbar>

  <!-- 页面内容 -->
  <view class="content">
    <wd-gap />
    <image src="@/static/logo.png" style="width: 131px; height: 124px" />
    <wd-gap />
    <image src="@/static/about-line.png" mode="widthFix" style="width: 80%" />

    <scroll-view scroll-y style="height: 60vh">
      <view class="p-4">
        <uv-parse :content="agreement" />
      </view>
  <wd-gap safe-area-bottom height="180rpx"></wd-gap>

    </scroll-view>
  </view>
</template>

<style scoped>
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
}
.bg-img {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
}
.about-card {
  width: 80%;
  text-align: left;
}
.about-card :deep(.wd-card__header) {
  padding: 16px 0;
}
.about-card :deep(.wd-card__body) {
  padding: 0;
}
</style>
