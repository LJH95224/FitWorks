# FitWorks 客户汇报 PPT 大纲

**汇报时长建议**: 15-20 分钟  
**目标受众**: 健身房老板/店长/投资方  
**核心目标**: 让客户清楚"系统长什么样、能解决什么问题、接下来怎么做、需要我们确认什么"

---

## 第 1 页 · 封面

**标题**: FitWorks 健身房管理系统 — 原型与架构设计汇报

**副标题**: 产品定义完成 · 34 页交互原型就绪 · 具备开发条件

**页面信息**:
- 汇报日期: 2026-07-22
- 汇报人: Alfred
- 项目阶段: 原型设计 / 架构设计完成

**配图建议**: 无,或放 FitWorks Logo + 一张系统首页截图

---

## 第 2 页 · 为什么要做这套系统

**标题**: 健身房运营,目前最痛的三个问题

**要点**:
1. **私教服务不透明**: 教练上了什么课、会员练了什么动作、效果如何,没有结构化记录
2. **会员续费难推动**: 训练成果靠教练口头描述,会员看不到自己身体变化的证据
3. **线下数据散落**: 开卡、卖课、排课、核销靠 Excel 或微信群,容易错漏、难统计

**配图建议**: 可放 1-2 张现状痛点示意图(如无,可用文字卡片)

**讲解话术**: "我们不是要做一个大而全的健身房 ERP,而是先解决私教服务和会员留存这两个最值钱的问题。"

---

## 第 3 页 · 阶段成果总览

**标题**: 本阶段已完成

**要点**:
- 产品需求文档(PRD)1 份,明确功能边界
- 整体技术架构设计 1 份,确定用什么技术、怎么部署
- UI 设计说明 1 份,统一视觉规范和交互流程
- **34 页 UI 交互原型全部完成**: 管理端 17 页 + 会员小程序 8 页 + 教练小程序 9 页

**配图建议**: 放 [prototype-gallery.html](prototype-gallery.html) 截图,或 [pc-admin-dashboard.png](screenshots/pc-admin-dashboard.png)

**讲解话术**: "目前三端长什么样、数据怎么流转、技术怎么实现,已经全部确定,可以直接开始写代码。"

---

## 第 4 页 · 产品定位

**标题**: FitWorks 是什么

**要点**:
- 面向**单场馆健身房**的轻量化管理系统
- 三端协同:PC 管理端 + 会员微信小程序 + 教练微信小程序
- 核心就干三件事:
  1. 让会员**看见变化**(体测数据 + 影像 + 趋势图)
  2. 让私教服务**标准化**(排课、核销、训练日志、评分)
  3. 让场馆收入**数字化**(卡种、权益、收入统计)

**配图建议**: 三端架构示意图,可放三张截图拼一起
  - [pc-admin-dashboard.png](screenshots/pc-admin-dashboard.png)
  - [mp-member-home.png](screenshots/mp-member-home.png)
  - [mp-coach-home.png](screenshots/mp-coach-home.png)

**讲解话术**: "我们不碰线上商城、不碰复杂支付,先把线下私教业务跑顺。"

---

## 第 5 页 · 用户角色

**标题**: 三类用户,各取所需

| 角色 | 使用端 | 核心诉求 |
| --- | --- | --- |
| 会员 | 微信小程序 | 看剩余课时、看体测变化、给课程打分 |
| 教练 | 微信小程序 | 排课、录体测、写训练日志 |
| 店长/前台/超管 | PC Web | 管理档案、开卡录价、看统计、管账号 |

**配图建议**: 可放 [mp-login.png](screenshots/mp-login.png) 或 [pc-admin-login.png](screenshots/pc-admin-login.png)

---

## 第 6 页 · 核心闭环 ① · 私教课程闭环

**标题**: 从排课到课后反馈,全流程在线化

**流程**:
```
教练排课 → 会员到场确认 → 自动扣 1 课时 → 教练填写训练日志 → 会员评分反馈
```

