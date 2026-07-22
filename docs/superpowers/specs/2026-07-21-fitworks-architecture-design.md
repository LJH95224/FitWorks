# FitWorks 整体技术架构设计

| 项目 | 内容 |
| --- | --- |
| 文档版本 | v1.0 |
| 更新日期 | 2026-07-21 |
| 适用范围 | FitWorks 单场馆私教课程管理系统 |
| 文档类型 | 技术架构设计文档（Spec） |
| 关联文档 | [docs/PRD.md](../../PRD.md) |

---

## 0. 概述

### 0.1 定位

FitWorks 是一套**单场馆私教课程管理系统**，聚焦私教课程的排课、上课确认核销、结构化训练日志与会员评分反馈闭环，配套会员档案与体测影像追踪，并提供课时与课程统计。

本系统**不是**完整健身房系统：砍掉了原 PRD 中的「二维码入场签到」（3.2）与「会籍与财务报表」（3.3）模块，仅保留课时与收入统计。引入**卡种管理**（预定义卡种 + 开卡录价），支持健身卡/私教/特色课等多种卡种与赠送，开卡价格用于收入统计。

### 0.2 已确认的关键决策

| 维度 | 决策 |
| --- | --- |
| 业务定位 | 单场馆定制，**不引入多租户**维度 |
| 后端 | Python 3.11 + FastAPI + SQLAlchemy 2.0 + Pydantic v2 + Alembic |
| 数据库 | PostgreSQL 16（**无 Redis**） |
| 缓存/会话 | 不用 Redis；JWT 短期令牌 + refresh token 存 User 表；限流用内存；课时核销用 PG 行锁事务 |
| 影像存储 | **存服务器本地数据盘**（不用 OSS），原图 + Pillow 缩略图，后端 FileResponse 中转 + JWT 鉴权 |
| 端架构 | PC Web 管理端 + **一个多角色微信小程序**（会员/教练身份切换，不支持一人多角色） |
| 管理端 | Vite + React 18 + TypeScript + Ant Design 5 + ECharts |
| 小程序 | 微信原生 |
| 部署 | 一台阿里云轻量应用服务器，Docker Compose（nginx + fastapi + postgres + 影像 volume），定期快照备份 |
| 业务范围 | 私教课程闭环 + 会员档案与体测（含完整影像）+ **卡种管理 + 课时与收入统计**；**砍掉**入场签到、订单/支付流水 |

### 0.3 非目标（YAGNI）

- 不做多场馆 / 多租户
- 不做线上支付、订单流水、退款、支付方式记录（仅开卡录价 + 收入统计）
- 不做入场门禁签到、LBS 防作弊、前台 WebSocket 实时预警
- 不做一人多角色（一个微信号 = 一个角色）
- 训练部位、动作仍为自由文本；卡种由「卡种管理」预定义
- 不引入 Redis、OSS、CDN、K8s

---

## 1. 系统总体架构

### 1.1 端架构与部署拓扑

```
┌──────────────────────┐        ┌──────────────────────────────┐
│   PC Web 管理端       │        │     微信小程序（多角色）        │
│  店长/前台/超管        │        │   会员身份  ⇄  教练身份切换    │
│  Vite+React+AntD     │        │   微信原生                    │
└─────────┬────────────┘        └──────────────┬───────────────┘
          │ HTTPS / JSON                       │ HTTPS / JSON + wx.login
          ▼                                     ▼
┌─────────────────────────────────────────────────────────────┐
│            FastAPI 后端（单体，按职责分层）                     │
│  · JWT 鉴权   · 影像读写+权限校验+缩略图   · 课时核销行锁事务    │
└──────────┬──────────────────────────────────┬────────────────┘
           ▼                                  ▼
┌────────────────────────┐         ┌──────────────────────────┐
│      PostgreSQL 16     │         │   本地数据盘（体测影像）   │
│  业务数据 + refresh令牌 │         │  原图 + 缩略图,JWT 鉴权访问 │
└────────────────────────┘         └──────────────────────────┘
   └──────── 阿里云轻量应用服务器（单机）─────────┘
   Docker Compose: nginx + fastapi + postgres + 影像 volume；定期快照
```

### 1.2 技术栈

