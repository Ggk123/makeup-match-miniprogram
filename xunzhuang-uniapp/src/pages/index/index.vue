<template>
  <view class="page">
    <view class="hero">
      <image class="hero-decor" src="/static/hero-decor.jpg" mode="aspectFill" />
      <view class="hero-veil"></view>
      <view class="hero-content">
        <view class="brand-row">
          <text class="brand">寻妆</text>
          <view class="privacy-chip">
            <view class="dot"></view>
            <text>照片仅本机分析</text>
          </view>
        </view>
        <text class="headline">不评价颜值，只推荐适合。</text>
        <text class="sub">
          上传一张正面照片，在本机完成面部结构分析，不上传照片、不做颜值评价，只为你寻找更适合自己的妆容参考与美妆灵感。
        </text>
      </view>
    </view>

    <view class="buddy-card soft-card soft-enter">
      <image class="buddy" src="/static/ai-buddy.png" mode="aspectFit" />
      <view class="buddy-copy">
        <text class="buddy-name">小寻妆</text>
        <text class="buddy-text">
          我是你的寻妆助手。上传清晰正脸照后，我会在这台设备上完成结构分析，帮你找到更适合自己的妆容参考与美妆灵感。
        </text>
      </view>
    </view>

    <view class="soft-card dims soft-enter">
      <text class="section-title">本次会看什么</text>
      <view class="dim-grid">
        <view class="dim" v-for="item in dims" :key="item.title">
          <view class="dim-icon" :style="{ background: item.bg }"></view>
          <text class="dim-title">{{ item.title }}</text>
          <text class="dim-desc">{{ item.desc }}</text>
        </view>
      </view>
    </view>

    <view
      class="creator-card soft-card soft-enter"
      hover-class="creator-hover"
      @click="goCreatorApply"
    >
      <view class="creator-badge">CREATOR</view>
      <text class="creator-title">博主入驻</text>
      <text class="creator-desc">
        如果你是美妆博主，可提交资料申请加入公开匹配库。审核通过后，结构相似的用户更容易找到你的妆容参考。
      </text>
      <text class="creator-link">提交入驻申请 ›</text>
    </view>

    <view class="cta-wrap">
      <button class="cta" hover-class="cta-hover" @click="goAnalyze">开始本机分析</button>
      <text class="cta-note">不会上传你的照片 · 不是颜值打分</text>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      dims: [
        { title: "脸型比例", desc: "长宽与上庭下庭", bg: "linear-gradient(135deg,#FFD5C2,#FFEFE6)" },
        { title: "五官布局", desc: "横向节奏关系", bg: "linear-gradient(135deg,#D7E8D1,#F3F8F0)" },
        { title: "眼眉比例", desc: "眼部形态线索", bg: "linear-gradient(135deg,#F3D48B,#FFF6DE)" },
        { title: "面部轮廓", desc: "下颌与颧骨", bg: "linear-gradient(135deg,#F6C7C0,#FFF0ED)" },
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
    goAnalyze() {
      uni.switchTab({ url: "/pages/analyze/analyze" });
    },
    goCreatorApply() {
      uni.navigateTo({ url: "/pages/creator-apply/creator-apply" });
    },
  },
};
</script>

<style lang="scss">
@import "../../styles/index.scss";
</style>
