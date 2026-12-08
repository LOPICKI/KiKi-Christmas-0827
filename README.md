# 🌌 Aurora Christmas

基于 React 19、Three.js r181 与 Vite 6 的电影感交互圣诞场景。

## 本地运行

```bash
npm install
npm run dev
```

## 构建与部署

```bash
npm run build
```

`dist/` 即可直接部署到 Netlify；将目录内容上传后无需额外路由配置。

使用低配模式：`?lite`

相册照片保存在浏览器 IndexedDB 中，刷新页面不会丢失。

摄像头功能要求 localhost 或 HTTPS。外部资源（媒体模型、音乐和字体）需要网络；无外部资源时场景仍可运行。

## 离线交付说明

双击部署产物中的静态文件会受到浏览器模块与摄像头安全策略限制。请优先通过本地静态服务器或 HTTPS 使用完整功能；仓库保留普通静态构建入口。

MIT License