| 层 | 选型 |
| --- | --- |
| 管理端 | Vite + React 18 + TypeScript + Ant Design 5 + ECharts |
| 小程序 | 微信原生（多角色：会员/教练身份切换） |
| 后端 | Python 3.11 + FastAPI + SQLAlchemy 2.0 + Pydantic v2 + Alembic（迁移）+ Pillow（缩略图） |
| 数据库 | PostgreSQL 16 |
| 影像存储 | 本地数据盘 + Pillow 缩略图 + 后端 FileResponse 中转 + JWT 鉴权 + 轻量自动快照备份 |
| 部署 | Docker Compose 单机（`nginx` + `fastapi` + `postgres` + 影像 volume） |

### 1.3 后端分层（单体内部，不微服务）

- **Router 层**：路由、参数校验（Pydantic）、JWT 鉴权依赖、角色门禁
- **Service 层**：业务逻辑，课时核销等事务在此编排，数据范围过滤
- **Repository 层**：数据访问，SQLAlchemy 查询封装
- **Model / Schema**：ORM 实体 / Pydantic DTO

### 1.4 影像流程（本地存储，后端中转）

- **上传**：前端 multipart 上传 -> 后端存原图 + Pillow 生成缩略图 -> 元数据入库（`BodyImage`）
- **读取**：前端带 JWT 请求 `GET /body-images/{id}` -> 后端校验权限 -> `FileResponse` 返回缩略图（列表/对比默认）或原图（详情单独请求）
- **带宽优化**：列表与 Before/After 对比默认用缩略图，查看原图单独请求

### 1.5 部署与成本

- 单台阿里云轻量应用服务器（建议 4 核 8G + 数据盘）+ 域名 + HTTPS 证书
- 小程序前端代码上传至微信平台，不占服务器；服务器只提供 API
- 无其他持续费用（无 OSS / RDS / Redis / CDN）

---

## 2. 数据模型

### 2.1 实体关系总览

```
User ──1:1── Member ──┬── MemberEntitlement ── CardType (卡种预定义)
                      ├── Schedule ──┬── SessionUsage (扣权益记录)
                      │              ├── TrainingLog ── TrainingLogItem
                      │              └── SessionRating
                      └── BodyMeasurement ── BodyImage

User ──1:1── Coach ──┬── Schedule (coach_id)
                     ├── TrainingLog (coach_id)
                     └── Member.follow_up_coach_id
```

### 2.2 核心实体字段

> 主键统一 `id`（bigint identity 自增）；所有表含 `created_at`，可变表含 `updated_at`；时间戳 UTC。

**账号与档案**

| 实体 | 关键字段 |
| --- | --- |
| `User` 账号 | id, phone, password_hash（管理端用，小程序可空）, wx_openid, role（admin/coach/member）, is_super（bool，仅 admin 有意义）, name, refresh_token_hash, refresh_expires_at, created_at |
| `Member` 会员档案 | id, user_id（可空，代录未绑微信）, name, phone, gender, emergency_contact, emergency_phone, enroll_date, follow_up_sales_id（关联 User，role=admin 的会籍顾问）, follow_up_coach_id（关联 Coach）, status（active/inactive）, created_at, updated_at |
| `Coach` 教练档案 | id, user_id, name, phone, specialty, bio, is_active, created_at, updated_at |

**卡种与权益**

| 实体 | 关键字段 |
| --- | --- |
| `CardType` 卡种 | id, name（如「健身月卡」「私教课」「筋膜刀」）, category（gym 健身卡 / trial 体验 / pt 私教 / special 特色）, type（session/time）, default_days（时效型默认天数）, default_sessions（次数型默认节数）, default_price（默认价格，分）, is_active, created_at |
| `MemberEntitlement` 会员权益 | id, member_id, card_type_id（关联卡种）, name（卡种名快照）, type（session/time）, total_sessions, used_sessions, start_date, end_date, source（purchase/gift）, price（开卡价格，分；赠送记 0）, parent_id（赠送时关联主购买权益，可空）, note, created_at |

