# 拙纸日历 · Clumsy Paper Calendar

一张安静留白、笨拙手写与稚拙小画的每日手撕台历。内置 **400 幅全年不重样** 喜茶风细线淡彩透明插画（160 张发呆小人微叙事 + 240 张烟火静物/花草/小动物/节令），纯本地离线运行，无需服务器。

## 一键下载使用（v1.0.0）

| 平台 | 直接下载链接 | 使用方式 |
| :--- | :--- | :--- |
| **安卓手机（Android）** | [下载 ClumsyCalendar-android.apk（87.7 MB）](https://github.com/jinferth/clumsy-calendar/releases/download/v1.0.0/ClumsyCalendar-android.apk) | 下载后直接安装即可离线使用 |
| **Windows 电脑** | [下载 ClumsyCalendar-win.zip（236.9 MB）](https://github.com/jinferth/clumsy-calendar/releases/download/v1.0.0/ClumsyCalendar-win.zip) | 解压后双击 `ClumsyCalendar.exe` 即开即用（支持无边框透明「桌面贴片模式」） |

> 完整发布说明与全部版本：https://github.com/jinferth/clumsy-calendar/releases/tag/v1.0.0

## 功能一览

- **今日白纸**：公历为主 + 角落农历与二十四节气（节气当天自动切换专属拙画与短句）。
- **手写即改**：点击纸面上的主标题或短句直接改写；点击小插画切换内置拙画。
- **淡色情绪戳 & 拙笔涂鸦**：在纸面留下最多 2 种低饱和浅色情绪点，或用压力轻重不均的拙笔随手画一笔。
- **撕页仪式 & 纸堆归档**：拖拽纸面即可撕下今天进入下一天，撕下来的纸收在底部「纸堆」里随时可翻回。
- **无网格手写月历**：点底部月历图标弹出无边框散落数字月历，有记录的日子带淡淡红点。
- **混合 AI 模式**：一键复制完整的 `clumsy-handwriting` 官方母版 Prompt + 当日 `USER_BRIEF`；生成好海报后直接贴回那一天。
- **三端高清海报导出**：支持 **3:4 社交海报**、**9:16 手机锁屏**、**16:9 Windows/平板横屏壁纸** 一键导出 PNG。
- **本地优先 + 备份迁移**：所有内容存在本地 IndexedDB，支持一键导出/导入 JSON 备份。

---

## 三种运行与分发方式

### 1. Windows 电脑 `.exe` 客户端（已打包）
- 直接运行：`release/ClumsyCalendar-win/ClumsyCalendar.exe`
- 发给别人：直接把 `release/ClumsyCalendar-win.zip` 发给朋友，解压后双击 `ClumsyCalendar.exe` 即可使用。
- 后续修改代码后重新构建：
  ```bash
  npm run build
  ```
  然后把新的 `dist/` 覆盖到 `release/ClumsyCalendar-win/resources/app/dist/`（或网络畅通时运行 `npm run pack:win`）。

### 2. 手机端 APP（Android Capacitor 工程 + PWA）
- **方式 A（最快，iOS / Android 通用）**：将 `dist/` 免费部署到 **Vercel / Cloudflare Pages / GitHub Pages**，手机浏览器打开链接 → 选择「添加到主屏幕 / 安装应用」，即可获得独立图标与离线全屏体验。
- **方式 B（打包成 `.apk` 安装包）**：本项目已初始化 `android/` 原生工程（Capacitor），支持原生震动与系统相册分享。
  1. 修改前端代码后同步到安卓工程：`npm run cap:android`
  2. 用 **Android Studio** 打开 `android/` 目录，点击 `Build → Build Bundle(s) / APK(s) → Build APK(s)` 即可生成可分发的 `.apk` 文件。

### 3. 本地开发预览
```bash
npm install
npm run dev
```