**要点**:
- 教练在小程序排课,会员端同步看到行程
- 会员到店扫教练确认码,或教练发起通知会员同意
- 确认后自动扣减课时,数据库行锁保证不会多扣
- 教练课后提交结构化训练日志:动作、重量、组数、次数、技术评价
- 会员对每次课程 1-5 星评分,作为教练服务质量考核依据

**配图建议**:
- [mp-coach-schedule.png](screenshots/mp-coach-schedule.png)
- [mp-coach-confirm.png](screenshots/mp-coach-confirm.png)
- [mp-coach-training-log.png](screenshots/mp-coach-training-log.png)
- [mp-member-schedule-detail.png](screenshots/mp-member-schedule-detail.png)

**讲解话术**: "这个闭环是我们整个系统的核心,它让私教课从'黑盒'变成'白盒',老板能考核、会员能感知。"

---

## 第 7 页 · 核心闭环 ② · 体测影像闭环

**标题**: 让会员亲眼看到身体变化

**流程**:
```
教练录入体测数据 + 照片 → 会员查看时间轴 → 任选两个时间做 Before/After 对比 → 看体重/体脂率趋势图
```

**要点**:
- 每次体测支持上传正面、侧面、背面最多 3 张照片
- 系统自动生成缩略图,节省流量
- 仅会员本人、绑定教练、超管可查看原图,保护隐私
- 支持生成 Before/After 对比拼图和体重/体脂率折线图

**配图建议**:
- [mp-coach-body-measure.png](screenshots/mp-coach-body-measure.png)
- [mp-member-body-measure.png](screenshots/mp-member-body-measure.png)
- [mp-member-body-image.png](screenshots/mp-member-body-image.png)
- [mp-member-chart.png](screenshots/mp-member-chart.png)

**讲解话术**: "续费最好的推动力不是销售话术,而是会员自己看到的变化。"

---

## 第 8 页 · 核心闭环 ③ · 开卡与收入闭环

**标题**: 把线下开卡和收入统计搬到线上

**流程**:
```
后台预定义卡种 → 给会员开卡并录入实际价格 → 按卡种/按月统计收入
```

**要点**:
- 管理端预定义卡种:健身月卡/季卡/年卡、私教课、特色课(如筋膜刀)
- 开卡时记录实际成交金额,支持"买私教送健身卡"等赠送场景
- 收入统计按卡种、按类别、按月/年汇总,赠送不计入收入
- 独立财务统计页,支持环比分析

**配图建议**:
- [pc-admin-card-type.png](screenshots/pc-admin-card-type.png)
- [pc-admin-entitlement-edit.png](screenshots/pc-admin-entitlement-edit.png)
- [pc-admin-finance.png](screenshots/pc-admin-finance.png)

---

## 第 9 页 · 管理端重点页面

**标题**: PC 管理端 — 店长/前台/超管的工作台

**要点**:
- **工作台**: 今日课程、活跃会员、待处理事项一目了然
- **会员/教练档案**: 建档、编辑、详情、跟进关系
- **排课日历**: 周视图排课,查看课程状态
- **权益与卡种**: 卡种预定义、权益录入、临期预警
- **统计看板 + 财务统计**: 课时消耗、教练评分、收入趋势

**配图建议**:
- [pc-admin-member-list.png](screenshots/pc-admin-member-list.png)
- [pc-admin-schedule.png](screenshots/pc-admin-schedule.png)
- [pc-admin-stats.png](screenshots/pc-admin-stats.png)

---

## 第 10 页 · 会员小程序重点页面

**标题**: 会员小程序 — 让会员随时掌握自己的训练资产

**要点**:
- **首页**: 剩余课时、场地权益、即将到来的课程、最新体测
- **课程列表/详情**: 查看已排课程、课程状态、训练日志
- **体测时间轴**: 历次体测记录,点击查看详情
- **影像对比 + 折线图**: 视觉化展示身体变化

