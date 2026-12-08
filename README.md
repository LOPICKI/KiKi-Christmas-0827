# 🌌 Aurora Christmas

电影感交互式极光圣诞树，基于 React 19、Three.js r181、React Three Fiber 9 与 Vite 6。

## 开发

```bash
npm install
npm run dev
```

## 构建和部署

```bash
npm run build
npm run build:netlify
```

`npm run build:netlify` 生成 `netlify-package/`；其根目录包含 `index.html` 与构建所需静态资源，可直接拖入 Netlify 部署。仓库根目录的 `netlify.toml` 则使用 `npm run build` 和 `dist/` 发布。

低配模式：在地址后添加 `?lite`。页面在窄屏设备也会自动启用低配渲染。

## 离线单文件

```bash
npm run build:offline
```

输出 `dist/index.html` 单文件，依赖的 JavaScript 与 CSS 内嵌其中，可在现代浏览器中直接打开。相册、3D 场景及本地音频（如存在 `src/assets/winter.mp3`）不依赖服务端；浏览器摄像头权限要求安全上下文（HTTPS 或 localhost），MediaPipe 模型与 WASM 首次使用仍从官方 CDN 获取，因此“断网且双击打开时摄像头手势可用”无法由纯静态单文件保证。手势视频帧只在本机浏览器���理，不上传视频。

## 功能与交付检查

- 6,000 个锥体粒子（可调 1,000–10,000），暖金/红/米白/冰蓝配色，独立闪烁。
- 旋转金色树顶星、频谱驱动、可调礼盒和彩球；拖拽旋转、滚轮缩放、按住“绽放”。
- 程序化极光、4,000 星点、1,400 雪粒、雪地、环形光效、Bloom 与暗角。
- IndexedDB 相册，JPG/PNG/WEBP；照片无玻璃覆盖，使用 sRGB 纹理。
- MediaPipe Hands 摄像头手势，阈值及防抖处理；需 HTTPS 或 localhost。
- `?lite` 性能模式；Netlify 包根目录含入口 HTML。

## 尚需在运行环境验证

本提交在代码层修复了星形几何、MediaPipe Fileset 初始化、相册对象 URL 清理及交互状态问题。当前工具环境没有 Node/npm 构建执行器，因此无法声称已实际运行 `npm install` / `npm run build`；部署前应在 Node 20+ 环境执行上述构建命令，并在桌面、移动设备及 HTTPS 环境检查摄像头权限、GPU/WebGL 和音频 CDN 回退。

## 许可

MIT。Three.js、React、MediaPipe 依赖遵循各自上游许可；音乐素材与在线模型/运行时的来源及使用条件应按其发布方许可核验。