- 卡种由管理员在「卡种管理」预定义（含默认有效期/次数/价格），开卡时选卡种带出默认值，可改实际价格与数量
- 次数型（session）：用 `total_sessions` / `used_sessions`；`end_date` 可选（到期未用完作废）
- 时效型（time）：用 `start_date` / `end_date`（必填，按卡种默认天数计算）；`total_sessions` / `used_sessions` 为空
- 「买私教送健身卡」：先录私教课（source=purchase），再录健身卡（source=gift, parent_id 关联私教权益）
- `price` 用于收入统计；赠送权益 price=0 不计入收入
- `remaining = total_sessions - used_sessions`（派生，不存）

**课时与排课**

| 实体 | 关键字段 |
| --- | --- |
| `Schedule` 排课/课程 | id, coach_id, member_id, course_type_name（自由文本）, start_time, end_time, status（scheduled/confirmed/completed/canceled）, note, created_at, updated_at |
| `SessionUsage` 核销扣权益 | id, schedule_id, entitlement_id, deducted_sessions, deducted_at, created_at |

**训练日志与评分**

| 实体 | 关键字段 |
| --- | --- |
| `TrainingLog` 训练日志 | id, schedule_id, coach_id, member_id, training_date, overall_notes（技术评价长文本）, created_at, updated_at |
| `TrainingLogItem` 动作条目 | id, training_log_id, body_part（自由文本）, exercise（自由文本）, weight, sets, reps, note |
| `SessionRating` 会员评分 | id, schedule_id, member_id, coach_id, rating（1-5）, feedback, created_at |

**体测与影像**

| 实体 | 关键字段 |
| --- | --- |
| `BodyMeasurement` 体测记录 | id, member_id, measured_at, weight, body_fat_rate, skeletal_muscle, basal_metabolism, source（manual/inbody）, recorded_by（录入人 User id）, note, created_at |
| `BodyImage` 体测影像 | id, body_measurement_id, member_id, view_type（front/side/back）, original_path, thumbnail_path, created_at |

### 2.3 关键设计决策

**1. 身份模型：User + Member/Coach 1:1**
统一 `User` 表承载登录，`role` 区分身份；`Member` / `Coach` 业务档案各一张表，1:1 关联 User。小程序登录后按 `role` 渲染界面。**不支持一人多角色**。

**2. 卡种预定义 + 权益统一表**
`CardType` 预定义卡种（健身周/月/季/年卡、单次体验卡、私教体验课、私教课、特色课如筋膜刀），含默认有效期/次数/价格。`MemberEntitlement` 用 `type` 区分 `session`/`time`，关联 `card_type_id` 并记录开卡 `price`。`source` 标识购买/赠送，赠送用 `parent_id` 关联主购买。开卡录价用于收入统计（赠送不计收入）。

**3. 课时扣减走数据库事务（无 Redis）**
`Schedule` 从 `scheduled` -> `confirmed` 时，同一事务内：`SELECT ... FOR UPDATE` 锁定对应 `MemberEntitlement`（type=session, remaining>0, 先到期）-> 校验剩余≥1 -> `used_sessions += 1` -> 写 `SessionUsage` -> `Schedule.status = confirmed`。行锁保证并发核销不超扣。

**4. 影像权限运行时校验，无独立权限表**
访问 `BodyImage` 时按 JWT + 业务关系校验（见 §4.2），不建权限表。

**5. 卡种预定义，其余自由文本**
卡种由 `CardType` 表预定义（含价格/有效期，需统计与规范化）；训练部位、动作仍为自由文本（下拉取历史值去重）。

---

## 3. 核心业务流程与数据流

### 3.1 私教课程闭环（核心）

```
① 排课          ② 上课确认核销            ③ 训练日志           ④ 会员评分
教练小程序    ->  会员扫教练确认码      ->  教练提交结构化    ->  会员1-5星
  或教练发起通知会员同意      日志(动作条目)        + 文字反馈
   │                │                        │                  │
   ▼                ▼                        ▼                  ▼
Schedule         事务:扣权益+写           TrainingLog         SessionRating
(scheduled)     SessionUsage           +Items              (1课程1评分)
                Schedule(confirmed)    Schedule(completed)
```

**Schedule 状态机**：
```
scheduled --确认--> confirmed --提交日志--> completed
scheduled --取消--> canceled（不扣课时）
```
`confirmed` 后已扣课时，Schedule 不可回退取消；如需退课时（如误操作），管理员通过权益调整接口（`PATCH /entitlements/{id}`）手动回退 `used_sessions` 并记录备注。

