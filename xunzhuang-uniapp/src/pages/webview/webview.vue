<template>
  <view class="page">
    <web-view v-if="url" :src="url"></web-view>
  </view>
</template>

<script>
export default {
  data() {
    return { url: "" };
  },
  onLoad(query) {
    const url = query.url ? decodeURIComponent(query.url) : "";
    if (!url) {
      uni.showToast({ title: "链接无效", icon: "none" });
      setTimeout(() => uni.navigateBack({ delta: 1 }), 500);
      return;
    }
    this.url = url;
  },
};
</script>

<style>
.page {
  min-height: 100vh;
}
</style>
