# BU27 / AC27 / FC27 IT Cost Planning & Forecast Model — Excel 实施方案

## 1. 方案总览与技术架构

### 1.1 实施目标与设计原则
本实施方案旨在将客户现有的分散工作簿（`AB_V15_Nenu_BU`、`AB_V15_Nenu_AC`）升级为一套**无 VBA、公式驱动、支持月度一键刷新、具备完整财务勾稽能力**的标准化 Excel FP&A 分析模型（`IT_Cost_FPnA_Model_v1.0.xlsx`）。

* **技术栈限制与选型**：
  * **软件版本要求**：Microsoft Excel 365（推荐）或 Excel 2021 及以上（全面支持 `XLOOKUP`、`LET`、`FILTER`、`UNIQUE`、`SUMIFS` 动态数组及 Power Query）。
  * **零 VBA 原则**：所有 ETL 数据清洗由 Power Query（M 语言）完成，所有动态交互由数据验证（下拉框）、切片器及动态数组公式实现，避免企业宏安全拦截与后期代码维护风险。
  * **严格分层与单向数据流**：遵循 `数据接入层 -> 参数主数据层 -> 核心计算引擎层 -> 展示与审计层` 的单向依赖（DAG），杜绝循环引用与跨表硬编码。

### 1.2 系统数据流与 10 表架构蓝图

```text
[外部源文件夹: /Data/BU & /Data/AC]
              | (Power Query 自动抓取、逆透视与标准化)
              v
+-------------------------------------------------------------------+
| 数据与参数层 (Data & Parameter Layer)                              |
|  [05_Input_Data] (长表化标准事实表)  <--->  [06_Parameters] (主数据/费率/Mix) |
+-------------------------------------------------------------------+
              |
              v
+-------------------------------------------------------------------+
| 核心计算引擎层 (Calculation Engine Layer - 锁定公式、全自动计算)     |
|  [07_Cost_Engine]  -->  [08_Forecast_Engine]  -->  [09_Variance_Engine] |
|  (Gov & P&L/CAPEX)      (FC27 L3M & 28-29分配)     (五因素连环替代归因)   |
+-------------------------------------------------------------------+
              |                                      |
              v                                      v
+--------------------------------------+  +-------------------------+
| 管理应用与展示层 (Presentation Layer) |  | 审计风控层 (Audit Layer) |
|  [01_Dashboard] (高管看板/瀑布图)     |  |  [10_Data_Check]        |
|  [02_Planning]  (BU27预算基准与假设)  |  |  (完整性/勾稽/异常校验)  |
|  [03_Variance_Analysis] (多维差异拆解)|  +-------------------------+
|  [04_Forecast]  (FC27/28/29预测视图) |
+--------------------------------------+
```

### 1.3 工作表职责与权限规范

| 序号 | 工作表名称 | 标签色建议 | 所属层级 | 核心功能 | 用户交互模式 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 01 | `01_Dashboard` | 深蓝色 | 展示层 | MTD/YTD/FY 切换、KPI 卡片、五因素瀑布图、多维结构图 | 仅操作筛选器/下拉框（只读） |
| 02 | `02_Planning` | 浅蓝色 | 展示层 | BU27 预算总览、成本动因基线、2028–2029 总成本输入入口 | 蓝字单元格可输入规划假设 |
| 03 | `03_Variance_Analysis` | 浅蓝色 | 展示层 | BU27 vs AC27 明细差异、五因素桥接明细表（按项目/国家下钻） | 下拉切换分析视角与维度 |
| 04 | `04_Forecast` | 浅蓝色 | 展示层 | FC27 月度实绩+预测视图、2028–2029 P&L 及 CAPEX 分配结果 | 查看结果、切换预测参数开关 |
| 05 | `05_Input_Data` | 灰色 | 数据层 | Power Query 输出的标准化长表 `tbl_Fact_Data`（BU & AC） | 禁止手工修改，仅通过刷新更新 |
| 06 | `06_Parameters` | 橙色 | 参数层 | 维度主数据、标准/有效费率表、CAPEX %、28–29 Mix 覆写表 | 维护主数据与业务假设 |
| 07 | `07_Cost_Engine` | 深灰色 | 引擎层 | 统一计算 Governance/P&L 成本、CAPEX/OPEX 及 MTD/YTD 标识 | 全自动公式（建议保护锁定） |
| 08 | `08_Forecast_Engine` | 深灰色 | 引擎层 | 自动识别最新实绩月、计算 L3M 均值、执行 28–29 比例分配 | 全自动公式（建议保护锁定） |
| 09 | `09_Variance_Engine` | 深灰色 | 引擎层 | 执行连环替代法（$S_0$ 至 $S_5$）计算五因素影响金额与勾稽 | 全自动公式（建议保护锁定） |
| 10 | `10_Data_Check` | 红色 | 审计层 | 维度映射缺失检查、表间勾稽校验、数据健康度总控状态灯 | 每次月度刷新后必查 |

