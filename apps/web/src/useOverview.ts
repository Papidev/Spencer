import { computed, ref } from "vue";
import { useSpending } from "./store";
import { dateLabel, money } from "./api";

export const useOverview = () => {
  const { state, purchases } = useSpending();
  const period = ref("all");
  const months = computed(() =>
    [
      ...new Set(
        state.value.receipts
          .filter((receipt) => receipt.status === "imported")
          .map((receipt) => receipt.date!.slice(0, 7)),
      ),
    ]
      .sort()
      .reverse(),
  );
  const selectedMonth = ref("");
  const receipts = computed(() =>
    state.value.receipts.filter(
      (receipt) =>
        receipt.status === "imported" &&
        (period.value === "all" || receipt.date?.startsWith(period.value)),
    ),
  );
  const lines = computed(() =>
    purchases.value.filter((purchase) =>
      receipts.value.some((receipt) => receipt.id === purchase.receipt_id),
    ),
  );
  const paid = computed(() =>
    receipts.value.reduce((sum, receipt) => sum + receipt.paid_cents, 0),
  );
  const topProducts = computed(() => {
    const grouped = new Map<
      number,
      {
        id: number;
        name: string;
        category: string;
        amount: number;
        visits: Set<number>;
      }
    >();
    for (const line of lines.value) {
      if (!grouped.has(line.product.id))
        grouped.set(line.product.id, {
          id: line.product.id,
          name: line.product.name,
          category:
            state.value.categories.find(
              (category) => category.id === line.product.category_id,
            )?.name ?? "Non categorizzato",
          amount: 0,
          visits: new Set(),
        });
      const product = grouped.get(line.product.id)!;
      product.amount += line.gross_cents - line.discount_cents;
      product.visits.add(line.receipt_id);
    }
    return [...grouped.values()].sort((a, b) => b.amount - a.amount);
  });
  const categories = computed(() => {
    const grouped = new Map<string, number>();
    for (const line of lines.value) {
      const category =
        state.value.categories.find(
          (category) => category.id === line.product.category_id,
        )?.name ?? "Non categorizzato";
      grouped.set(
        category,
        (grouped.get(category) ?? 0) + line.gross_cents - line.discount_cents,
      );
    }
    return [...grouped].sort((a, b) => b[1] - a[1]);
  });
  const monthlyOption = computed(() => {
    const monthly = new Map<string, number>();
    for (const receipt of receipts.value) {
      const month = receipt.date!.slice(0, 7);
      monthly.set(month, (monthly.get(month) ?? 0) + receipt.paid_cents);
    }
    const entries = [...monthly].sort(([a], [b]) => a.localeCompare(b));
    return {
      animationDuration: 400,
      textStyle: { fontFamily: "inherit", color: "#7e8982" },
      tooltip: {
        trigger: "axis",
        valueFormatter: (value: unknown) => money(Number(value) * 100),
      },
      grid: { left: 54, right: 22, top: 18, bottom: 40 },
      xAxis: {
        type: "category",
        data: entries.map(([month]) =>
          new Intl.DateTimeFormat("it-IT", {
            month: "short",
            year: "2-digit",
          }).format(new Date(`${month}-01T12:00:00`)),
        ),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { margin: 16 },
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: "#edf0eb", type: "dashed" } },
        axisLabel: { formatter: "{value} €" },
      },
      series: [
        {
          name: "Esborso",
          type: "bar",
          barMaxWidth: 42,
          itemStyle: { color: "#29634f", borderRadius: [5, 5, 0, 0] },
          cursor: "pointer",
          data: entries.map(([month, value]) => ({ value: value / 100, month })),
        },
      ],
    };
  });
  const receiptsOption = computed(() => {
    const list = state.value.receipts
      .filter(
        (r) => r.status === "imported" && r.date?.startsWith(selectedMonth.value),
      )
      .sort((a, b) => a.date!.localeCompare(b.date!));
    return {
      animationDuration: 400,
      textStyle: { fontFamily: "inherit", color: "#7e8982" },
      tooltip: {
        trigger: "axis",
        valueFormatter: (value: unknown) => money(Number(value) * 100),
      },
      grid: { left: 54, right: 22, top: 18, bottom: 40 },
      xAxis: {
        type: "category",
        data: list.map((r) => dateLabel(r.date)),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { margin: 16 },
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: "#edf0eb", type: "dashed" } },
        axisLabel: { formatter: "{value} €" },
      },
      series: [
        {
          name: "Spesa",
          type: "bar",
          barMaxWidth: 42,
          itemStyle: { color: "#4f9a7e", borderRadius: [5, 5, 0, 0] },
          data: list.map((r) => r.paid_cents / 100),
        },
      ],
    };
  });
  const axes = (labels: string[]) => ({
    animationDuration: 400,
    textStyle: { fontFamily: "inherit", color: "#7e8982" },
    tooltip: {
      trigger: "axis",
      valueFormatter: (value: unknown) => money(Number(value) * 100),
    },
    grid: { left: 54, right: 22, top: 18, bottom: 40 },
    xAxis: {
      type: "category",
      data: labels,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { margin: 16 },
    },
    yAxis: {
      type: "value",
      splitLine: { lineStyle: { color: "#edf0eb", type: "dashed" } },
      axisLabel: { formatter: "{value} €" },
    },
  });
  const sortedReceipts = computed(() =>
    [...receipts.value].sort((a, b) => a.date!.localeCompare(b.date!)),
  );
  const net = (line: { gross_cents: number; discount_cents: number }) =>
    (line.gross_cents - line.discount_cents) / 100;
  const categoryName = (id: number | null) =>
    state.value.categories.find((category) => category.id === id)?.name ??
    "Non categorizzato";
  // Stacked bar: one column per receipt, one segment per category.
  const receiptCategoriesOption = computed(() => {
    const byReceipt = new Map<number, Map<string, number>>();
    for (const line of lines.value) {
      const category = categoryName(line.product.category_id);
      const row = byReceipt.get(line.receipt_id) ?? new Map<string, number>();
      row.set(category, (row.get(category) ?? 0) + net(line));
      byReceipt.set(line.receipt_id, row);
    }
    return {
      ...axes(sortedReceipts.value.map((r) => dateLabel(r.date))),
      legend: { type: "scroll", bottom: 0 },
      grid: { left: 54, right: 22, top: 18, bottom: 70 },
      series: categories.value.map(([category]) => ({
        name: category,
        type: "bar",
        stack: "spesa",
        barMaxWidth: 42,
        data: sortedReceipts.value.map(
          (r) => byReceipt.get(r.id)?.get(category) ?? 0,
        ),
      })),
    };
  });
  // Line: what each receipt cost, over time.
  const receiptsTrendOption = computed(() => ({
    ...axes(sortedReceipts.value.map((r) => dateLabel(r.date))),
    series: [
      {
        name: "Esborso",
        type: "line",
        smooth: true,
        itemStyle: { color: "#29634f" },
        data: sortedReceipts.value.map((r) => r.paid_cents / 100),
      },
    ],
  }));
  // Line: spending on a single product, per receipt in which it appears.
  const productChoices = computed(() =>
    [...topProducts.value].sort((a, b) => a.name.localeCompare(b.name)),
  );
  const trendProductId = ref<number>();
  const trendProduct = computed(
    () =>
      trendProductId.value ??
      (
        topProducts.value.find((p) => /banan/i.test(p.name)) ??
        topProducts.value[0]
      )?.id,
  );
  const productTrendOption = computed(() => {
    const byReceipt = new Map<number, number>();
    for (const line of lines.value)
      if (line.product.id === trendProduct.value)
        byReceipt.set(
          line.receipt_id,
          (byReceipt.get(line.receipt_id) ?? 0) + net(line),
        );
    const list = sortedReceipts.value.filter((r) => byReceipt.has(r.id));
    return {
      ...axes(list.map((r) => dateLabel(r.date))),
      series: [
        {
          name: "Spesa",
          type: "line",
          symbolSize: 8,
          itemStyle: { color: "#4f9a7e" },
          data: list.map((r) => byReceipt.get(r.id)),
        },
      ],
    };
  });
  return {
    receiptCategoriesOption,
    receiptsTrendOption,
    productChoices,
    trendProductId: trendProduct,
    selectedTrendProduct: trendProductId,
    productTrendOption,
    selectedMonth,
    receiptsOption,
    period,
    months,
    receipts,
    lines,
    paid,
    categoryTotal: computed(() =>
      categories.value.reduce((sum, [, amount]) => sum + amount, 0),
    ),
    topProducts,
    categories,
    monthlyOption,
  };
};