**配图建议**:
- [mp-member-home.png](screenshots/mp-member-home.png)
- [mp-member-schedules.png](screenshots/mp-member-schedules.png)
- [mp-member-body-measure.png](screenshots/mp-member-body-measure.png)

---

## 第 11 页 · 教练小程序重点页面

**标题**: 教练小程序 — 教练的移动工作台

**要点**:
- **首页**: 今日课程、待办事项
- **排课日历**: 教练给自己安排课程
- **上课确认**: 生成确认码供会员扫码
- **训练日志录入**: 结构化记录动作和技术评价
- **会员体测录入**: 现场给会员录数据和拍照

**配图建议**:
- [mp-coach-home.png](screenshots/mp-coach-home.png)
- [mp-coach-schedule.png](screenshots/mp-coach-schedule.png)
- [mp-coach-training-log.png](screenshots/mp-coach-training-log.png)
- [mp-coach-body-measure.png](screenshots/mp-coach-body-measure.png)

---

## 第 12 页 · 技术架构

**标题**: 稳健优先,成本可控

**要点**:
- 后端: Python 3.11 + FastAPI + SQLAlchemy 2.0 + Pydantic v2
- 数据库: PostgreSQL 16,课时核销用数据库行锁保证不超扣
- 管理端: Vite + React 18 + TypeScript + Ant Design 5 + ECharts
- 小程序: 微信原生,会员/教练身份切换
- 图片存储: 服务器本地数据盘 + 缩略图,不依赖 OSS
- 部署: 一台阿里云轻量服务器 + Docker Compose

**刻意不引入的组件**:
- 不做 Redis、不做 OSS/CDN、不做 Kubernetes

**配图建议**: 放架构设计文档中的拓扑图,或文字列技术栈

**讲解话术**: "这套技术选型够用、好维护、成本低,一台服务器就能跑起来。"

---

## 第 13 页 · 范围取舍

**标题**: 首版做什么、不做什么

**要点**:
- PRD 初稿范围较广,但首版建议聚焦,降低风险
- **首版做**: 私教课程闭环、会员档案与体测影像、卡种权益管理、收入/财务统计
- **首版不做**: 二维码入场签到、LBS 防作弊、完整财务流水/退款、多场馆、一人多角色

**原因**:
1. 入场签到需要硬件和门禁集成,首版成本高
2. 完整财务涉及支付、退款、对账,先以"开卡录价 + 统计"替代
3. 单场馆、单角色,逻辑清晰,开发周期短

**配图建议**: 用左右对比图,"本次做" vs "后续扩展"

**讲解话术**: "我们不是功能少,而是先让核心闭环跑起来,后续再按需叠加。"

---

## 第 14 页 · 开发里程碑

**标题**: 首版上线预计 10-12 周

| 阶段 | 内容 | 周期 |
| --- | --- | --- |
| 1. 后端基础设施 | 项目骨架、数据库、鉴权、图片上传 | 1-1.5 周 |
| 2. 会员档案与体测 | 会员 CRUD、体测录入、影像管理 | 1.5-2 周 |
| 3. 私教课程闭环 | 排课、核销、训练日志、评分 | 2 周 |
| 4. 权益与统计 | 卡种、权益、收入/财务统计 | 1.5 周 |
| 5. 管理端前端 | PC Web 全部页面联调 | 2 周 |
| 6. 小程序 | 会员/教练小程序联调 | 2 周 |
| 7. 测试与上线 | 集成测试、部署、试运行 | 1-2 周 |

**讲解话术**: "这个周期是按稳妥推进估算的,人员到位后可以并行压缩。"

---

## 第 15 页 · 需要客户确认的事项

**标题**: 进入开发前,需要确认 5 件事

**要点**:
1. 是否认可首版范围取舍?(不做入场签到、不做完整财务流水)
2. 是否接受"一个微信号一个角色"?(会员和教练不能是同一人)
3. 服务器与域名是否由客户准备?(建议阿里云轻量 4 核 8G + 数据盘)
4. 微信小程序账号是否已注册?需要 AppID 和管理员权限
5. 是否按上述里程碑推进开发?