**双向确认核销的两种方式**（最终都调 `POST /schedules/{id}/confirm`）：
- **方式 A（推荐）**：教练端生成短期确认码（含 schedule_id，5 分钟有效）-> 会员扫码 -> 调确认接口。简单可靠。
- **方式 B（可选）**：教练点「发起确认」-> 后端发微信订阅消息 -> 会员点进小程序同意 -> 调确认接口。依赖订阅消息授权。

**核销事务伪代码**：
```
BEGIN
  锁 MemberEntitlement (SELECT FOR UPDATE WHERE type=session AND remaining>0 ORDER BY end_date)
  校验 remaining >= 1
  used_sessions += 1
  写 SessionUsage(schedule_id, entitlement_id, deducted_sessions=1)
  Schedule.status = confirmed
COMMIT
```

**流程要点**：
- 排课不强制校验课时（先排后扣），但排课界面提示该会员剩余课时
- 训练日志提交后才 `completed`
- 会员评分可选（不评分不影响流程，统计按已评分算平均）

### 3.2 体测录入与影像

```
教练/管理员选会员 -> 录入体测数值(体重/体脂率/骨骼肌/基础代谢)
                -> 上传影像(≤3张, 正/侧/背, multipart)
   │
   ▼ 后端
存 BodyMeasurement + 影像存数据盘(原图 + Pillow缩略图) + 写 BodyImage
   │
   ▼ 展示
· 时间轴: BodyMeasurement 按 measured_at 排序
· Before/After: 选两个时间节点 -> 前端拼图两张影像
· 折线图: 选时间段 -> 体重/体脂率曲线(ECharts)
```

影像读取：前端 `GET /body-images/{id}` -> 后端 JWT 校验权限 -> `FileResponse` 返回缩略图（默认）或原图。

### 3.3 权益管理与核销

```
管理员录入权益: 选会员 + 选卡种(带出默认有效期/次数/价格) + 录实际价格 + 来源(购买/赠送)
   │  POST /members/{id}/entitlements
   ▼
MemberEntitlement(关联 card_type_id, 记 price; 赠送则 parent_id 关联主购买)
   │
   ├─ 上课核销: 流程3.1事务内自动扣减 session 型(先到期先扣)
   └─ 到期预警: 定时扫描 end_date 临近 -> 管理端临期列表
```

时效型权益（健身卡：周/月/季/年卡）当前**不自动核销**（无入场签到），仅用于记录、到期展示/预警、统计。

### 3.4 统计看板

| 统计项 | 聚合源 | 口径 |
| --- | --- | --- |
| 课时统计 | `MemberEntitlement` + `SessionUsage` | 剩余/消耗节数、消耗趋势 |
| 课程统计 | `Schedule` | 排课数/完成数/取消数，按教练·时段 |
| 教练考核 | `SessionRating` | 按教练平均评分 |
| 权益到期 | `MemberEntitlement` | 剩余天数、到期分布、赠送量 |
| **收入统计** | `MemberEntitlement`(source=purchase) | 按卡种/类别汇总开卡价格、按月趋势；赠送不计收入 |
| **财务统计** | `MemberEntitlement`(source=purchase) | 独立页：按月/按年查看收益，明细按卡种、构成按类别、环比 |

管理端 `GET /stats/overview` -> 后端聚合查询 -> ECharts 渲染。

---

## 4. 鉴权与权限

### 4.1 三端登录与令牌（无 Redis）

```
管理端:  phone + password  ─┐
                            ├─-> 签发 JWT(access 15min + refresh 7天)
小程序:  wx.login(code) ────┘     refresh 的 hash 存 User 表(单端,新登录顶替旧)
```

- **管理端**：账号密码 -> 校验 `password_hash` -> 签发 JWT
- **小程序**：`wx.login` 换 code -> 后端调微信 `jscode2session` 得 openid/session_key -> 查 `User.wx_openid` -> 命中则签发 JWT；未命中返回 `need_bind`，走绑定流程
- **JWT payload**：`user_id, role, is_super, exp`，三端统一令牌
- **主动失效**（登出/改密）：作废 User 表的 refresh token，access 靠 15 分钟自然过期（无 Redis 黑名单）
- **微信 session_key**：存数据库（调用量小，无需 Redis）

