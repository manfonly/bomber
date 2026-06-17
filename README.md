# 💣 炸弹人 (Bomberman)

基于 Canvas 的经典炸弹人游戏，纯前端实现，无需任何依赖。

## 快速开始

直接打开 `index.html` 即可游玩：

```powershell
cd c:\Users\320304509\workspace\bomber
start index.html
```

或使用本地服务器（推荐）：

```powershell
cd c:\Users\320304509\workspace\bomber; python -m http.server 8000
```

然后访问 `http://localhost:8000`

## 操作方式

| 操作 | 键盘 | 移动端 |
|------|------|--------|
| 移动 | 方向键 / WASD | 屏幕方向按钮（↑ ↓ ← →） |
| 放置炸弹 | 空格键 | 💣 按钮 |

## 游戏规则

- 炸毁所有木箱和敌人获取分数
- 每关敌人数量递增
- 被爆炸波及或碰到敌人则游戏结束
- 按 **R** 键重新开始

## 项目结构

```
├── index.html    # 入口页面
├── game.js       # 游戏核心逻辑（地图、玩家、敌人、爆炸）
├── sprites.js    # 程序化精灵绘制（无需外部图片）
└── styles.css    # 样式与响应式布局
```
