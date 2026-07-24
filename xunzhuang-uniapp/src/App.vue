<script>
export default {
  globalData: {
    pendingCreatorHome: false,
    version: "1.0.0",
  },
  onLaunch() {
    // 寻妆 · uni-app 壳（分析能力仍由线上 H5 / web-view 承载）
  },
};
</script>

<style lang="scss">
@import "./uni.scss";

page {
  background: $cream;
  color: $ink;
  font-size: 28rpx;
  line-height: 1.55;
  font-family: "PingFang SC", "HarmonyOS Sans SC", "Helvetica Neue", sans-serif;
  box-sizing: border-box;
}

view,
text,
image,
button {
  box-sizing: border-box;
}

button {
  margin: 0;
  padding: 0;
  background: transparent;
  line-height: inherit;
  font-weight: inherit;
}

button::after {
  border: none;
}

.soft-enter {
  animation: softFade 280ms ease-out both;
}

@keyframes softFade {
  from {
    opacity: 0;
    transform: translateY(12rpx) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
</style>