---

## 2. 数据模型与 Power Query ETL 方案

### 2.1 现有源文件痛点与转换策略
客户现有文件 `AB_V15_Nenu_BU` 和 `AB_V15_Nenu_AC` 存在以下特征：
1. **宽表月度结构**：按月横向排布（`Jan` 到 `Dec`），直接写公式极难扩展。
2. **双视角分散**：Governance 与 P&L 的 PD、Rate、Cost 及 CAPEX % 分散在不同工作表。
3. **年份待校准**：当前样例列标题显示 `Jan 26` 等 2026 年份，而目标模型为 2027 年口径。

**解决方案**：建立标准化的本地/SharePoint 源数据文件夹，并在 `06_Parameters` 中配置源文件路径参数与**年份偏移开关（Year Mapping）**，通过 Power Query 自动完成以下 ETL 流水线：

```text
Step 1: 读取文件夹 (/Source_BU, /Source_AC) 中最新工作簿
Step 2: 分别定位 Governance (PD/Rate/Cost) 与 P&L (PD/Rate/Cost/CAPEX%) 工作表
Step 3: 清洗空行、合计行（过滤 Total / Subtotal），规范列标题
Step 4: 对 12 个月度列执行“逆透视其他列 (Unpivot Other Columns)”
Step 5: 解析月度文本 -> 生成标准 Year (2027) 与 MonthNum (1-12)（支持 2026->2027 映射开关）
Step 6: 将 PD、Rate、Cost 按复合主键合并为单行记录，追加 Scenario (BU/AC) 与 View (Governance/P&L)
Step 7: 标准化文本（Trim/Clean/统一大小写），生成复合主键 DimKey
Step 8: 加载至 [05_Input_Data] 生成超级表 tbl_Fact_Data
```

### 2.2 核心表结构设计（Data Schema）

#### A. 标准化事实表：`tbl_Fact_Data`（位于 `05_Input_Data`）
| 字段名 | 数据类型 | 说明与示例 |
| :--- | :--- | :--- |
| `FiscalYear` | 整数 | `2027` |
| `MonthNum` | 整数 | `1` 至 `12` |
| `MonthName` | 文本 | `Jan`, `Feb`, ..., `Dec` |
| `Scenario` | 文本 | `BU` 或 `AC` |
| `View` | 文本 | `Governance` 或 `P&L` |
| `Project` | 文本 | 项目代码/名称（如 `Proj_Alpha`） |
| `ResourceType` | 文本 | `Internal` 或 `External` |
| `Country` | 文本 | 标准国家代码（如 `CH`, `DE`, `IN`, `PL`） |
| `Profile` | 文本 | 资源级别/画像（如 `Senior`, `Regular`, `Junior`） |
| `DimKey` | 文本 | `=ResourceType & "|" & Country & "|" & Profile` |
| `FullKey` | 文本 | `=Project & "|" & ResourceType & "|" & Country & "|" & Profile` |
| `PD_Days` | 数值 | 人天投入量（Person Days） |
| `Unit_Rate` | 数值 | Governance Standard Rate 或 P&L Effective Rate（CHF/PD） |
| `PD_Cost` | 数值 | 原始源表成本（用于与计算引擎 `PD * Rate` 交叉核对） |
| `CAPEX_Pct` | 百分比 | 资本化比例（仅 `P&L` 视角有效，取值 $0\%$ 至 $100\%$） |

#### B. 参数与主数据表（位于 `06_Parameters`）
1. **`tbl_Control`（全局控制参数表，使用命名区域）**：
   * `p_ReportMonth`：当前报告月份（下拉框 `1`–`12`，如 `9` 代表 Sep）
   * `p_View`：当前分析视角（`Governance` / `P&L`）
   * `p_Horizon`：报告周期（`MTD` / `YTD` / `Full Year`）
   * `p_FC_RateMethod`：FC27 费率预测口径开关（`Weighted_Avg` 加权平均 [推荐] / `Simple_Avg` 简单平均）
   * `p_2829_RateBasis`：2028–2029 P&L 费率依据（`BU27_Rate` / `FC27_L3M_Rate` / `Custom_Param`）
