<template>

  <view class="page">

    <!-- #ifdef H5 -->

    <view class="fallback">

      <view class="fallback-icon"></view>

      <text class="title">正在打开分析页</text>

      <text class="tip">{{ tip || "H5 将全屏打开分析，拍照更稳定" }}</text>

      <button class="retry" @click="openAnalyzer">立即前往</button>

    </view>

    <!-- #endif -->



    <!-- #ifndef H5 -->

    <web-view v-if="url" :src="url" @error="onWebError"></web-view>

    <view v-else class="fallback">

      <view class="fallback-icon"></view>

      <text class="title">还差一步就能开始</text>

      <text class="tip">{{ tip }}</text>

      <button class="retry" @click="openAnalyzer">重试</button>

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

  onShow() {

    this.openAnalyzer();

  },

  methods: {

    buildAnalyzeUrl() {

      const api = encodeURIComponent(config.API_BASE.replace(/\/?$/, "/"));

      const base = config.FACE_H5_URL;

      let from = "mp";

      // #ifdef H5

      from = "h5";

      // #endif

      return (

        base +

        (base.indexOf("?") >= 0 ? "&" : "?") +

        "from=" +

        from +

        "&api=" +

        api +

        "&t=" +

        Date.now()

      );

    },

    openAnalyzer() {

      const url = this.buildAnalyzeUrl();

      // #ifdef H5

      // iframe 内拍照在多数手机浏览器会卡住，H5 改为全页打开分析

      this.tip = "正在跳转到分析页…";

      window.location.href = url;

      return;

      // #endif

      this.url = url;

      this.tip = "";

    },

    onWebError() {

      this.url = "";

      this.tip =

        "分析页无法打开。个人主体小程序通常不支持 web-view；请配置业务域名或使用 H5：https://lumii.dhfg.uno/app/face/";

    },

  },

};

</script>



<style lang="scss">

@import "../../styles/analyze.scss";

</style>


