const statusLabels: Record<string, Record<string, string>> = {
  PENDING: { ar: "قيد الانتظار", en: "Pending", fr: "En attente" },
  PAID: { ar: "تم الدفع", en: "Paid", fr: "Payée" },
  PROCESSING: { ar: "جاري التجهيز", en: "Processing", fr: "En préparation" },
  SHIPPED: { ar: "تم الشحن", en: "Shipped", fr: "Expédiée" },
  DELIVERED: { ar: "تم التسليم", en: "Delivered", fr: "Livrée" },
  CANCELLED: { ar: "ملغي", en: "Cancelled", fr: "Annulée" },
};

export function formatOrderStatus(status: string, locale: string): string {
  return statusLabels[status]?.[locale] ?? status;
}
