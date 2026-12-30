# IT Cost Planning, Variance Bridge & Forecast Model: Excel Workbook for Budget vs. Actual Analysis, Governance vs. P&L Reconciliation & Multi-Year Planning

Turn fragmented IT budget and actual spreadsheets into a structured, monthly IT cost intelligence model.

**2026 Theseus Workshop product:** This repository is the browser trial and documentation hub for an IT cost planning, budget-vs.-actual analysis, variance bridge, and rolling forecast workbook. Built for IT Finance, FP&A Analysts, IT Controllers, and Portfolio Managers, this Power Query-driven, macro-free Excel workbook compares **Budget (`BU`)** against **Actuals (`AC`)**, isolates the five operational drivers behind cost deviations, generates a rolling **Full-Year Forecast (`FC`)**, and translates multi-year **Governance** cost targets (`FY+1`–`FY+2`) into projected **P&L** structures without manually rebuilding formulas every month.

**Try the workflow:** [Open the interactive browser trial](https://hyvoid.github.io/IT-Cost-Planning/). Explore a representative IT cost planning, five-factor variance bridge, and rolling forecast workflow in your browser with no signup and no installation. This trial demonstrates the analytical logic on sample data and does not include the full Power Query folder consolidation, offline file storage, automated audit trail, or recurring monthly refresh capabilities of the Excel workbook.

**Get the Excel workbook:** [View IT Cost Planning & Forecast Model in the Workshop](https://theseusworkshop.com/l/vjnfi?utm_source=github&utm_medium=repository&utm_campaign=it_cost_planning_2026&utm_content=excel_sales_page). Inspect the complete offline Excel workbook built for permanent financial records, repeated monthly reporting cycles, and audited management reviews (backed by a 30-day, no-questions-asked money-back guarantee).

> **Before you start**
> - **Recommended environment:** Desktop Microsoft Excel with Power Query (`Data -> Refresh All`), Excel Tables, and modern dynamic-array functions (`XLOOKUP`, `SUMIFS`, `FILTER`). No VBA macros or external add-ins are required.
> - **Currency & fiscal-year agnostic:** Scenario labels such as `BU` (Annual Budget), `AC` (Monthly Actuals), `FC` (Full-Year Forecast), and `FY+1` / `FY+2` (Forward Planning Years) adapt to your active fiscal year and reporting currency.
> - **Intended role:** This workbook is a structured analytical layer built around your existing Excel budget and actual files. It is not an ERP, enterprise planning platform, or corporate accounting system (see [Who This Is For & Supported Scenarios](#who-this-is-for--supported-scenarios)).

---

## Browser Trial vs. Excel Workbook at a Glance

The **Browser Trial Experience** (GitHub Pages) is a limited workflow preview designed to help you understand how Governance vs. P&L perspectives, five-factor variance attribution, and rolling forecasts behave before adopting the workbook. It is not a full Excel edition or a replacement for the spreadsheet model. The **Excel Workbook (`.xlsx`)** is the complete offline planning system for recurring monthly close, Power Query ingestion, automated reconciliation checks, and permanent financial archiving.

| Capability / Component | Browser Trial Experience | Excel Workbook (`.xlsx`) |
|---|:---:|:---:|
| **Best For** | Exploring the variance-bridge and forecast logic in a browser | Permanent monthly IT cost planning, offline analysis, and management reporting |
| **Privacy / Offline Use** | Runs in browser (use sample/synthetic data only) | 100% offline on your PC; corporate financial files stay local |
| **Save & Reuse Monthly Cycles** | Session-only browser preview | Unlimited local copies, permanent monthly records, and audit trails |
| **Power Query `BU` & `AC` Folder Consolidation** | — | Included (`Data -> Refresh All` cleans and standardizes wide-format monthly files) |
| **Budget vs. Actual Tracking (`BU` vs. `AC`)** | Representative web preview | Included across projects, countries, resource types, and employee profiles |
| **Governance vs. P&L Perspective & CAPEX/OPEX Split** | Representative web preview | Included (full standard-rate vs. effective-rate calculation engine) |
| **Five-Factor Cost Variance Bridge** | Representative interactive preview | Included (workload, staffing mix, country, profile, and rate reconciled to $< 0.01$) |
| **Rolling 3-Month Full-Year Forecast (`FC`)** | Representative web preview | Included (MTD / YTD / Full Year; Weighted Average or Simple Average rate methods) |
| **Multi-Year Cost Planning (`FY+1`–`FY+2`)** | Representative web preview | Included (`BU`, `FC L3M`, or `Custom` rate bases; normalized mix and implied workload) |
| **6-Check Automated Audit Engine (`10_Data_Check` / `tbl_Audit`)** | — | Included (5 blocking `FAIL` checks + 1 `WARN` dimension check and Dashboard banner) |
| **Access / Commercial Terms** | Free browser preview (no signup, no installation) | One-time purchase in the Workshop (30-day, no-questions-asked money-back guarantee) |
| **License** | Apache 2.0 (repository source & docs) | Commercial workbook terms (see [License](#license)) |

**Next step:** [Try the interactive browser trial](https://hyvoid.github.io/IT-Cost-Planning/) to see the analytical flow, or [view the Excel workbook in the Workshop](https://theseusworkshop.com/l/vjnfi?utm_source=github&utm_medium=repository&utm_campaign=it_cost_planning_2026&utm_content=excel_sales_page) for recurring monthly IT cost control.

---

## What It Helps You Track

*Note: The table below describes the complete capabilities of the Excel workbook. The Browser Trial Experience demonstrates a simplified subset of the variance and forecasting logic on sample data; full source-folder consolidation, local file reuse, and the six-check audit engine require the Excel workbook.*

The workbook is structured around three consecutive monthly FP&A management questions: **explaining current-year cost variance**, **forecasting full-year financial exposure**, and **translating multi-year Governance targets into P&L cost plans**.

| User Question / Business Problem | What the Workbook Handles | Result or Decision Supported |
|---|---|---|
| **How is actual IT spending tracking against annual budget?** | Compares annual **Budget (`BU`)** spending against monthly **Actual (`AC`)** costs across projects, countries, internal/external resource types, and employee profiles. | Granular budget-vs.-actual visibility across `MTD`, `YTD`, and `Full Year` horizons. |
| **Why do operational cost reports differ from accounting P&L figures?** | Separates standard-rate **Governance** costs (`Governance PD` and `Governance Rates`) from effective-rate **P&L** financial costs, including the portion eligible for capitalization (`CAPEX` vs. `OPEX`). | Clean reconciliation between operational resource consumption and reported financial expenditure. |
| **What operational decisions actually drove a budget overrun?** | Runs a sequential **Five-Factor Cost Variance Bridge** isolating total workload (`PD`), internal/external staffing mix, country allocation, resource seniority/profile, and unit-rate changes. | Fully reconciled variance attribution (checked to $< 0.01$ in reporting currency) showing which sourcing, location, or rate levers to adjust. |
| **What is our realistic full-year financial exposure?** | Combines completed `YTD` actual spending with a rolling three-month (`L3M`) forecast for remaining months (`Weighted Average` or `Simple Average` rate methods). | Updated **Full-Year Forecast (`FC`)** synced automatically to the active reporting cutoff month. |
| **How do annual Governance targets translate into multi-year (`FY+1`–`FY+2`) P&L budgets?** | Applies adjustable resource allocation mixes, implied workload, configurable rate bases (`BU`, `FC L3M`, or `Custom Parameters`), and capitalization policies. | Transparent two-year forward IT cost plans with enforced $100\%$ hierarchy mix normalization. |
| **Can we trust the numbers before presenting to management?** | Executes six mandatory validation rules (`CHK-01` through `CHK-06`) across source totals, variance bridges, unmapped master data, mix percentages, data integrity, and forecast tie-outs. | Consolidated **Dashboard Audit Status Banner** (`OK`, `WARN`, or blocking `FAIL`) before executive distribution. |

---

## Quick Start Workflow

*Browser Trial vs. Excel Workbook: You can preview the concepts behind Steps 1 and 3 (adjusting planning parameters, switching Governance vs. P&L views, and observing how variance and forecast outputs respond) in the [interactive browser trial](https://hyvoid.github.io/IT-Cost-Planning/). Loading real `BU` and `AC` source folders via Power Query (Step 2), verifying `10_Data_Check` audit controls, and running recurring monthly refreshes (Step 4) take place in the Excel workbook.*

The Excel workbook follows a repeatable monthly operating cycle. Once your source folders and planning assumptions are configured, routine updates require no manual formula maintenance.

1. **Configure the planning parameters.**  
   Open the `Parameters` section to establish the active reporting context and forward-looking assumptions:
   - **Reporting month:** January–December (active close cutoff).
   - **Reporting perspective:** `Governance` or `P&L`.
   - **Reporting horizon:** `MTD`, `YTD`, or `Full Year`.
   - **Forecast rate method:** `Weighted Average` or `Simple Average`.
   - **Forward-year (`FY+1`–`FY+2`) rate basis:** `Current-Year Budget (BU)`, `Rolling Forecast (FC L3M)`, or `Custom Parameters`.

2. **Load your existing budget and actual files.**  
   Place the latest `BU` (Budget) and `AC` (Actual) workbooks into their designated local source folders. Power Query retrieves, cleans, standardizes, and consolidates the source data, converting existing monthly wide-format reports into a consistent analytical table structure. No manual restructuring of monthly columns or rebuilding of calculation formulas is required.

3. **Review the financial results.**  
   Open the `Dashboard` to review budget performance, actual spending, rolling forecast exposure, and five-factor cost deviations. Switch between `Governance` and `P&L` perspectives—or toggle between `MTD`, `YTD`, and `Full Year` views—and all cost calculations, variance bridges, and forecast outputs update automatically.

4. **Refresh the model every month.**  
   When the next reporting cycle arrives, replace or add the latest source workbooks and select **Data -> Refresh All**. Review the automated validation banner and `10_Data_Check` results before using the figures in management reporting; any newly introduced projects, countries, or resource profiles are flagged automatically for master-data review. Then advance the reporting month to roll the forecast window forward.

*Configure the assumptions once. Load the existing data. Review the financial drivers. Refresh when the next reporting cycle arrives.*

---

## The Business Logic & Methodology

> **Core Principle:** IT cost should be explained by the resources consumed, the way those resources are structured, and the rates applied to them—not merely by the arithmetic gap between two summary totals.

Traditional IT cost reporting often stops at comparing total budget against total actuals. That tells leadership whether spending is above or below plan, but it leaves the underlying operational decisions hidden. This workbook shifts IT cost reporting from static tallying to a repeatable monthly reasoning framework.

### The Industry Logic Behind IT Cost Variance & Forecasting (and 4 Costly Blind Spots)

#### 1. The "Headline Overrun" Blind Spot (Unexplained Total Variance)
- **What happens in practice:** Suppose an illustrative IT budget shows **$\$10.0$ million** in planned costs, while actual spending reaches **$\$11.0$ million**. Management sees a **$\$1.0$ million** overrun, but cannot tell whether it came from additional project workload, a higher share of external contractors, more expensive delivery countries, senior staffing shifts, or unit-rate increases.
- **Why the common approach fails:** Analyzing each cost driver independently produces misleading explanations because these factors interact—the same cost movement gets double-counted across disconnected ad-hoc tabs.
- **The consequence:** Management reviews stall in debates over numbers rather than actionable decisions on staffing mix, location strategy, or rate governance.
- **How this workbook handles it:** The Variance Engine decomposes deviations in the operational sequence in which IT resource decisions are commonly made: total workload (`PD`) -> internal/external staffing mix -> country allocation -> resource seniority/profile -> unit rates. Instead of reporting an unexplained $\$1.0$ million overrun, the five factors reconcile to the exact total (verified to $< 0.01$ by `CHK-02`):
  - Additional workload (`PD` volume): **$\$350\text{k}$**
  - Internal/external staffing mix changes: **$\$250\text{k}$**
  - Country allocation shifts: **$\$150\text{k}$**
  - Resource profile/seniority changes: **$\$100\text{k}$**
  - Unit-rate changes: **$\$150\text{k}$**
  - **Total reconciled variance: $\$1,000\text{k}$** *(illustrative example in reporting currency)*

#### 2. The "Interchangeable Perspective" Blind Spot (Mixing Governance & P&L)
- **What happens in practice:** Delivery leaders plan capacity using standard internal **Governance** rates, while Finance tracks effective **P&L** rates and splits capitalizable investment (`CAPEX`) from operating expense (`OPEX`).
- **Why the common approach fails:** Treating Governance and P&L as interchangeable—or multiplying Governance costs by a single flat ratio—breaks the link between operational consumption, actual effective rates, and capitalization eligibility.
- **The consequence:** Planning assumptions in one view get mistaken for accounting outcomes in the other, creating reconciliation gaps at monthly close.
- **How this workbook handles it:** Governance and P&L are maintained as distinct, switchable calculation perspectives inside the same Cost Engine, preserving each perspective's own rates, person-days, and `CAPEX` / `OPEX` treatment.

#### 3. The "Zero-Cost Future" & Stale-Average Blind Spot (Weak Year-End Outlooks)
- **What happens in practice:** Mid-year reports compare `YTD` actuals against full-year budgets, or project remaining months using manually edited averages left over from prior quarters.
- **Why the common approach fails:** Treating uncompleted periods as zero—or relying on unmaintained static assumptions—disconnects the full-year outlook from recent staffing and rate run rates.
- **The consequence:** Year-end budget overruns or under-spends surface too late in the fiscal year for leadership to reallocate capacity.
- **How this workbook handles it:** The Rolling Forecast Engine separates completed actuals from projected remaining months, applying a trailing three-month (`L3M`) run rate (`Weighted Average` or `Simple Average`) and verifying that Full-Year `FC` equals `YTD Actual + Remaining Forecast` (`CHK-06`).

#### 4. The "Silent Drift" Blind Spot (Unmapped Dimensions & Unlinked Multi-Year Targets)
- **What happens in practice:** Midway through the year, new projects, delivery countries, or resource profiles appear in monthly exports, or prior-year records slip into current-year files. Meanwhile, forward-year (`FY+1`–`FY+2`) P&L plans are extrapolated with flat percentages rather than underlying resource mix.
- **Why the common approach fails:** Standard lookup spreadsheets silently drop unmapped rows or allocate multi-year totals across mix percentages that no longer sum to $100\%$, without raising visible spreadsheet errors.
- **The consequence:** Executive summaries quietly understate spend or break the economic link between Governance capacity targets and P&L financial costs.
- **How this workbook handles it:** Six mandatory audit checks (`CHK-01` through `CHK-06`) surface blocking reconciliation errors and unmapped dimensions before reporting, while multi-year planning translates Governance targets into P&L using adjustable, normalized resource mixes (`CHK-04`), implied workload, effective rates, and capitalization assumptions.

### Why Understanding IT Cost Drivers Is Easy — But Applying It Manually Breaks Down

Conceptually, comparing budget to actuals, splitting `CAPEX`, and projecting remaining months sounds straightforward. In recurring monthly IT finance cycles, however, several moving parts interact simultaneously and break fragile DIY spreadsheets:

| Interacting Factor | What Goes Wrong in a Manual / DIY Spreadsheet | How This Workbook Handles It |
|---|---|---|
| **Wide-format monthly `BU` & `AC` exports** | Finance teams manually copy-paste monthly columns, realign headers, and patch broken cell references every close cycle. | Power Query ingests designated source folders and restructures wide-format files into a standardized analytical model via `Data -> Refresh All`. |
| **Five interacting variance drivers** | Ad-hoc variance tabs either leave an unexplained residual or double-count overlapping workload, mix, and rate shifts. | Sequential five-factor attribution reconciles workload, staffing mix, country, profile, and rate impacts directly to $\text{AC} - \text{BU}$, enforced by `CHK-02`. |
| **Dual financial views (Governance vs. P&L)** | Teams maintain separate workbooks for standard-rate operational tracking and effective-rate P&L/CAPEX reporting, causing version drift. | A single Cost Engine calculates both perspectives from the same standardized data source, switchable from `Parameters` and the `Dashboard`. |
| **Rolling cutoff month & remaining periods** | Hard-coded month formulas must be edited manually every month to shift actuals vs. forecast columns. | Updating the active reporting month dynamically shifts the `YTD` actual cutoff and trailing three-month `FC` window, audited by `CHK-06`. |
| **Multi-year Governance-to-P&L translation** | Applying flat percentage uplifts to `FY+1`–`FY+2` targets ignores how changes in delivery mix, rates, and capitalization alter P&L impact. | Editable resource mix, implied workload, configurable rate bases (`BU`, `FC L3M`, `Custom`), and capitalization rules link Governance targets to P&L, checked by `CHK-04`. |
| **Master-data drift & dirty source rows** | New projects, negative person-days, blank rates, or stray prior-year rows silently distort pivot tables and roll-ups. | `10_Data_Check` (`tbl_Audit`) runs six automated checks (`CHK-01`–`CHK-06`) and posts blocking `FAIL` or `WARN` alerts directly on the `Dashboard`. |

### Fragmented DIY Spreadsheets vs. This Workbook

| Real-World Challenge | Common DIY / Manual Approach | How This Workbook Handles It |
|---|---|---|
| **Fragmented `BU` and `AC` workbooks** | Budget and actual files remain scattered across separate files and inconsistent monthly column structures. | Power Query consolidates and standardizes source workbooks into one consistent analytical foundation. |
| **Governance and P&L inconsistencies** | Standard rates, effective rates, and capitalization assumptions become mixed or difficult to reconcile. | Separate calculation perspectives preserve the distinction between operational cost and financial P&L / `CAPEX` cost. |
| **Unexplained budget deviations** | Management sees total overspending but cannot identify its underlying operational causes. | Five-factor variance analysis isolates workload, staffing mix, country mix, profile mix, and rate impacts with zero unexplained residual. |
| **Unreliable year-end forecasts** | Forecasts depend on manually maintained assumptions or outdated monthly averages. | Rolling three-month forecasts automatically combine completed `YTD` actuals with projected remaining months. |
| **Weak multi-year planning (`FY+1`–`FY+2`)** | Annual Governance targets cannot be translated transparently into P&L cost structures. | Adjustable resource mix, implied workload, effective rates, and capitalization policies form a traceable multi-year planning framework. |
| **Hidden data-quality problems** | Unmapped dimensions, invalid records, and reconciliation gaps go unnoticed until executive review. | Automated audit rules (`CHK-01`–`CHK-06`) and a `Dashboard` status banner surface exceptions before reporting. |

---

## Who This Is For & Supported Scenarios

### Intended Users
- **IT Finance and FP&A Analysts** responsible for annual IT budget planning, monthly close reporting, and rolling full-year forecasts.
- **IT Controllers** who reconcile operational resource consumption, standard-rate Governance costs, effective-rate financial costs, and `CAPEX` / `OPEX` allocations.
- **IT Portfolio and Resource Managers** seeking clear visibility into project workload, internal vs. external staffing mix, delivery country allocation, and resource seniority.
- **Finance Business Partners** who explain budget deviations to technology leadership and translate operational staffing decisions into P&L implications.
- **Management Teams** accountable for IT cost governance and multi-year resource allocation decisions.

### Best-Fit Scenarios
- Organizations where IT budget and actual financial data are distributed across multiple Excel workbooks and recurring monthly analysis currently relies on manual consolidation.
- Teams looking for a consistent, auditable monthly FP&A workflow that requires no VBA programming or advanced spreadsheet engineering for routine refreshes.

### Out of Scope & Honest Boundaries
- **Not an ERP or accounting system:** This model is not designed to replace an ERP, enterprise EPM/FP&A platform, multi-department approval workflow, or corporate general ledger. It acts as a structured analytical layer built around existing financial exports.
- **Master-data and policy governance remain under user control:** When new projects, countries, resource types, or profiles enter your source files, `CHK-03` flags them as warnings; users remain responsible for adding them to master data, setting fallback standard rates, and approving capitalization or forward-year mix assumptions.
- **Desktop Excel for full automation:** While the browser trial lets you explore the analytical logic with no installation, Power Query folder refresh (`Data -> Refresh All`), local file persistence, and full audit workflows require desktop Microsoft Excel.

---

## Technical Details

<details>
<summary>Expand Technical Reference: Architecture Overview, Core Calculation Logic, Validation Rules (CHK-01 to CHK-06) & Audit Banner Formula</summary>

### Model Architecture & Data Flow
The workbook strictly separates raw inputs, configuration parameters, calculation engines, and management reporting—using standard Excel Tables, Power Query, and dynamic formulas with no VBA macros:

1. **Source Folder Layer:** Existing wide-format monthly `BU` (Budget) and `AC` (Actual) workbooks placed into designated local source folders.
2. **Power Query ETL Layer:** Retrieves, cleans, normalizes into a long analytical structure (Year, Month, Scenario, View, Project, Country, Profile, Resource Type, `PD`, Rate, Cost), and refreshes on `Data -> Refresh All`.
3. **Parameters & Master Data:** Central control settings (active reporting month, `Governance` / `P&L` perspective, `MTD` / `YTD` / `Full Year` horizon, forecast rate method, forward-year rate basis, editable allocation mixes) plus dimension master tables and fallback standard rates.
4. **Calculation Engines (`Cost Engine`, `Variance Engine`, `Forecast Engine`):**
   - Computes standard-rate Governance costs, effective-rate P&L costs, and `CAPEX` / `OPEX` splits.
   - Executes the sequential five-factor variance bridge across workload, staffing mix, country mix, profile mix, and rate impacts.
   - Generates rolling trailing-three-month (`L3M`) full-year forecasts and translates multi-year (`FY+1`–`FY+2`) Governance targets into P&L allocations via normalized resource mixes and implied workload.
5. **Audit & Reporting Layer (`10_Data_Check` / `tbl_Audit` / `Dashboard`):** Runs six mandatory reconciliation and data-integrity checks and displays a consolidated status banner on the executive `Dashboard`.

*Note on the Browser Trial:* The GitHub Pages experience implements a lightweight client-side demonstration of the analytical concepts using synthetic sample data; it is technically separate from the Excel Power Query ETL pipeline and `tbl_Audit` validation engine.

### Core Calculation Scope
- **Variance Bridge Attribution:** Uses a fixed-sequence stepwise substitution method so that all five operational drivers reconcile cleanly to total variance:
  $$\text{Total Variance} = \text{AC} - \text{BU} = \Delta_{\text{Workload (PD)}} + \Delta_{\text{Staffing Mix}} + \Delta_{\text{Country Mix}} + \Delta_{\text{Profile Mix}} + \Delta_{\text{Unit Rate}}$$
- **Rolling 3-Month Forecast (`L3M`):** Projects uncompleted months from the trailing three actual months relative to the selected reporting cutoff:
  $$\text{Forecast}_m = \frac{\text{Actual}_{m-1} + \text{Actual}_{m-2} + \text{Actual}_{m-3}}{3}$$
- **Weighted Average Forecast Rate Option:** Prevents distortion from low-volume months when projecting rates:
  $$\text{Weighted Average Rate} = \frac{\sum \text{Cost}}{\sum \text{PD}}$$
- **CAPEX / OPEX Split (P&L Perspective):** Separates financial P&L spend into capitalizable and expensed components using configured capitalization percentages:
  $$\text{Capitalizable Cost} = \text{P\&L Cost} \times \text{CAPEX}\%, \qquad \text{Expensed Cost} = \text{P\&L Cost} - \text{Capitalizable Cost}$$

### Validation Rules (`CHK-01` – `CHK-06`)
The Excel workbook enforces six mandatory automated checks designed to catch source-data discrepancies, calculation residuals, unmapped master-data dimensions, invalid planning assumptions, and forecast reconciliation failures before management reporting.

| Check ID | Validation Area | Rule | Threshold | Error Behavior |
|---|---|---|---|---|
| **CHK-01** | Source Cost Reconciliation | Compare original source cost totals against calculated Cost Engine totals | Absolute difference $< 0.01$ (reporting currency) | `FAIL` — blocking error |
| **CHK-02** | Five-Factor Bridge Reconciliation | Compare the sum of five variance impacts against `AC` total minus `BU` total | Absolute difference $< 0.01$ (reporting currency) | `FAIL` — blocking error |
| **CHK-03** | Unmapped Dimensions | Detect new countries, profiles, projects, or other dimensions missing from master data | Unmapped count $= 0$ | `WARN` — master-data review required |
| **CHK-04** | Multi-Year Mix Normalization | Verify effective mix percentages at each hierarchy level for forward planning years (`FY+1`–`FY+2`) | Absolute difference from $100\%$ $< 0.0001$ | `FAIL` — blocking error |
| **CHK-05** | Year and Data Integrity | Detect invalid fiscal years, negative `PD`, blank rates, and `CAPEX` percentages outside permitted range | No invalid records | `FAIL` — blocking error |
| **CHK-06** | Full-Year Forecast Reconciliation | Compare Full-Year `FC` against `YTD` actual plus remaining forecast | Absolute difference $< 0.01$ (reporting currency) | `FAIL` — blocking error |

#### Validation Details
- **CHK-01 — Source Cost Reconciliation:** Compares original source cost totals with calculated Cost Engine totals to confirm that Power Query ETL and cost calculations introduced no unexplained differences.
- **CHK-02 — Five-Factor Bridge Reconciliation:** Verifies that the sum of the five variance impacts equals the exact difference between `AC` and `BU`. Any residual flags a calculation or aggregation discrepancy.
- **CHK-03 — Unmapped Dimensions:** Flags newly introduced projects, countries, profiles, or resource types missing from master data so users can register them and assign applicable standard fallback rates.
- **CHK-04 — Multi-Year Mix Normalization:** Ensures effective mix percentages sum to $100\%$ at each hierarchy level so forward-year planning allocates neither more nor less than the target planning total.
- **CHK-05 — Year and Data Integrity:** Scans source records for:
  - Unexpected fiscal years (including unconverted prior-year records that do not match the active fiscal year).
  - Negative person-day (`PD`) values.
  - Blank or missing unit rates.
  - `CAPEX` percentages below $0\%$ or above $100\%$.
- **CHK-06 — Full-Year Forecast Reconciliation:** Confirms that the Full-Year Forecast (`FC`) equals the sum of actual costs through the reporting cutoff month plus projected forecast costs for the remaining months.

### Global Audit Status Formula
The `Dashboard` displays a consolidated status banner driven by `tbl_Audit` in `10_Data_Check`:

```excel
=IF(COUNTIF(tbl_Audit[Status],"FAIL")>0,
    "[!] Data validation failed (" &
    COUNTIF(tbl_Audit[Status],"FAIL") &
    " issue(s)). Review 10_Data_Check.",
    IF(COUNTIF(tbl_Audit[Status],"WARN")>0,
       "[i] Validation passed with " &
       COUNTIF(tbl_Audit[Status],"WARN") &
       " dimension warning(s).",
       "[OK] All audit checks passed (6/6) - Data verified"))
```

A `FAIL` status signals a blocking issue that must be resolved before relying on the affected outputs. A `WARN` status indicates that all blocking checks passed, but newly detected dimensions require a master-data review.

</details>

---

## Questions, Feedback & Ongoing Product Updates

This model is maintained and refined through practical IT finance use and user feedback. You can ask questions, suggest workflow improvements, report reproducible bugs, or follow product updates through the routes below:

- **Questions & workflow fit:** [Ask a question](https://github.com/HyVoid/business-decision-toolbox/discussions/categories/questions)
- **Ideas & improvements:** [Suggest an improvement](https://github.com/HyVoid/business-decision-toolbox/discussions/categories/ideas)
- **Report a bug or issue:** [Open the product issue form](https://github.com/HyVoid/IT-Cost-Planning/issues/new/choose)
- **Product updates & changelog:** [Follow product updates](https://github.com/HyVoid/business-decision-toolbox/discussions/categories/product-updates)

*Privacy reminder: Share anonymized or synthetic sample data only. Do not upload real corporate IT budgets, ERP or accounting exports, employee names, payroll or contractor rates, internal project codes, or confidential CAPEX/OPEX schedules.*

---

## About Theseus Workshop

**Practical Tools for Clearer Business Decisions.**

Theseus Workshop turns recurring operational and industry logic into editable, unlocked Excel workbooks and operational guides. We build focused spreadsheet systems for teams and independent operators who need traceable calculations in familiar tools.

- **Get this workbook:** [View IT Cost Planning & Forecast Model in the Workshop](https://theseusworkshop.com/l/vjnfi?utm_source=github&utm_medium=repository&utm_campaign=it_cost_planning_2026&utm_content=excel_sales_page)
- **Explore all nine domains on GitHub:** [Business Decision Toolbox](https://github.com/HyVoid/business-decision-toolbox)
- **Publisher standards and background:** [About Theseus Workshop](https://github.com/HyVoid/HyVoid)

### Companion Tools

- **[3-Statement Financial Forecast Model](https://github.com/HyVoid/3-statement-financial-model-excel)** — Connects sales pipelines, delivery FTE capacity, operating costs, working capital, and debt schedules into a unified three-statement financial forecast.
- **[Multi-Entity Expense Allocation](https://github.com/HyVoid/multi-entity-expense-allocation)** — Distributes shared supplier invoices and overhead expenses across multiple legal entities and operating assets using configurable allocation rules.
- **[16-Week Rolling Cash Flow Forecast](https://github.com/HyVoid/rolling-cashflow-forecast)** — Tracks near-term working-capital liquidity, open purchase orders, and weekly cash shortfalls alongside annual budget and forecast cycles.

---

## License

The source code, browser trial experience, and documentation in this repository are licensed under the **Apache License 2.0**. You may use, modify, and distribute these repository files in accordance with the terms of the Apache License 2.0 (see the [LICENSE](./LICENSE) file for the full license text).

The commercial Excel workbook (`.xlsx`) distributed through [Theseus Workshop](https://theseusworkshop.com/l/vjnfi?utm_source=github&utm_medium=repository&utm_campaign=it_cost_planning_2026&utm_content=excel_sales_page) is governed by its Workshop commercial purchase terms and includes a 30-day, no-questions-asked money-back guarantee.

---

## Keep Thinking with Theseus Workshop

Every repository in Theseus Workshop documents the logic behind a recurring operational decision. Pick up where it helps most:

1. **Put this method to work:** [View IT Cost Planning & Forecast Model in the Workshop](https://theseusworkshop.com/l/vjnfi?utm_source=github&utm_medium=repository&utm_campaign=it_cost_planning_2026&utm_content=excel_sales_page) to inspect the offline Excel workbook with Power Query consolidation, five-factor variance bridging, rolling forecasts, and automated audit checks.
2. **Read the logic behind the numbers:** [Explore the Journal](https://blog.theseusworkshop.com/) for operational guides on calculation rules, assumptions, and decision trade-offs.
3. **Look through other operational domains:** [Browse the Workshop](https://theseusworkshop.com/) to inspect editable workbooks and free starter sheets across nine domains. Buying is optional.
4. **Follow for the long term:** [Subscribe by email](https://theseusworkshop.com/subscribe) or follow the [RSS feed](https://blog.theseusworkshop.com/feed.xml) for quiet notes on new operational guides, free starter sheets, and domain workbooks.

---

**Theseus Workshop**  
*Stay Curious. Choose Thoughtfully. Deliver Reliably.*

Build the judgment everyday work rarely teaches.  
**Keep thinking with Theseus Workshop.**