2. **`tbl_Dim_Master`（维度映射与校验表）**：维护所有合法的 `Country`、`Profile`、`ResourceType`、`Project` 及标准费率兜底值（Standard Fallback Rate）。
3. **`tbl_Param_2829_Input`（2028–2029 规划输入表）**：
   * 客户输入：2028 年 Governance PD Cost 总额、2029 年 Governance PD Cost 总额。
   * 可调假设：年度费率通胀调整率（默认 $0\%$）、年度默认 CAPEX %（默认继承 BU27 加权值，支持人工覆写）。
4. **`tbl_Param_Mix_Override`（2028–2029 资源结构覆写表）**：
   * 展示从 BU27 自动提取的 `Internal/External Mix`、`Country Mix`、`Profile Mix`。
   * 提供 `Manual Override %`（手工覆写列）及 `Effective Mix %` 列，确保管理层可随时模拟用工策略或离岸比例调整。

---

## 3. 核心计算引擎与 Excel 公式设计

### 3.1 双口径成本计算引擎（`07_Cost_Engine`）
该表基于 `tbl_Fact_Data` 生成动态明细计算或按月聚合，确保 Governance 与 P&L 逻辑完全隔离且可追溯：

1. **Governance 口径成本**：
   $$Cost_{Gov} = PD_{Gov} \times Rate_{Gov\_Std}$$
2. **P&L 口径成本与资本化拆分**：
   $$Cost_{PnL} = PD_{PnL} \times Rate_{PnL\_Eff}$$
   $$Cost_{CAPEX} = Cost_{PnL} \times CAPEX\%$$
   $$Cost_{Expensed} = Cost_{PnL} - Cost_{CAPEX}$$
3. **动态时间窗口标识（支持 MTD / YTD / Full Year 切换）**：
   在计算辅助列中增加 `In_Period_Flag`，根据 `p_Horizon` 与 `p_ReportMonth` 动态返回 `1` 或 `0`：
   ```excel
   =IF(p_Horizon="MTD", --([@MonthNum]=p_ReportMonth),
     IF(p_Horizon="YTD", --([@MonthNum]<=p_ReportMonth),
       1))
   ```
   > **注**：在 `Full Year` 视角下，预算取 1–12 月 `BU`，对比基准取 `FC27`（1 至 `p_ReportMonth` 月取 `AC`，其余月份取 `Forecast`），彻底避免把未发生月份的 `0` 实绩误算为巨额节约。

---

### 3.2 五因素差异归因引擎（`09_Variance_Engine`）—— 核心算法

#### A. 数学模型：严格无残差的连环替代法（Chain Substitution）
为彻底解决五种因素交叉影响导致“重复计算”或“五项之和不等于总差异”的行业难题，模型将每一细分维度组合 $(e, c, p)$（其中 $e \in \{\text{Int, Ext}\}$，$c \in \text{Country}$，$p \in \text{Profile}$）的成本分解为五个层级因子：

$$C = \sum_{e,c,p} \left( V \cdot s_e \cdot s_{c|e} \cdot s_{p|e,c} \cdot R_{e,c,p} \right)$$

其中：
* $V = \sum \text{PD}$：总人天量（Total Volume）
* $s_e = \frac{V_e}{V}$：内部/外部资源占比（Internal/External Mix）
* $s_{c|e} = \frac{V_{e,c}}{V_e}$：在既定内外部资源下的国家分布占比（Conditional Country Mix）
* $s_{p|e,c} = \frac{V_{e,c,p}}{V_{e,c}}$：在既定内外部及国家下的 Profile 分布占比（Conditional Profile Mix）
* $R_{e,c,p} = \frac{C_{e,c,p}}{V_{e,c,p}}$：单位费率（Unit Rate）

通过构建 6 个递进桥接状态（$S_0 \to S_5$），按固定顺序逐项将预算值（$BU$）替换为实际值（$AC$）：

