<template>
  <view class="page">
    <!-- #ifdef H5 -->
    <view v-if="url" class="face-frame-wrap">
      <iframe class="face-frame" :src="url" title="博主入驻" />
    </view>
    <view v-else class="fallback">
      <view class="fallback-icon"></view>
      <text class="title">正在打开入驻页</text>
      <text class="tip">{{ tip || "即将进入博主入驻…" }}</text>
      <button class="retry" @click="openApplyPage">立即前往</button>
      <button class="retry ghost" @click="goHome">回首页</button>
    </view>
    <!-- #endif -->

    <!-- #ifndef H5 -->
    <web-view v-if="url" :src="url" @error="onWebError"></web-view>
    <view v-else class="fallback">
      <view class="fallback-icon"></view>
      <text class="title">入驻页暂时打不开</text>
      <text class="tip">{{ tip }}</text>
      <button class="retry" @click="openApplyPage">重试</button>
      <button class="retry ghost" @click="goHome">回首页</button>
    </view>
    <!-- #endif -->
  </view>
</template>

<script>
import config from "../../utils/config.js";

export default {
  data() {
    return {
      url: "",
      tip: "",
    };
  },
  onLoad() {
    this.openApplyPage();
  },
  methods: {
    buildApplyUrl() {
      const api = encodeURIComponent(config.API_BASE.replace(/\/?$/, "/"));
      return (
        config.FACE_H5_URL +
        "creator-apply.html?from=h5&api=" +
        api +
        "&t=" +
        Date.now()
      );
    },
    openApplyPage() {
      this.url = this.buildApplyUrl();
      this.tip = "";
    },
    goHome() {
      uni.switchTab({ url: "/pages/index/index" });
    },
    onWebError() {
      this.url = "";
      this.tip =
        "入驻页无法打开。个人主体小程序通常不支持 web-view；可使用 H5：https://lumii.dhfg.uno/app/face/creator-apply.html";
    },
  },
};
</script>

<style lang="scss">
@import "../../styles/analyze.scss";

.ghost {
  margin-top: 16rpx;
  background: #fff !important;
  color: #6f9468 !important;
  border: 2rpx solid rgba(111, 148, 104, 0.35);
}

/* #ifdef H5 */
.face-frame-wrap {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  background: #fff8f1;
}

.face-frame {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
}
/* #endif */
</style>
