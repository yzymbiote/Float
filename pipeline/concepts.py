"""Which reported line items Float needs, and the tags companies use for them, in order of preference.

Companies tag the same idea differently, so each measure has fallbacks. A fallback that is broader than
the measure (e.g. payables *and accrued liabilities*) is marked, and the site shows that mark.
Tag names are US GAAP taxonomy names as they appear in SEC company facts; verified against live data with
`python -m pipeline concepts-report` (see DECISIONS.md).
"""

# measure -> list of (taxonomy, tag, note); note None = exact match for the measure
MEASURES = {
    "payables": [
        ("us-gaap", "AccountsPayableCurrent", None),
        ("us-gaap", "AccountsPayableTradeCurrent", None),
        ("us-gaap", "AccountsPayableCurrentAndNoncurrent", None),
        ("us-gaap", "AccountsPayableAndAccruedLiabilitiesCurrent", "includes accrued liabilities"),
    ],
    "cost_of_sales": [
        ("us-gaap", "CostOfGoodsAndServicesSold", None),
        ("us-gaap", "CostOfRevenue", None),
        ("us-gaap", "CostOfGoodsSold", None),
        ("us-gaap", "CostOfGoodsAndServiceExcludingDepreciationDepletionAndAmortization", "excludes depreciation"),
        ("us-gaap", "CostOfServices", "services only"),
        # last resort for companies that only tag cost of sales split by product/service (left out of SEC's company
        # facts): total operating costs. Broader, so days to pay comes out lower, never higher.
        ("us-gaap", "CostsAndExpenses", "total operating costs, not just cost of sales"),
        ("us-gaap", "OperatingCostsAndExpenses", "total operating costs, not just cost of sales"),
    ],
    "revenue": [
        ("us-gaap", "RevenueFromContractWithCustomerExcludingAssessedTax", None),
        ("us-gaap", "Revenues", None),
        ("us-gaap", "SalesRevenueNet", None),
        ("us-gaap", "RevenueFromContractWithCustomerIncludingAssessedTax", None),
    ],
    "receivables": [
        ("us-gaap", "AccountsReceivableNetCurrent", None),
        ("us-gaap", "ReceivablesNetCurrent", None),
    ],
    "inventory": [
        ("us-gaap", "InventoryNet", None),
    ],
    # Supplier finance programs (ASU 2022-04): obligation outstanding at period end
    "scf_obligation": [
        ("us-gaap", "SupplierFinanceProgramObligation", None),
        ("us-gaap", "SupplierFinanceProgramObligationCurrent", "current part only"),
    ],
}
# flows cover a period (a fiscal year); the rest are balances at a date
FLOWS = {"cost_of_sales", "revenue"}
# a cost-of-sales figure must be this share of revenue to be believed (some companies tag a small, unrelated
# amount with the main cost-of-sales tag); otherwise the next tag is tried
COST_SHARE_OF_REVENUE = (0.2, 1.5)
# any tag matching this is kept too, so new or company-specific supplier finance tags are not missed
SCF_PATTERN = "SupplierFinance"