| 桥接状态 / 差异项 | 数学计算公式 | 业务解释 |
| :--- | :--- | :--- |
| **$S_0$（BU27 基准）** | $$S_0 = C^{BU} = \sum_{e,c,p} V_{e,c,p}^{BU} \cdot R_{e,c,p}^{BU}$$ | 所选周期及筛选条件下的预算总成本 |
| **1. PD Volume Impact** | $$\Delta_{Vol} = S_1 - S_0, \quad S_1 = C^{BU} \cdot \frac{V^{AC}}{V^{BU}}$$ | 结构与费率均维持 BU，仅总工作量从 $V^{BU}$ 变为 $V^{AC}$ 的影响 |
| **2. Internal/External Mix** | $$\Delta_{IE} = S_2 - S_1, \quad S_2 = \sum_{e} V_{e}^{AC} \cdot \bar{R}_{e}^{BU}$$ | 仅内外部用工比例变为 AC（各内部/外部池仍按 BU 国家/Profile 结构和费率加权平均 $\bar{R}_e^{BU}$） |
| **3. Country Mix Impact** | $$\Delta_{Cty} = S_3 - S_2, \quad S_3 = \sum_{e,c} V_{e,c}^{AC} \cdot \bar{R}_{e,c}^{BU}$$ | 进一步将国家分布替换为 AC（各国内仍按 BU Profile 结构和费率加权平均 $\bar{R}_{e,c}^{BU}$） |
| **4. Resource Profile Mix** | $$\Delta_{Prof} = S_4 - S_3, \quad S_4 = \sum_{e,c,p} V_{e,c,p}^{AC} \cdot R_{e,c,p}^{BU}$$ | 进一步将各级别 Profile 分布替换为 AC（保留 BU 单位费率 $R_{e,c,p}^{BU}$） |
| **5. Rate Impact** | $$\Delta_{Rate} = S_5 - S_4, \quad S_5 = C^{AC} = \sum_{e,c,p} V_{e,c,p}^{AC} \cdot R_{e,c,p}^{AC}$$ | 所有工作量与结构均为 AC，仅单位费率从 $R^{BU}$ 变为 $R^{AC}$ 的影响 |

**数学恒等勾稽验证**：
$$\Delta_{Vol} + \Delta_{IE} + \Delta_{Cty} + \Delta_{Prof} + \Delta_{Rate} = (S_1 - S_0) + (S_2 - S_1) + (S_3 - S_2) + (S_4 - S_3) + (S_5 - S_4) = S_5 - S_0 = C^{AC} - C^{BU}$$
> **无残差保证**：无论筛选单一项目还是全公司汇总，五项之和**严格等于**总成本差异，差额恒为 `0.00`。

#### B. 异常边界处理（核心防错机制）
在实际业务中，常出现“**预算未安排某国家/某 Profile（$V^{BU}=0$），但实际发生了投入（$V^{AC}>0$）**”的情况，直接相除会产生 `#DIV/0!` 错误。
**引擎内置三级费率兜底逻辑（Hierarchical Fallback）**：
1. 若组合 $(e,c,p)$ 在预算中无 PD，则 `XLOOKUP` 优先抓取 `06_Parameters` 中的标准费率卡片值 `Std_Rate(e,c,p)`；
2. 若标准费率卡片仍缺失，则依次向上继承父级预算加权费率（$\bar{R}_{e,c}^{BU} \to \bar{R}_{e}^{BU} \to \bar{R}^{BU}$）；
3. 同时在 `10_Data_Check` 中自动弹出“新增未预算维度提示”，确保公式永不报错且业务完全透明。

#### C. Excel 实现逻辑（`09_Variance_Engine`）
在 `09_Variance_Engine` 中，先利用 `UNIQUE` 动态生成当前维度下的所有不重复组合列表 `tbl_Bridge_Calc`（字段：`ResourceType`, `Country`, `Profile`），然后逐行计算：
```excel
// 1. 聚合当前筛选条件下的 BU PD、BU Cost、AC PD、AC Cost（基于 SUMIFS）
BU_PD   = SUMIFS(tbl_Cost[PD], tbl_Cost[Scenario],"BU", tbl_Cost[View],p_View, tbl_Cost[In_Period],1, tbl_Cost[DimKey],[@DimKey], ...)
AC_PD   = SUMIFS(tbl_Cost[PD], tbl_Cost[Scenario],"AC", tbl_Cost[View],p_View, tbl_Cost[In_Period],1, tbl_Cost[DimKey],[@DimKey], ...)

// 2. 计算层级预算加权费率（带零值兜底）
Rate_BU_Cell = IF([@BU_PD]>0, [@BU_Cost]/[@BU_PD], XLOOKUP([@DimKey], tbl_RateCard[DimKey], tbl_RateCard[Rate], [@Rate_BU_Cty]))
Rate_BU_Cty  = LET(pd, SUMIFS([BU_PD],[ResourceType],[@ResourceType],[Country],[@Country]),
                   cost, SUMIFS([BU_Cost],[ResourceType],[@ResourceType],[Country],[@Country]),
                   IF(pd>0, cost/pd, [@Rate_BU_IE]))
Rate_BU_IE   = LET(pd, SUMIFS([BU_PD],[ResourceType],[@ResourceType]),
                   cost, SUMIFS([BU_Cost],[ResourceType],[@ResourceType]),
                   IF(pd>0, cost/pd, SUM([BU_Cost])/SUM([BU_PD])))

// 3. 计算各中间桥接状态（行级聚合后求和）
S0_Row = [@BU_Cost]
S1_Row = [@BU_Cost] * (SUM([AC_PD]) / SUM([BU_PD]))
S2_Row = [@AC_PD] * [@Rate_BU_IE]
S3_Row = [@AC_PD] * [@Rate_BU_Cty]
S4_Row = [@AC_PD] * [@Rate_BU_Cell]
S5_Row = [@AC_Cost]
```
> **关于替换顺序的说明**：上述顺序（`Volume -> Int/Ext -> Country -> Profile -> Rate`）最符合 IT 资源配置的层级逻辑（先定总人天，再定自建/外包策略，再定部署国家，最后定人员资历与单价）。若客户财务部要求其他顺序（如先拆 Rate 再拆 Mix），仅需调整 `S1` 至 `S4` 的替换次序即可，引擎框架完全兼容。

