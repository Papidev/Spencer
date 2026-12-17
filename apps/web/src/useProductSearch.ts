import { computed } from "vue";
import { useSpending } from "./store";
import type { Product } from "./types";

export const productSearchLabel = (product: Product) => {
  switch (product.search_status) {
    case "pending":
      return "Ricerca in attesa";
    case "running":
      return "Ricerca in corso";
    case "retry":
      return "Ricerca da riprovare";
    case "failed":
      return "Ricerca non disponibile";
    case "not_found":
      return "Non identificato";
    default:
      return product.confirmation === "automatic"
        ? "Confermato automaticamente"
        : product.reviewed ? "Descrizione confermata" : "Da rivedere";
  }
};

const active = ["pending", "running", "retry"];
const stateLabel = { pending: "in attesa", running: "in corso", retry: "da riprovare" } as const;
export const productWork = (product: Product) => {
  const work: string[] = [];
  if (active.includes(product.search_status ?? ""))
    work.push(`Dettagli: ${stateLabel[product.search_status as keyof typeof stateLabel]}`);
  if (
    product.category_id === null &&
    !product.manual_fields?.includes("category_id") &&
    active.includes(product.category_status ?? "")
  )
    work.push(`Categoria: ${stateLabel[product.category_status as keyof typeof stateLabel]}`);
  if (product.illustration_pending) work.push("Illustrazione: in corso");
  return work;
};

export const useProductSearch = () => {
  const { products, mutate, notice, busy } = useSpending();
  const count = (prefix: string) =>
    computed(() => products.value.filter((p) => productWork(p).some((w) => w.startsWith(prefix))).length);
  const waiting = count("Dettagli");
  const categorizing = count("Categoria");
  const illustrating = count("Illustrazione");
  const available = computed(() =>
    products.value.filter((product) =>
      ["idle", "failed"].includes(product.search_status ?? "idle"),
    ).length,
  );
  const unidentified = computed(() =>
    products.value.filter((product) => product.search_status === "not_found").length,
  );
  const search = async () => {
    if (await mutate("/products/search", "POST"))
      notice.value = "Ricerca dei dettagli avviata. Puoi continuare a usare Spencer.";
  };
  return { waiting, categorizing, illustrating, available, unidentified, search, busy };
};
