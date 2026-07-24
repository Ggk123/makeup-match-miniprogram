# 寻妆 · 文档

> 更新时间：2026-07-23

| 文档 | 说明 |
|------|------|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | 多端架构、目录、数据流、换域名 |
| [FASTADMIN_LOCAL.md](./FASTADMIN_LOCAL.md) | FastAdmin / apilook.com 本地联调 |

## 当前主工程

| 路径 | 说明 |
|------|------|
| `../xunzhuang-uniapp/` | 完整前端（微信 / 抖音小程序 + 浏览器 H5） |
| `../xunzhuang-uniapp/src/` | uni-app 页面（首页、分析壳、我的、入驻壳） |
| `../xunzhuang-uniapp/face/` | 分析 / 入驻 MediaPipe **源码（唯一）** |
| `../api/` | FastAdmin（PHP API + 后台） |
| `../api/public/app/` | 完整 H5 **部署产物**（含 `app/face/`） |

## 访问地址（本机）

| 用途 | URL |
|------|-----|
| API / 后台 | `http://apilook.com/` |
| 完整 H5 | `http://apilook.com/app/` |
| 分析页 | `http://apilook.com/app/face/` |
| 入驻页 | `http://apilook.com/app/face/creator-apply.html` |
| 后台入口 | `http://apilook.com/mz.php` |

> 已废弃：顶层 `api/public/face/`（不再使用）。

## 品牌

- 名称：寻妆  
- Slogan：不评价颜值，只推荐适合。