---

### 3.3 FC27 滚动预测引擎（`08_Forecast_Engine` — Part A）

#### A. 自动识别最新实绩月（Dynamic Cut-off）
```excel
// 自动检测 AC 中有实际人天投入的最大月份
Auto_Last_AC_Month = MAXIFS(tbl_Fact_Data[MonthNum], tbl_Fact_Data[Scenario], "AC", tbl_Fact_Data[PD_Days], ">0")
```
允许用户在 `06_Parameters` 中手动覆写截止月（例如回溯查看 6 月底时的 FC27 预测状态）。

#### B. 最近三个月（L3M）滚动预测逻辑
设最新实绩截止月为 $M$（如 $M=9$ 代表 9 月），则滚动基准窗口为 $[M_{start}, M]$，其中 $M_{start} = \max(1, M - 2)$，有效月数 $N = M - M_{start} + 1$（完美兼容 1 月、2 月年初不足 3 个月实绩的特殊边界场景）。

对剩余预测月份 $m \in \{M+1, \dots, 12\}$，按 `(View, Project, ResourceType, Country, Profile)` 粒度分别计算：
1. **预测人天（Forecast PD）**：
   $$PD_{FC, m} = \frac{1}{N} \sum_{t=M_{start}}^{M} PD_{AC, t}$$
2. **预测费率（Forecast Rate）**：
   * **加权平均模式（默认推荐）**：
     $$Rate_{FC, m} = \frac{\sum_{t=M_{start}}^{M} Cost_{AC, t}}{\sum_{t=M_{start}}^{M} PD_{AC, t}}$$
     （若该维度 L3M 总人天为 $0$，自动回退至该维度的 BU27 费率）
   * **简单平均模式（按客户开关可选）**：取 L3M 非零月度费率的算术平均。
3. **双口径预测成本（Governance & P&L 独立计算）**：
   * Governance 预测成本：$Cost_{FC, Gov, m} = PD_{FC, Gov, m} \times Rate_{FC, Gov, m}$
   * P&L 预测成本：$Cost_{FC, PnL, m} = PD_{FC, PnL, m} \times Rate_{FC, PnL, m}$
   * P&L 预测资本化成本：$CAPEX_{FC, m} = Cost_{FC, PnL, m} \times CAPEX\%_{L3M\_Weighted}$
4. **FC27 全年汇总**：
   $$FC27_{FY} = \sum_{t=1}^{M} Actual_t + \sum_{m=M+1}^{12} Forecast_m$$

#### C. 关键公式示例（FC27 月度表）
```excel
// 判断当前月 m 取实绩还是预测
=IF(MonthNum <= p_CutoffMonth,
    SUMIFS(tbl_Cost[PD], tbl_Cost[Scenario],"AC", tbl_Cost[MonthNum],MonthNum, tbl_Cost[FullKey],[@FullKey], tbl_Cost[View],[@View]),
    LET(
        StartM, MAX(1, p_CutoffMonth - 2),
        SpanM,  p_CutoffMonth - StartM + 1,
        L3M_PD, SUMIFS(tbl_Cost[PD], tbl_Cost[Scenario],"AC", tbl_Cost[MonthNum],">="&StartM, tbl_Cost[MonthNum],"<="&p_CutoffMonth, tbl_Cost[FullKey],[@FullKey], tbl_Cost[View],[@View]),
        L3M_PD / SpanM
    )
)
```

---

### 3.4 2028–2029 未来年度成本分配引擎（`08_Forecast_Engine` — Part B）

