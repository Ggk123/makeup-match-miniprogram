# 寻妆 XunZhuang

**不评价颜值，只推荐适合。**

基于 MediaPipe 面部分析的妆容博主匹配推荐 · 多端开源项目（uni-app + FastAdmin）

[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](./LICENSE)
![uni-app](https://img.shields.io/badge/uni--app-Vue3-2b9939)
![MediaPipe](https://img.shields.io/badge/MediaPipe-Face%20Landmarker-007f8b)
![FastAdmin](https://img.shields.io/badge/FastAdmin-ThinkPHP5-ff69b4)

上传一张照片，在**本机**提取 9 项面部比例特征，与博主库做可解释的相似度匹配，推荐最适合你面部特征的妆容博主——不打分、不评颜值，照片也不离开你的设备。

## 在线体验

- 完整 H5：<http://47.93.0.225:1983/app/#/>
- 面部分析页：<http://47.93.0.225:1983/app/face/>

> 个人维护的演示服务器，偶尔可能不在线；打不开时可以按下面的步骤本地跑起来。

| 首页 | 面部分析页 |
|------|-----------|
| ![首页](./docs/images/demo-home.png) | ![面部分析页](./docs/images/demo-face.png) |

## 特性

- **本机面部分析**：MediaPipe Face Landmarker 在浏览器内提取面部关键点网格，计算 9 项比例特征（脸部长宽比、下颌/颧骨比、眼距比、唇形比等），照片不上传服务器
- **可解释匹配**：加权归一化距离算法，按博主库特征分布自适应缩放，每条推荐附带"为什么相似"的逐项理由
- **一套代码多端运行**：微信 / 抖音小程序 + 浏览器 H5；分析页只维护一份（`face/`），小程序通过 `web-view` 复用
- **博主入驻闭环**：入驻申请 → FastAdmin 后台审核 → 进入公开博主库
- **隐私友好**：匹配全程在客户端完成，服务端只提供博主特征向量列表

## 架构

```
┌─ 浏览器 H5：/app/ ──分析 Tab──► iframe ──┐
│                                          ▼
│                                 /app/face/（MediaPipe）
│                                          │
└─ 小程序：分析 Tab ──web-view─────────────┘
                                           │
                            本机提取 9 项特征（照片不出本机）
                                           │
                            GET /api/creator/index（博主特征库）
                                           │
                            本机加权匹配 Top3 → 页内展示

入驻：creator-apply.html → POST /api/creator/submit → 后台审核
```

| 部分 | 位置 | 职责 |
|------|------|------|
| uni-app 前端（Vue3） | `xunzhuang-uniapp/src/` | 首页、我的、分析/入驻容器、tabBar |
| 分析 / 入驻页 | `xunzhuang-uniapp/face/` | MediaPipe 本机分析、匹配算法、入驻表单 |
| H5 部署产物 | `api/public/app/` | `build:h5` + `deploy:h5` 生成（含 `app/face/`） |
| FastAdmin 后端 | `api/` | 博主库、入驻审核、公开 API |
| 文档 | `docs/` | 架构、本地联调、换域名说明 |

## 快速开始

**环境要求**：PHP ≥ 7.4、MySQL ≥ 5.7、Node.js ≥ 18、Composer；小程序开发另需 HBuilderX 和微信开发者工具。

### 1. 后端（FastAdmin）

```bash
cd api
composer install
cp .env.sample .env   # 按实际修改数据库连接
```

按 [FastAdmin 官方文档](https://doc.fastadmin.net/) 完成安装（导入数据库、访问 `install.php`），Web 根目录指向 `api/public`。

### 2. 本地域名

将 `http://apilook.com/` 指向本机 `api/public`（hosts + Nginx/Apache 虚拟主机，详见 [docs/FASTADMIN_LOCAL.md](./docs/FASTADMIN_LOCAL.md)）。

| 用途 | 地址 |
|------|------|
| API / 后台 | `http://apilook.com/` |
| 完整 H5 | `http://apilook.com/app/` |
| 分析页 | `http://apilook.com/app/face/` |

### 3. 前端（uni-app）

```bash
cd xunzhuang-uniapp
npm install
npm run build:h5 && npm run deploy:h5   # 构建并发布到 api/public/app/
```

- **H5**：浏览器打开 `http://apilook.com/app/`
- **微信小程序**：HBuilderX 打开 `xunzhuang-uniapp/`，运行到微信开发者工具（勾选"不校验合法域名"）

换域名只需改 `xunzhuang-uniapp/src/utils/config.js`（详见 [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)）。

> **平台限制**：个人主体小程序真机通常不支持 `web-view`。完整分析功能可用浏览器 H5，或升级企业/个体户主体后嵌入同一套 `/app/face/`。

## 匹配算法

核心代码在 `xunzhuang-uniapp/face/js/`，纯前端、无框架依赖，可独立阅读：

| 文件 | 职责 |
|------|------|
| `faceFeatures.js` | 从面部关键点网格中取 26 个测量点，计算 9 项归一化比例特征 |
| `matching.js` | 按博主库特征标准差缩放差值，加权求和得到相似度，输出逐项理由 |
| `quality.js` | 照片质量与关键点置信度检查 |

## 路线图

- [ ] 面部分析 + 匹配模块抽成独立可复用组件
- [ ] 匹配算法单元测试
- [ ] 英文文档
- [ ] 博主库示例数据与一键演示

欢迎提 Issue 和 PR。

## 致谢

- [FastAdmin](https://github.com/karsonzhang/fastadmin)（Apache-2.0）
- [MediaPipe](https://github.com/google-ai-edge/mediapipe)（Apache-2.0）
- [uni-app](https://github.com/dcloudio/uni-app)

## License

[Apache-2.0](./LICENSE)

---

## English

**XunZhuang** ("seeking makeup") is an open-source, multi-platform project that recommends makeup creators based on facial geometry — *no beauty scoring, only suitability matching*.

A photo is analyzed **entirely on-device** with MediaPipe Face Landmarker (facial landmark mesh → 9 normalized ratio features). A weighted, distribution-scaled similarity algorithm then matches the user against a creator library and explains every recommendation feature by feature. Photos never leave the device; the server only serves creator feature vectors.

- **Frontend**: uni-app (Vue3) — WeChat / Douyin mini-programs + H5 from one codebase; the analysis page is maintained once (`face/`) and embedded via `web-view` / iframe
- **Backend**: FastAdmin (ThinkPHP5) — creator library, onboarding review, public API
- **Matching core**: framework-free vanilla JS in `xunzhuang-uniapp/face/js/` (`faceFeatures.js`, `matching.js`, `quality.js`)

Quick start, architecture and domain configuration: see the Chinese sections above and [`docs/`](./docs/). Licensed under Apache-2.0.