**配图建议**: 5 个勾选框的清单图

**讲解话术**: "这 5 件事确认后,我们就可以马上开始写代码。"

---

## 第 16 页 · 结束页

**标题**: 下一步: 确认范围,启动开发

**要点**:
- 34 页原型已就绪,可点击查看交互
- 技术方案已确定,开发风险可控
- 期待客户反馈,确认后即可进入 Sprint 1

**联系方式**: 放汇报人联系方式

**配图建议**: 放 [prototype-gallery.html](prototype-gallery.html) 二维码(如方便生成)或系统首页截图

---

## 附录 · 截图文件速查

### 管理端截图
- 登录: [pc-admin-login.png](screenshots/pc-admin-login.png)
- 工作台: [pc-admin-dashboard.png](screenshots/pc-admin-dashboard.png)
- 会员列表: [pc-admin-member-list.png](screenshots/pc-admin-member-list.png)
- 会员详情: [pc-admin-member-detail.png](screenshots/pc-admin-member-detail.png)
- 会员建档: [pc-admin-member-edit.png](screenshots/pc-admin-member-edit.png)
- 教练列表: [pc-admin-coach-list.png](screenshots/pc-admin-coach-list.png)
- 教练详情: [pc-admin-coach-detail.png](screenshots/pc-admin-coach-detail.png)
- 教练建档: [pc-admin-coach-edit.png](screenshots/pc-admin-coach-edit.png)
- 排课日历: [pc-admin-schedule.png](screenshots/pc-admin-schedule.png)
- 课程详情: [pc-admin-schedule-detail.png](screenshots/pc-admin-schedule-detail.png)
- 权益管理: [pc-admin-entitlement.png](screenshots/pc-admin-entitlement.png)
- 卡种管理: [pc-admin-card-type.png](screenshots/pc-admin-card-type.png)
- 权益录入: [pc-admin-entitlement-edit.png](screenshots/pc-admin-entitlement-edit.png)
- 训练日志查看: [pc-admin-training-log.png](screenshots/pc-admin-training-log.png)
- 统计看板: [pc-admin-stats.png](screenshots/pc-admin-stats.png)
- 财务统计: [pc-admin-finance.png](screenshots/pc-admin-finance.png)
- 系统管理: [pc-admin-system.png](screenshots/pc-admin-system.png)

### 会员小程序截图
- 登录/绑定: [mp-login.png](screenshots/mp-login.png)
- 首页: [mp-member-home.png](screenshots/mp-member-home.png)
- 课程列表: [mp-member-schedules.png](screenshots/mp-member-schedules.png)
- 课程详情: [mp-member-schedule-detail.png](screenshots/mp-member-schedule-detail.png)
- 体测时间轴: [mp-member-body-measure.png](screenshots/mp-member-body-measure.png)
- 影像对比: [mp-member-body-image.png](screenshots/mp-member-body-image.png)
- 体测折线图: [mp-member-chart.png](screenshots/mp-member-chart.png)
- 我的: [mp-member-profile.png](screenshots/mp-member-profile.png)

### 教练小程序截图
- 登录/绑定: [mp-coach-login.png](screenshots/mp-coach-login.png)
- 首页: [mp-coach-home.png](screenshots/mp-coach-home.png)
- 排课日历: [mp-coach-schedule.png](screenshots/mp-coach-schedule.png)
- 课程详情: [mp-coach-schedule-detail.png](screenshots/mp-coach-schedule-detail.png)
- 上课确认: [mp-coach-confirm.png](screenshots/mp-coach-confirm.png)
- 训练日志录入: [mp-coach-training-log.png](screenshots/mp-coach-training-log.png)
- 会员列表: [mp-coach-members.png](screenshots/mp-coach-members.png)
- 会员体测录入: [mp-coach-body-measure.png](screenshots/mp-coach-body-measure.png)
- 我的: [mp-coach-profile.png](screenshots/mp-coach-profile.png)