针对客户“仅提供 2028、2029 年 Governance PD Cost 总额，要求自动输出 P&L 成本分配结构”的需求，引擎设计为**透明可调的五步转换链**：

```text
[输入: 2028/2029 Governance PD Cost 总额]
         |
         v  Step 1: 应用有效资源占比 (默认继承 BU27 Mix，支持手工覆写)
            Effective_Mix(e,c,p) = Mix_IE(e) * Mix_Cty|IE(c|e) * Mix_Prof|Cty(p|e,c)
         |
         v  Step 2: 拆分各维度 Governance PD Cost
            Gov_Cost_28(e,c,p) = Total_Gov_Cost_28 * Effective_Mix(e,c,p)
         |
         v  Step 3: 反推未来年度隐含人天 (Implied PD)
            Implied_PD_28(e,c,p) = Gov_Cost_28(e,c,p) / (Gov_Rate_27(e,c,p) * (1 + Inflation_Gov))
         |
         v  Step 4: 转换为 P&L PD Cost (按选定费率基准: BU27 / FC27 L3M / 自定义)
            PnL_Cost_28(e,c,p) = Implied_PD_28(e,c,p) * (PnL_Eff_Rate_Base(e,c,p) * (1 + Inflation_PnL))
         |
         v  Step 5: 拆分 Capitalizable (CAPEX) 与 Expensed (OPEX)
            CAPEX_28 = PnL_Cost_28 * CAPEX%_28
            OPEX_28  = PnL_Cost_28 - CAPEX_28
```

**设计亮点**：
* **解决 Gov-to-P&L 转换黑盒**：不直接把 Governance 成本等同于 P&L 成本，而是通过 `Implied PD` 作为桥梁，严格保留两套费率体系（Standard Rate vs. Effective Rate）的差异。
* **支持战略情景模拟**：在 `06_Parameters` 的 Mix 覆写表中，管理层只需修改例如 `Internal %`（从 $60\%$ 调至 $70\%$）或某个国家的比例，2028–2029 年的 P&L 总额与结构将实时联动更新。

---

## 4. 数据校验与审计体系（`10_Data_Check`）

为防止“垃圾进、垃圾出”，`10_Data_Check` 建立 6 项强制自动化审计规则，并在 `01_Dashboard` 顶部输出全局状态横幅：

| 校验编号 | 校验项目 | 校验逻辑 / 公式规则 | 容差阈值 | 错误级别 |
| :--- | :--- | :--- | :--- | :--- |
| `CHK-01` | **源表总成本勾稽** | `SUM(源表原始Cost) - SUM(Cost_Engine计算Cost)` | $|\Delta| < 0.01$ | 阻断级（红灯） |
| `CHK-02` | **五因素差异勾稽** | `SUM(五项影响因素) - (AC_Total - BU_Total)` | $|\Delta| < 0.01$ | 阻断级（红灯） |
| `CHK-03` | **未映射维度检查** | 扫描 `tbl_Fact_Data` 中未出现在 `tbl_Dim_Master` 的新国家/新 Profile/新项目 | 数量 $= 0$ | 预警级（黄灯） |
| `CHK-04` | **28–29 Mix 归一化检查** | 检查各层级 `Effective Mix %` 之和是否严格等于 $100\%$ | $|\sum - 1| < 0.0001$ | 阻断级（红灯） |
| `CHK-05` | **年份与空值检查** | 检查是否存在非法年份（如未转换的 2026）、负 PD、空 Rate 或超范围 CAPEX%（$<0\%$ 或 $>100\%$） | 数量 $= 0$ | 阻断级（红灯） |
| `CHK-06` | **FC27 全年衔接检查** | `FC27_FY - (YTD_AC + Remaining_FC)` 必须严格相等 | $|\Delta| < 0.01$ | 阻断级（红灯） |

**Dashboard 顶部状态横幅公式**：
```excel
=IF(COUNTIF(tbl_Audit[Status],"FAIL")>0,
    "[!] 数据校验异常 (" & COUNTIF(tbl_Audit[Status],"FAIL") & " 项未通过)，请检查 10_Data_Check",
    IF(COUNTIF(tbl_Audit[Status],"WARN")>0,
       "[i] 数据校验通过，存在 " & COUNTIF(tbl_Audit[Status],"WARN") & " 项新增维度提示",
       "[OK] 所有审计校验通过 (6/6) - 数据可信"))
```

---

## 5. 管理层看板设计（`01_Dashboard`）

