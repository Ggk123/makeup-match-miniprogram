# 寻妆 · 架构说明

> 更新时间：2026-07-23  
> 品牌：寻妆 · Slogan：不评价颜值，只推荐适合。

## 1. 产品形态（多端同一套）

| 端 | 入口 | 分析怎么打开 |
|----|------|----------------|
| 浏览器 H5 | `http://apilook.com/app/` | 分析 Tab **内嵌** `/app/face/`（iframe） |
| 微信 / 抖音小程序 | uni-app 壳 | 分析 Tab **`web-view`** → `/app/face/` |
| 以后单独上线 H5 | 部署整包 `public/app/` | 同上，只换域名 |

原则：**H5 是完整程序**；小程序复用 H5 里的分析页，不另维护一套分析逻辑。

## 2. 系统组成

| 部分 | 位置 | 职责 |
|------|------|------|
| uni-app 前端 | `xunzhuang-uniapp/src/` | 首页、我的、分析/入驻容器、tabBar |
| 分析 / 入驻页 | `xunzhuang-uniapp/face/` | MediaPipe 本机分析、博主入驻表单 |
| H5 部署目录 | `api/public/app/` | `build:h5` + `deploy:h5` 产物（含 `app/face/`） |
| FastAdmin | `api/` | 博主库、入驻审核、公开 API |
| 本地域名 | `http://apilook.com/` | Web 根目录 → `api/public` |

## 3. 数据流

```
┌─ 浏览器：/app/ ──分析 Tab──► iframe ──┐
│                                       ▼
│                              /app/face/（MediaPipe）
│                                       │
└─ 小程序：分析 Tab ──web-view──────────┘
                                        │
                         本机提取 9 项特征
                                        │
                         GET /api/creator/index
                                        │
                         本机匹配 Top3 → 页内展示

入驻：/app/face/creator-apply.html → POST /api/creator/submit → 后台审核
```

## 4. 仓库目录

```
makeup-match-miniprogram/
  xunzhuang-uniapp/
    src/                 # uni-app（Vue3）
      pages/             # index / analyze / mine / creator-apply / webview
      utils/config.js    # ★ 换域名只改这里（主配置）
    face/                # ★ 分析 / 入驻源码（唯一）
      index.html
      creator-apply.html
      js/  css/  mediapipe/
    scripts/deploy-h5.js # 拷贝 dist + face → api/public/app/
  api/
    public/
      app/               # 完整 H5 部署（含 app/face/）
      mz.php             # 后台入口
    application/         # FastAdmin PHP
  docs/
```

**不要再使用** `api/public/face/`（已删除）。

## 5. 模块说明

### `xunzhuang-uniapp/src/`

- `pages/analyze`：H5 用 iframe；小程序用 `web-view`；URL 均来自 `FACE_H5_URL`
- `pages/creator-apply`：同上，打开 `creator-apply.html`
- `utils/config.js`：

```js
APP_H5_URL:  "https://lumii.dhfg.uno/app/",
FACE_H5_URL: "https://lumii.dhfg.uno/app/face/",
API_BASE:    "https://lumii.dhfg.uno/",
```

线上：`https://lumii.dhfg.uno/`；本机调试可临时改回 `http://apilook.com/`。

### `xunzhuang-uniapp/face/`

- 改分析 / 入驻 UI 或 MediaPipe 逻辑：**只改这里**
- 随 `npm run deploy:h5` 复制到 `api/public/app/face/`
- 无 `?api=` 时，`js/app.js` / `js/creatorApply.js` 内有默认 `API_BASE`（换域名时建议一并改）

### `api/`（FastAdmin）

- `GET /api/creator/index`：公开博主库  
- `POST /api/creator/submit`：入驻申请  
- 后台：`look/creator`、`look/creator_apply`

## 6. 发布与开发

| 动作 | 命令 / 操作 |
|------|-------------|
| 发完整 H5 | `cd xunzhuang-uniapp && npm run build:h5 && npm run deploy:h5` |
| 跑微信小程序 | HBuilderX → 运行到微信开发者工具（勾选不校验合法域名） |
| 只改分析页 | 改 `face/` 后仍需跑一遍 `deploy:h5`（或至少把 `face/` 拷到 `api/public/app/face/`） |

## 7. 换域名

1. 改 `xunzhuang-uniapp/src/utils/config.js` 三处 URL  
2. 建议同步改 `face/js/app.js`、`face/js/creatorApply.js` 默认 `API_BASE`  
3. 小程序重新编译；H5 重新 `build:h5 && deploy:h5`  
4. 微信 / 抖音后台配置 request、web-view 业务域名为新域名（需 HTTPS）

详见 [FASTADMIN_LOCAL.md](./FASTADMIN_LOCAL.md)。

## 8. 平台限制

个人主体（微信 / 抖音）真机通常不支持 `web-view`。  
开发者工具可勾选「不校验合法域名」做本地调试；正式真机需企业 / 个体户主体，或用户直接使用浏览器 H5。
