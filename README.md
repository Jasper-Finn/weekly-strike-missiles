# 🚀 周记导弹

一款简洁易用的个人记账应用，帮你轻松记录日常花销，掌握消费习惯。

## ✨ 功能

- **记一笔** — 快速录入花销，支持金额、分类、日期、备注
- **明细列表** — 按日期查看所有花销，支持筛选和删除
- **消费统计** — 饼图、柱状图、每日趋势，直观展示消费分布
- **分类管理** — 11 个内置大类 + 55 个小类，支持自定义增删改
- **数据导出** — 一键导出为 CSV 文件，可用 Excel 打开

## 🛠 技术栈

| 技术 | 说明 |
|------|------|
| React 18 | 前端界面框架 |
| TypeScript | 类型安全的开发语言 |
| Vite | 快速构建工具 |
| Tailwind CSS | 界面样式 |
| Dexie (IndexedDB) | 浏览器本地数据库 |
| Recharts | 图表库 |

## 🚀 本地运行

```bash
# 1. 安装依赖
npm install

# 2. 启动开发服务器
npm run dev

# 3. 浏览器打开 http://localhost:5173
```

## 📦 构建部署

```bash
# 构建生产版本
npm run build

# 预览构建结果
npm run preview
```

## 📁 项目结构

```
周记导弹/
├── src/
│   ├── main.tsx              # 入口文件
│   ├── App.tsx               # 主界面框架
│   ├── components/           # 界面组件
│   │   ├── Layout.tsx        #   页面布局（侧边导航）
│   │   ├── AddExpense.tsx    #   记一笔
│   │   ├── ExpenseList.tsx   #   花销明细
│   │   ├── ExpenseChart.tsx  #   消费统计
│   │   └── CategoryManager.tsx # 分类管理
│   ├── data/
│   │   ├── db.ts             #   数据库定义
│   │   └── categories.ts     #   默认分类 & 工具函数
│   └── types/
│       └── index.ts          #   类型定义 & API
├── src-tauri/                # Tauri 桌面壳（待编译）
├── index.html                # 网页入口
├── package.json              # 项目配置
└── CLAUDE.md                 # 开发文档
```

## 🌐 在线访问

[https://zhouji-daodan.vercel.app](https://zhouji-daodan.vercel.app)

（国内访问需使用 VPN）

## 📝 许可

MIT License