看板遵循“**总览指标 -> 差异归因 -> 趋势预测 -> 结构下钻**”的金字塔决策阅读逻辑，适配 16:9 宽屏单页打印/导出 PDF。

### 5.1 布局结构图
```text
+-------------------------------------------------------------------------------+
| [Logo] IT Cost FP&A Executive Dashboard          [状态灯: ALL CHECKS PASSED]   |
| 筛选区: [报告月: Sep] [周期: MTD/YTD/FY] [视角: Gov/P&L] [项目] [国家] [内外部]  |
+-------------------------------------------------------------------------------+
| [KPI 1: BU27 预算] | [KPI 2: AC27/FC27] | [KPI 3: 差异 CHF/%] | [KPI 4: CAPEX%] |
+-------------------------------------------------------------------------------+
|                                        |                                      |
|  [核心图表 A: 五因素差异瀑布图]          |  [核心图表 B: 2027 月度趋势与滚动预测] |
|  BU27 -> Vol -> IE -> Cty -> Prof      |  柱状图: 实绩(深蓝) + 预测(浅灰虚线)  |
|  -> Rate -> AC27/FC27                  |  折线图: BU27 月度预算基准            |
|  (红涨/超支，绿跌/节约)                 |                                      |
+----------------------------------------+--------------------------------------+
| [图表 C: 2027-2029 三年成本规划]        | [图表 D: 成本结构多维拆分]            |
|  Gov Cost vs P&L (CAPEX / Expensed)    |  按 Country / Profile / Int vs Ext   |
|  堆叠柱状图对比                         |  对比 BU27 与 AC27/FC27 占比变化      |
+-------------------------------------------------------------------------------+
```

### 5.2 五因素瀑布图（Waterfall Chart）的工程实现建议
Excel 原生“瀑布图”在配合动态筛选与自定义红绿配色时存在格式易重置的缺陷。**强烈建议采用“辅助数据表 + 堆叠柱形图（Stacked Column）”方案**：
* 在 `09_Variance_Engine` 底部构建 7 行辅助绘图区（`BU27`, `PD Volume`, `Int/Ext Mix`, `Country Mix`, `Profile Mix`, `Rate`, `AC27`），包含 4 个绘图系列：
  1. `Base`（透明占位柱，支撑悬浮块）
  2. `Total`（首尾柱：深蓝色，显示 BU27 与 AC27）
  3. `Unfavorable`（成本增加/超支：砖红色，数值 $>0$）
  4. `Favorable`（成本节约/下降：森林绿，数值 $<0$）
* **优势**：响应切片器/下拉框切换极快、颜色语义永不丢失、数据标签可精确显示 `+CHF 120k` / `-CHF 45k`。

---

## 6. 月度刷新标准操作流程（Monthly Refresh SOP）

模型交付后，财务/业务人员每月仅需 **5–10 分钟**即可完成全套分析更新，**全程无需修改任何公式**：

1. **步骤 1（放入源文件）**：将本月最新的 BU 文件与 AC 文件放入指定的 `/Data/BU/` 与 `/Data/AC/` 文件夹（保持标准命名或替换旧版）。
2. **步骤 2（一键刷新）**：打开 `IT_Cost_FPnA_Model_v1.0.xlsx`，点击顶部菜单栏 **数据 (Data) -> 全部刷新 (Refresh All)**（快捷键 `Ctrl + Alt + F5`）。
3. **步骤 3（检查审计页）**：跳转至 `10_Data_Check`，确认 6 项校验全部显示 `PASS`。若出现 `WARN`（例如本月新增了一个国家或项目），将其添加到 `06_Parameters` 的 `tbl_Dim_Master` 并补充对应标准费率。
4. **步骤 4（更新报告月）**：在 `01_Dashboard` 将 `Reporting Month` 下拉框切换至最新月份（系统同时自动更新 FC27 的 L3M 滚动预测窗口）。
5. **步骤 5（审阅与汇报）**：依次切换 `MTD` / `YTD` / `Full Year` 与 `Governance` / `P&L` 视角审阅差异原因，点击“文件 -> 导出 PDF”即可用于管理层月度经营例会。

---

## 7. 7 天敏捷实施计划与交付风控

客户期望在一周内完成交付，时间窗口极度紧凑。为确保核心计算引擎（P0）的财务严谨性不打折扣，采用“**前置默认值锁定 + 按日里程碑冲刺**”策略。

### 7.1 开发前 5 项必确认事项与默认兜底假设（Day 0 / Day 1 上午锁定）
为防止客户决策延迟阻塞开发，建议在开工前发送确认清单；若客户未能即时答复，则按“**默认兜底规则**”先行开发并参数化：