### 4.2 角色与权限矩阵

`admin` 用 `is_super` 区分**超管**（管系统级：管理员账号、系统配置）与**普通管理员**（管业务）。业务功能两者相同，仅影像查看与系统管理不同。

| 功能 | 超管 | 普通admin | 教练 | 会员 |
| --- | --- | --- | --- | --- |
| 会员/教练档案管理 | ✓ | ✓ | 读+录体测 | 读自己 |
| 权益录入/调整 | ✓ | ✓ | - | 读自己 |
| 排课 | ✓ | ✓ | ✓(自己) | - |
| 上课确认核销 | - | - | ✓ | ✓(自己) |
| 训练日志提交 | ✓ | ✓ | ✓(自己课程) | 读自己 |
| **体测数值**查看 | 全部 | 全部 | 自己跟进会员 | 自己 |
| **体测影像**查看 | 全部 | ❌ | 自己跟进会员 | 自己 |
| 会员评分 | - | - | - | ✓(自己课程) |
| 统计看板 | ✓ | ✓ | 读相关 | - |
| 系统管理(账号/配置) | ✓ | ❌ | - | - |

**影像是特例**（遵 PRD 4.2 隐私要求）：体测照片仅**会员本人 / 绑定跟进教练 / 超管**可见，普通管理员看不到影像（但能看体测数值）。

### 4.3 多角色小程序身份切换与首次绑定

- 微信登录后后端返回 `user.role`，前端按 `role` 渲染**会员视图**或**教练视图**
- 不支持一人多角色（一个微信号 = 一个 role）
- **会员首次绑定**：管理员预建档 `Member`（含 phone，user_id 空）-> 会员首次微信登录 -> 微信 `getPhoneNumber` 取手机号 -> 后端匹配 `Member.phone` -> 绑定 `wx_openid` 到 User -> 后续自动登录
- **教练账号**：管理员创建 `Coach` + `User`，教练首次登录绑定 openid

### 4.4 接口鉴权分层

```
公开:   /auth/login, /auth/wx-login, /auth/refresh, /health
需登录: 其余全部  ── FastAPI 依赖校验 JWT
需角色: /admin/** 要求 role=admin; /stats/** 要求 role=admin
数据范围: Service 层按当前 user 过滤(会员只查自己、教练只查跟进会员)
影像接口: 额外校验 is_super 或 本人/绑定教练
```

权限校验分两层：Router 依赖做**角色门禁**（粗粒度），Service 层做**数据范围过滤**（细粒度，防越权）。

---

## 5. API 设计

### 5.1 约定

- 基础路径：`/api/v1`
- 资源命名：复数名词
- 统一响应：`{code, message, data}`（code=0 成功）
- 列表分页：`{items, total, page, page_size}`，查询参数 `page`（默认1）、`page_size`（默认20）
- 时间字段：ISO 8601 UTC

### 5.2 接口分组

| 分组 | 关键接口 |
| --- | --- |
| **鉴权** `/auth` | `POST /login`（管理端密码）· `POST /wx-login`（小程序code）· `POST /bind`（首次绑定手机号）· `POST /refresh` · `POST /logout` |
| **当前用户** `/me` | `GET /me`（返回 user + role + 权限范围） |
| **会员** `/members` | `GET` 列表 · `POST` 建档 · `GET/PATCH /{id}` · `GET/POST /{id}/body-measurements`（录体测+影像 multipart）· `GET/POST /{id}/entitlements` · `GET /{id}/schedules` |
| **教练** `/coaches` | `GET` 列表 · `POST` · `GET/PATCH /{id}` · `GET /me/schedules`（日历视图） |
| **排课** `/schedules` | `GET` 列表 · `POST` 排课 · `GET/PATCH /{id}` · `POST /{id}/confirm-code`（生成确认码）· `POST /{id}/confirm`（核销扣课时）· `POST /{id}/cancel` |
| **训练日志** `/training-logs` | `POST`（关联 schedule_id + items）· `GET /{id}` · `GET /schedules/{id}/training-log` |
| **评分** `/schedules/{id}/rating` | `POST` 评分 · `GET` 查 |
| **影像** `/body-images/{id}` | `GET`（JWT 权限校验，FileResponse 返回缩略图/原图） |
| **卡种** `/card-types` | `GET` 列表 · `POST` 新建 · `PATCH /{id}`（编辑，含默认价格/有效期） |
| **权益** `/entitlements` | `GET` 列表 · `GET /expiring`（临期）· `POST`（录入:card_type_id+price+source） · `PATCH /{id}`（调整） |
| **统计** `/stats` | `GET /overview` · `GET /sessions`（课时消耗）· `GET /coaches`（教练考核）· `GET /courses`（课程统计）· `GET /revenue`（收入按卡种/月）· `GET /finance?by=month|year`（财务统计） |

