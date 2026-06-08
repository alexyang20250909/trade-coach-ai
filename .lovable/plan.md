# 留存功能实现计划

围绕用户每日回访，实现三个互相联动的功能模块。

## 18. 每日交易状态打卡

**数据库**：新增表 `daily_checkins`
- `checkin_date`（每日唯一，配合 user_id）
- `has_plan`（boolean：是否有交易计划）
- `mood`（enum：calm / focused / excited / anxious / fomo / tired）
- `suitable_to_trade`（boolean）
- `traded_today`（boolean）
- `notes`（可选短文本）

**前端**：
- 新增组件 `DailyCheckinCard`，在 Dashboard 顶部展示
- 当天未打卡 → 显示 3 个轻量问题（按钮选项，30秒完成）
- 已打卡 → 显示今日状态摘要（如："情绪偏亢奋，建议降低仓位"）
- 根据 mood 自动生成建议（亢奋→降仓、焦虑→暂停、平静→正常）
- 若 `traded_today=false` 且 `has_plan=true` → 自动 +2 纪律分（写入 discipline_logs，反向记录）

**Hook**：`use-daily-checkin.ts` 含 `useTodayCheckin`、`useUpsertCheckin`

## 19. 连续纪律天数（Streaks）

**计算逻辑**（前端聚合，无需新表）：
- 连续无冲动交易天数：扫描 `discipline_logs` 中 `violation_type='impulsive'` 的最近日期
- 连续按计划执行交易笔数：扫描 `trades` 倒序，统计 `plan_id != null` 连续数
- 本周未扩大止损：检查最近 7 天 `discipline_logs` 是否含 `violation_type='stop_loss_widened'`
- 本月复盘完成率：已完成复盘笔数 / 本月平仓笔数

**前端**：新增组件 `StreaksCard`，在 Dashboard 显示 4 个成就徽章卡片
- Hook：`use-streaks.ts`

## 20. 交易后复盘提醒

**字段扩展**：`trades` 表新增 `reviewed_at` (timestamptz, nullable)

**触发**：
- 在 `TradeFormDialog` 中，当用户将状态从 open → closed 时，关闭后弹出 toast："这笔交易已结束，是否花 2 分钟完成复盘？" 含跳转按钮
- 跳转至 Review 页面，预填该 trade_id

**Dashboard 待办**：新增 `PendingTasksCard` 组件
- 待复盘交易笔数（closed 且 reviewed_at IS NULL）
- 高 FOMO 交易（fomo_score >= 7 且未复盘）
- 本周报告未生成（检查 review_data）
- 点击直达对应页面

**Review 页面**：标记复盘完成时写入 `reviewed_at`

## 技术细节

- 全部新表遵循 RLS + GRANT 规范（authenticated + service_role）
- Dashboard 布局调整：顶部 `DailyCheckinCard`（满宽）→ `StreaksCard` + `PendingTasksCard` 两列 → 原有指标卡
- mood 建议映射写在 `src/lib/mood-suggestions.ts`
- 使用 sonner toast，符合现有风格
- 所有新组件使用现有 design tokens，保持 glassmorphism + 暗色主题

## 文件改动

新建：
- `supabase/migrations/...` (daily_checkins 表 + trades.reviewed_at)
- `src/hooks/use-daily-checkin.ts`
- `src/hooks/use-streaks.ts`
- `src/hooks/use-pending-tasks.ts`
- `src/components/dashboard/DailyCheckinCard.tsx`
- `src/components/dashboard/StreaksCard.tsx`
- `src/components/dashboard/PendingTasksCard.tsx`
- `src/lib/mood-suggestions.ts`

编辑：
- `src/pages/Dashboard.tsx`（插入新卡片）
- `src/components/trades/TradeFormDialog.tsx`（平仓提醒）
- `src/pages/Review.tsx`（标记 reviewed_at）
