## 1. 架构设计

```mermaid
flowchart LR
    subgraph 前端层
        UI["React UI 组件\n(资源条/预测面板/结算浮层)"]
        PIXI["PixiJS 8 舞台\n(3x3 棋盘渲染/粒子动画)"]
        STORE["Zustand 状态管理\n(游戏全局状态/回合快照)"]
    end
    subgraph 核心逻辑层
        ENGINE["游戏引擎\n(回合推进/结算判定)"]
        SEED["种子算法\n(mulberry32 + 确定性需求曲线)"]
        SCORING["得分公式\n(满意度/报废/缺货加权)"]
        EVENTS["事件系统\n(暴雨事件/运力衰减)"]
        AI["AI 幽灵\n(贪心策略回放)"]
    end
    subgraph 部署层
        DOCKER["docker-compose\n(nginx 静态托管)"]
    end
    UI --> STORE
    PIXI --> STORE
    STORE --> ENGINE
    ENGINE --> SCORING
    ENGINE --> EVENTS
    ENGINE --> SEED
    ENGINE --> AI
    UI --> DOCKER
```

## 2. 技术说明

- **前端框架**：React 18 + TypeScript 5 + Vite 6
- **图形渲染**：PixiJS 8.x（@pixi/react 适配层）
- **状态管理**：Zustand 4.x（含 immer 中间件）
- **样式方案**：Tailwind CSS 3.x
- **路由**：React Router DOM 6（单页，仅 `/` 主路由）
- **图标库**：Lucide React
- **动画**：CSS Transition + GSAP（PixiJS tween）
- **无后端、无数据库**：纯前端游戏，所有状态本地内存维护
- **部署**：docker-compose + nginx:alpine 静态文件服务

## 3. 目录结构

```
tl-0053-1/
├── src/
│   ├── components/
│   │   ├── Board/            # PixiJS 棋盘舞台组件
│   │   │   ├── BoardStage.tsx
│   │   │   ├── SlotCell.tsx
│   │   │   └── particles.ts
│   │   ├── ResourceBar.tsx   # 顶部资源控制条
│   │   ├── PredictionPanel/  # 右侧预测面板
│   │   │   ├── DemandChart.tsx
│   │   │   └── SpoilageCurve.tsx
│   │   ├── SettlementModal.tsx  # 回合结算浮层
│   │   ├── EndGameModal.tsx     # 终局/破产浮层
│   │   ├── SettingsBar.tsx      # 种子/难度/重开
│   │   └── EventBanner.tsx      # 暴雨事件横幅
│   ├── game/                    # 核心游戏逻辑 (纯函数)
│   │   ├── seed.ts              # 种子算法 mulberry32
│   │   ├── demand.ts            # 需求曲线生成
│   │   ├── scoring.ts           # 得分公式
│   │   ├── events.ts            # 事件表
│   │   ├── engine.ts            # 回合推进引擎
│   │   ├── ai.ts                # AI 幽灵策略
│   │   └── types.ts             # 游戏类型定义
│   ├── store/
│   │   └── useGameStore.ts      # Zustand 状态
│   ├── pages/
│   │   └── GamePage.tsx         # 主页面组合
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── nginx.conf
├── Dockerfile
├── docker-compose.yml
├── package.json
├── vite.config.ts
├── tailwind.config.js
└── tsconfig.json
```

## 4. 核心类型定义

```typescript
// 品牌枚举
type Brand = 'KFC' | 'McDonald' | 'Wallace';
// 时段枚举
type Shift = 'Breakfast' | 'Lunch' | 'Dinner';
// 槽位坐标
interface SlotKey { brand: Brand; shift: Shift; }
// 槽位状态
interface SlotState {
  demand: number;          // 当前回合需求（箱）
  allocatedBoxes: number;  // 已分配冷链箱
  allocatedWorkers: number;// 已投入人力次数（≤2）
  spoiled: number;         // 预计腐败量
  status: 'normal' | 'warn' | 'short' | 'spoiled';
}
// 游戏状态
interface GameState {
  seed: number;
  difficulty: 'easy' | 'normal' | 'hard';
  round: number;           // 当前回合 1-based
  maxRounds: number;       // 总回合数（如 10）
  cash: number;            // 现金
  boxesRemaining: number;  // 本回合剩余冷链箱
  workersRemaining: number;// 本回合剩余人力
  slots: Record<string, SlotState>;
  selectedSlot: SlotKey | null;
  totalScore: number;
  lastSettlement: Settlement | null;
  currentEvent: GameEvent | null;
  phase: 'playing' | 'settling' | 'gameover' | 'bankrupt';
  ghostReplay: GhostData | null;
  history: RoundSnapshot[]; // 用于撤销
}
// 结算明细
interface Settlement {
  satisfaction: number;    // 满意度分
  spoilageCost: number;    // 报废金额（负）
  shortagePenalty: number; // 缺货罚款（负）
  weightedTotal: number;   // 加权总分
}
```

## 5. 关键算法说明

### 5.1 种子算法（mulberry32）
```
function mulberry32(seed: number) {
  let t = seed >>> 0;
  return function() {
    t = (t + 0x6D2B79F5) >>> 0;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
```
- 100 种随机种子生成时间 < 80ms（预生成 + 缓存）
- 固定 seed → 固定需求曲线 → 可复现对局

### 5.2 得分公式（加权）
```
满意度分   = Σ(每个槽位 min(分配, 需求) / 需求) × 满意度权重(40) × 100
报废金额   = - Σ(max(分配 - 需求, 0) × 单箱成本(50) × 腐败系数)
缺货罚款   = - Σ(max(需求 - 分配, 0) × 单箱缺货罚款(80))
加权总分   = 满意度分 + 报废金额 + 缺货罚款
现金更新   = 现金 + 加权总分（正向奖励/负向扣除）
```
- 权重常量在 `game/constants.ts` 集中维护

### 5.3 事件表
| 事件ID | 名称 | 触发条件 | 效果 |
|--------|------|----------|------|
| RAIN_LIGHT | 小雨 | 困难模式，回合 3+，20% 概率 | 运力 -15%，需求 ×1.1 |
| RAIN_HEAVY | 暴雨 | 困难模式，回合 5+，10% 概率 | 运力 -30%，需求 ×1.25 |
| HEAT_WAVE | 高温 | 任意模式夏季种子，8% 概率 | 腐败系数 +0.3 |

### 5.4 AI 幽灵策略
- 贪心 + 前瞻 1 步：对每个槽位估算「边际得分增量」
- 优先级：缺货风险高（>1.5×平均需求）> 未饱和需求槽 > 均衡分配
- 同种子下 AI 决策完全确定性，玩家可对比得分差值

## 6. 部署配置

### Dockerfile（多阶段构建）
```
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### docker-compose.yml
```yaml
services:
  lettuce-chess:
    build: .
    ports:
      - "8080:80"
    restart: unless-stopped
```

## 7. 性能指标

| 指标 | 目标值 | 验证方式 |
|------|--------|----------|
| 100 种子生成耗时 | < 80ms | `performance.now()` 包裹种子循环 |
| 棋盘渲染帧率 | ≥ 60 FPS | Chrome DevTools Performance |
| 回合结算耗时 | < 16ms | Profiler 标记 measure |
| 首屏加载 | < 2s (3G) | Lighthouse |
| PixiJS 舞台 Draw Call | ≤ 20 | PixiJS DevTools |
