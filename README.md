# 寻妆

不评价颜值，只推荐适合。

> 详细文档见 [`docs/`](./docs/)（架构、联调、换域名）。

## 目录

| 路径 | 说明 |
|------|------|
| `xunzhuang-uniapp/` | 完整前端 uni-app（微信 / 抖音 / H5） |
| `xunzhuang-uniapp/src/` | 页面与配置 |
| `xunzhuang-uniapp/face/` | 分析 / 入驻 MediaPipe **源码** |
| `api/` | FastAdmin 后台 + API |
| `api/public/app/` | 完整 H5 **部署产物**（含 `/app/face/`） |
| `docs/` | 架构与联调说明 |

## 本地域名

`http://apilook.com/` → `api/public`

| 用途 | 地址 |
|------|------|
| API / 后台 | `http://apilook.com/` |
| 完整 H5 | `http://apilook.com/app/` |
| 分析页 | `http://apilook.com/app/face/` |
| 后台入口 | `http://apilook.com/mz.php` |

换域名主文件：`xunzhuang-uniapp/src/utils/config.js`

## 本地开发

1. 确认 `apilook.com` 指向本机 `api/public`
2. **H5**：浏览器打开 `http://apilook.com/app/`
3. **小程序**：HBuilderX 打开 `xunzhuang-uniapp/`，运行到微信开发者工具（勾选不校验合法域名）  
   分析 Tab：`web-view` → `http://apilook.com/app/face/`
4. 重新发 H5：`cd xunzhuang-uniapp && npm run build:h5 && npm run deploy:h5`

## 注意

个人主体小程序真机通常不支持 `web-view`；完整分析可用浏览器 H5，或升级主体后再嵌同一套 `/app/face/`。
