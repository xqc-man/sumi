# Sumi · 墨

面向个人高频记录的极简计划清单与灵感速记 Web App（离线优先 PWA）。如素纸落墨，先接住想法，事后再从容细化。

## 核心设计

- **先接住，后细化**：新建事项或灵感时只输一句话回车即存，不弹阻断式表单；分类、备注、日期与时间均留到事后按需补充。
- **打开直见内容**：首页采用单页可折叠分组流直接展示各分类下的具体事项，严格锁定「分类 → 条目」两层结构。
- **灵感与计划互通**：底部常驻「灵感」速记模块，支持一键将灵感转入已有计划分类，或直接存为新计划分类。
- **防误触与 30 天回收站**：全场景删除均带原位二次确认，已删除的分类、计划事项与灵感自动在本地回收站保留 30 天，支持随时恢复。
- **纯本地离线优先**：基于浏览器 `IndexedDB`（`Dexie.js`）本地持久化，无账号登录门槛、断网秒开，支持 JSON 备份导出与恢复；添加到 iPhone Safari 主屏幕后可全屏独立运行。

## 技术栈

- React 19 + TypeScript + Vite
- Tailwind CSS v4 + Lucide Icons + Vaul + Sonner
- Dexie.js (`IndexedDB`) + `vite-plugin-pwa`
- Vitest + `fake-indexeddb`

## 本地开发与构建

```bash
npm install
npm run dev      # 启动本地开发预览
npm test         # 运行真实 IndexedDB 持久化测试
npm run build    # 类型检查并构建生产离线包 (dist/)
```

## 文档

- 视觉与交互规范：[`DESIGN.md`](./DESIGN.md)
- 工程约束与阶段清单：[`AGENTS.md`](./AGENTS.md)
- 需求与选型决策记录：[`docs/decisions-plan-app.md`](./docs/decisions-plan-app.md)
