<template>
  <view class="page">
    <view class="scene">
      <view class="scene-sky"></view>
      <view class="scene-glow glow-a"></view>
      <view class="scene-glow glow-b"></view>
      <view class="petal petal-a"></view>
      <view class="petal petal-b"></view>
      <view class="petal petal-c"></view>
      <view class="cloud cloud-a"></view>
      <view class="cloud cloud-b"></view>
      <view class="cloud cloud-c"></view>
      <view class="scene-hill"></view>
      <view class="vanity-mirror">
        <view class="mirror-frame">
          <view class="mirror-glass">
            <view class="mirror-reflection"></view>
            <view class="mirror-shine"></view>
            <view class="mirror-blush"></view>
          </view>
        </view>
        <view class="mirror-neck"></view>
        <view class="mirror-handle"></view>
      </view>
      <image class="scene-mascot" src="/static/ai-buddy.png" mode="aspectFit" />
    </view>

    <view class="profile-card soft-card soft-enter">
      <view class="profile-top">
        <view class="profile-copy">
          <text class="greeting">你好，</text>
          <text class="name">寻妆用户</text>
          <text class="bio">小寻妆陪你找到更适合自己的妆容参考</text>
        </view>
        <view class="privacy-pill">
          <view class="pill-dot"></view>
          <text>本机分析</text>
        </view>
      </view>
    </view>

    <view class="body-wrap">
      <view
        class="creator-banner soft-card soft-enter"
        hover-class="banner-hover"
        @click="goCreatorApply"
      >
        <view class="banner-copy">
          <text class="banner-eyebrow">创作者</text>
          <text class="banner-title">博主入驻</text>
          <text class="banner-desc">上传参考照，加入公开妆容结构库</text>
        </view>
        <view class="banner-action">
          <text class="banner-cta">立即入驻</text>
          <text class="chevron">›</text>
        </view>
      </view>

      <view class="soft-card">
        <text class="section-title">设置与说明</text>
        <view class="list">
          <view
            class="menu-row"
            v-for="item in menus"
            :key="item.key"
            hover-class="row-hover"
            @click="onMenu(item.key)"
          >
            <view class="menu-icon" :class="'tone-' + item.tone"></view>
            <view class="list-copy">
              <text class="list-title">{{ item.title }}</text>
              <text class="list-sub">{{ item.desc }}</text>
            </view>
            <text class="chevron">›</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      menus: [
        {
          key: "privacy",
          title: "隐私说明",
          desc: "照片仅本机分析，不上传",
          tone: "matcha",
        },
        {
          key: "about",
          title: "关于寻妆",
          desc: "不评价颜值，只推荐适合",
          tone: "peach",
        },
      ],
    };
  },
  onShow() {
    const app = getApp();
    if (app.globalData && app.globalData.pendingCreatorHome) {
      app.globalData.pendingCreatorHome = false;
      uni.switchTab({ url: "/pages/index/index" });
    }
  },
  methods: {
    goCreatorApply() {
      uni.navigateTo({ url: "/pages/creator-apply/creator-apply" });
    },
    onMenu(key) {
      if (key === "privacy") {
        uni.showModal({
          title: "隐私说明",
          content:
            "寻妆只在当前设备分析面部结构比例，用于为你寻找更适合自己的妆容参考与美妆灵感。不做颜值评分，不做身份识别，用户照片不会上传到服务器。",
          showCancel: false,
          confirmText: "知道了",
          confirmColor: "#6F9468",
        });
        return;
      }
      if (key === "about") {
        uni.showModal({
          title: "关于寻妆",
          content:
            "寻妆：不评价颜值，只推荐适合。上传一张正面照片，在本机完成面部结构分析，不上传照片、不做颜值评价，只为你寻找更适合自己的妆容参考与美妆灵感。",
          showCancel: false,
          confirmText: "好的",
          confirmColor: "#6F9468",
        });
      }
    },
  },
};
</script>

<style lang="scss">
@import "../../styles/mine.scss";
</style>