| 序号 | 需客户确认事项 | 默认兜底实施规则（参数化可改） |
| :--- | :--- | :--- |
| Q1 | 现有 BU/AC 文件为何显示 `Jan 26`？是否为 2027 模板？ | 在 Power Query 中内置“年份映射开关”，默认将 `2026` 映射为 `2027`，正式文件就绪后一键关闭。 |
| Q2 | 五因素差异归因是否有内部既定顺序？ | 默认采用 `Volume -> Int/Ext -> Country -> Profile -> Rate` 连环替代法，确保无残差 100% 勾稽。 |
| Q3 | FC27 滚动均值应用于驱动因素还是总额？Rate 是否加权？ | 默认对 `PD` 取 L3M 算术平均，对 `Rate` 取 L3M 加权平均（$\sum Cost / \sum PD$），并内置开关支持切换简单平均。 |
| Q4 | 2028–2029 年 P&L 费率与 CAPEX % 依据什么？ | 默认继承 BU27 对应维度的有效费率与 CAPEX %，在 `06_Parameters` 提供切换至 FC27 L3M 或手工通胀率的选项。 |
| Q5 | BU27 Mix 是否允许在 2028–2029 年手工调整？ | 默认 100% 继承 BU27 Mix，同时在 `06_Parameters` 预留 `Manual Override %` 列及 100% 校验。 |

### 7.2 7 天开发冲刺排期表

| 日程 | 优先级 | 交付模块 | 核心工作内容 | 当日里程碑验收物 |
| :--- | :--- | :--- | :--- | :--- |
| **Day 1** | P0 | 数据探查与 ETL 搭建 | 确认 Q1–Q5；解剖 `AB_V15_Nenu_BU/AC` 结构；搭建 Power Query 管道输出标准长表 `05_Input_Data` 与主数据 `06_Parameters`。 | 一键刷新成功输出标准化长表，无格式报错。 |
| **Day 2** | P0 | 双口径成本引擎 | 构建 `07_Cost_Engine`，完成 Governance 与 P&L 独立计算、CAPEX/OPEX 拆分及 MTD/YTD/FY 动态窗口标识。 | `07_Cost_Engine` 总额与原 BU/AC 工作簿 100% 勾稽一致。 |
| **Day 3** | P0 | 五因素差异引擎 | 构建 `09_Variance_Engine` 与 `03_Variance_Analysis`，实现 $S_0 \to S_5$ 连环替代算法及零预算维度兜底机制。 | 任意筛选条件下，五因素之和与总差异差额恒等于 `0.00`。 |
| **Day 4** | P0 / P1 | FC27 与 28–29 预测引擎 | 构建 `08_Forecast_Engine` 与 `04_Forecast`，实现 L3M 自动滚动预测及 2028–2029 Mix 分配（含手工覆写）。 | 修改截止月或 Mix 覆写值，FC27 及 28–29 P&L 实时联动。 |
| **Day 5** | P1 | 审计层与规划页 | 构建 `10_Data_Check` 六项校验与 `02_Planning` 预算基准页；完成全表公式防错与性能优化。 | 模拟注入脏数据（新国家/空值），审计页能精准红黄灯报警。 |
| **Day 6** | P1 | 高管看板与瀑布图 | 构建 `01_Dashboard`，配置堆叠柱形瀑布图、月度趋势图、三年对比图、切片器及统一视觉规范。 | 完成 MTD/YTD/FY 及 Gov/P&L 视角无缝动态切换演示。 |
| **Day 7** | P1 / P2 | UAT 验收与交付培训 | 端到端月度刷新压力测试（替换模拟下月 AC 文件）；撰写内置操作指南页；组织客户 UAT 验收与交接培训。 | 交付最终版工作簿 + 1 页《月度刷新 SOP 速查卡》。 |

### 7.3 最终验收标准（UAT Checklist）
1. **准确性**：BU27、AC27 双视角（Governance / P&L）总成本及 CAPEX 金额与源数据 100% 核对一致。
2. **可解释性**：五因素 Variance Bridge 在全公司及单一项目维度下均严格闭合，无 `#DIV/0!`、`#N/A` 或 `#REF!` 错误。
3. **动态性**：替换最新月度源数据并点击 `Refresh All` 后，所有报表、瀑布图与 FC27 预测在 10 秒内自动更新，无需人工调整任何单元格公式。
4. **可扩展性**：源数据新增 1 个项目或 1 个国家时，模型不崩溃且在 `10_Data_Check` 中准确提示维护主数据。