# React 前端应用

这是 Electron React 桌面应用框架的前端部分。

## 技术栈

- React 19
- Vite 6.3
- Tailwind CSS 4.1

## 开发命令

```bash
# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 代码检查
npm run lint

# 预览构建结果
npm run preview
```

## 项目结构

```
src/
├── components/     # 可复用组件
├── pages/         # 页面组件
├── context/       # React Context
├── App.jsx        # 根组件
├── main.jsx       # 入口文件
└── index.css      # 全局样式
```

## 开发说明

- 使用 Vite 进行快速开发和构建
- 通过 `window.electronAPI` 与 Electron 主进程通信
- 使用 Tailwind CSS 进行样式开发
- 基于 React Context 进行状态管理