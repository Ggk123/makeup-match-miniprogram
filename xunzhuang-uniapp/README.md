# 寻妆 · uni-app 工程

多端主工程：**微信小程序 / 抖音小程序 / 浏览器 H5** 共用一套代码。

## 能力

| 页面 | 说明 |
|------|------|
| `pages/index` | 首页 |
| `pages/analyze` | 分析容器：H5 内嵌 iframe；小程序 `web-view` → `/app/face/` |
| `pages/mine` | 我的 |
| `pages/creator-apply` | 入驻容器 → `/app/face/creator-apply.html` |
| `pages/webview` | 通用外链 |
| `face/` | MediaPipe 分析 / 入驻 **源码**（部署到 `api/public/app/face/`） |

## 配置

主文件：`src/utils/config.js`

```js
APP_H5_URL:  "http://apilook.com/app/",
FACE_H5_URL: "http://apilook.com/app/face/",
API_BASE:    "http://apilook.com/",
```

- 微信 AppID：`wxa91b059315470fdc`（`manifest.json`）
- 抖音 AppID：有号后填 `mp-toutiao.appid`

分析引擎是 H5（MediaPipe），不是原生重写。个人主体的 `web-view` 限制在微信 / 抖音同样存在。

## 开发

### HBuilderX

1. 导入本目录 `xunzhuang-uniapp`
2. 运行 → 微信开发者工具（勾选不校验合法域名）
3. 分析页应打开：`http://apilook.com/app/face/`

### CLI

```bash
cd xunzhuang-uniapp
npm install
npm run dev:mp-weixin    # 微信
npm run build:h5         # 浏览器 H5
npm run deploy:h5        # 部署到 ../api/public/app/（含 face/）
```

浏览器访问：`http://apilook.com/app/`

## 目录关系

| 路径 | 说明 |
|------|------|
| `src/` | uni-app 页面 |
| `face/` | 分析 / 入驻源码（唯一） |
| `../api/public/app/` | H5 部署目录 |

文档总览：仓库根目录 [`docs/`](../docs/)。

## 抖音

1. 开放平台创建小程序，拿到 appid  
2. 填入 `manifest.json` → `mp-toutiao.appid`  
3. 配置 request / web-view 业务域名为正式 HTTPS 域名  
4. `npm run build:mp-toutiao` 或 HBuilderX 发行
