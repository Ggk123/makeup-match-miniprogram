# FastAdmin / apilook.com 联调说明

> 更新时间：2026-07-23

## 1. 环境

| 项 | 值 |
|----|----|
| 本机站点目录 | `F:\look\makeup-match-miniprogram\api` |
| Web 根目录 | `api/public` |
| 本地域名 | `http://apilook.com/` → `api/public` |
| 后台入口 | `http://apilook.com/mz.php` |
| 完整 H5 | `http://apilook.com/app/` ← 部署目录 `api/public/app/` |
| 分析页 | `http://apilook.com/app/face/` ← 源码 `xunzhuang-uniapp/face/` |
| 入驻页 | `http://apilook.com/app/face/creator-apply.html` |

已废弃：`api/public/face/`（勿再部署分析页到该路径）。

## 2. 接口

| 接口 | 说明 |
|------|------|
| `GET /api/creator/index` | 公开博主库 |
| `POST /api/creator/submit` | 入驻申请 |

后台菜单：博主库 `look/creator`；入驻审核 `look/creator_apply`。

## 3. 前端配置（换域名看这里）

主配置文件：

`xunzhuang-uniapp/src/utils/config.js`

**当前线上：**

```js
APP_H5_URL:  "https://lumii.dhfg.uno/app/",
FACE_H5_URL: "https://lumii.dhfg.uno/app/face/",
API_BASE:    "https://lumii.dhfg.uno/",
```

本机调试可临时改回 `http://apilook.com/`。

| 字段 | 用途 |
|------|------|
| `APP_H5_URL` | 完整 H5 站点根 |
| `FACE_H5_URL` | 小程序 `web-view` / H5 iframe 打开的分析目录 |
| `API_BASE` | 传给分析页的 `?api=`，以及业务请求根 |

微信 AppID：`wxa91b059315470fdc`（个人主体，见 `manifest.json`）。

### 换域名时还要改

1. `xunzhuang-uniapp/face/js/app.js`、`creatorApply.js` 默认 `API_BASE`
2. `npm run build:h5 && npm run deploy:h5`
3. HBuilderX 重新编译小程序
4. 小程序后台配置 **request 合法域名**、**业务域名（web-view）** 为新域名（需 HTTPS）

## 4. H5 怎么更新

```bash
cd xunzhuang-uniapp
npm run build:h5
npm run deploy:h5
```

| 改什么 | 改哪里 |
|--------|--------|
| 首页 / 我的 / tab 等壳 | `xunzhuang-uniapp/src/` |
| 分析 / 入驻 / MediaPipe | `xunzhuang-uniapp/face/` |

`deploy:h5` 会把 uni-app 产物和 `face/` 一并写到 `api/public/app/`（含 `app/face/`）。

## 5. 小程序怎么调试

1. 确认 `apilook.com` 已指向本机 `api/public`  
2. HBuilderX 打开 `xunzhuang-uniapp/`，运行到微信开发者工具  
3. 勾选「不校验合法域名」  
4. 分析 Tab 应加载：`http://apilook.com/app/face/`  

浏览器可直接打开：`http://apilook.com/app/`。

## 6. 和旧结构的对应

| 旧 | 现 |
|----|----|
| `api/public/face/` 独立分析站 | **删除**；能力在 `api/public/app/face/` |
| H5 壳跳转到顶层 `/face/` | H5 内嵌 `/app/face/` |
| 小程序 web-view → `/face/` | 小程序 web-view → `/app/face/` |