### 5.3 关键接口契约

- `POST /schedules/{id}/confirm`：核销事务入口，成功返回扣减的 `entitlement_id` 与剩余节数；课时不足返回 409 `SESSION_NO_QUOTA`
- `POST /members/{id}/body-measurements`：multipart，影像≤3张、正/侧/背，超限返回 400 `IMAGE_LIMIT_EXCEEDED`
- `GET /body-images/{id}?size=thumb|full`：默认 `thumb`，详情传 `full`
- `POST /schedules/{id}/confirm-code`：返回短期确认码（5 分钟有效）
- `POST /entitlements`：body 含 `member_id, card_type_id, price, source, parent_id?`；后端按卡种带出 type/默认有效期，校验并创建权益
- `GET /stats/revenue?by=card_type|month`：聚合 `MemberEntitlement`(source=purchase) 的 price，赠送不计

---

## 6. 错误处理

### 6.1 统一错误响应

`{code: "<BUSINESS_CODE>", message: "<可读信息>", detail: "<可选>"}` + 语义化 HTTP 状态码。

### 6.2 状态码与业务码

| HTTP | 场景 | 业务 code 示例 |
| --- | --- | --- |
| 400 | 参数错误/业务校验失败 | `IMAGE_LIMIT_EXCEEDED`（影像超3张）· `INVALID_VIEW_TYPE` |
| 401 | 未登录/令牌过期 | `TOKEN_EXPIRED` |
| 403 | 越权（会员查别人影像） | `FORBIDDEN` |
| 404 | 资源不存在/影像文件丢失 | `NOT_FOUND` |
| 409 | 业务状态冲突 | `SESSION_NO_QUOTA`（课时不足）· `SCHEDULE_STATUS_INVALID`（状态非法流转）· `ALREADY_RATED`（重复评分） |
| 422 | Pydantic 字段校验 | （FastAPI 默认） |
| 500 | 服务器错误 | （记录日志，不暴露堆栈） |

### 6.3 实现

- 自定义 `BusinessException(code, message, status)` + FastAPI 全局 `exception_handler` 统一封装
- 课时核销事务失败自动回滚
- 上传校验文件大小/类型（防超大、非图片）

---

## 7. 测试策略

### 7.1 后端 pytest（核心）

- **单元测试**（Service 层）：课时扣减规则、权益「先到期先扣」、权限校验、状态流转
- **集成测试**（API 端到端）：FastAPI `TestClient` + 独立测试库（事务 rollback fixture）
- **必测关键场景**：
  - ⭐ **课时并发扣减**：多请求同时 confirm 同一会员，验证不超扣（行锁核心验证点）
  - 影像权限：普通 admin 访问影像被 403、会员越权被 403
  - 体测影像≤3张限制
  - 排课状态机非法流转被拒

### 7.2 管理端

Vitest + React Testing Library，关键交互（时间轴、Before/After 拼图、折线图、排课日历）。

### 7.3 小程序

以手动测试为主（平台限制），关键流程脚本化（登录绑定、扫码确认、评分）。

### 7.4 覆盖率目标

后端 Service 层核心业务逻辑全覆盖，尤其事务与权限路径。

---

## 8. 后续规划

本设计为**整体技术架构**层面的 spec，后续每个业务模块/端按独立 spec -> plan -> 实现周期推进，建议顺序：

1. 后端基础设施（项目骨架 + 数据模型 + 鉴权 + 影像中转）
2. 会员档案与体测（含影像）
3. 私教课程闭环（排课 -> 核销 -> 训练日志 -> 评分）
4. 权益管理与统计看板
5. 管理端前端
6. 多角色微信小程序
