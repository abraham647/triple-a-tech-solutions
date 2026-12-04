export type OrderTrackingStatus =
  | "pending"
  | "paid"
  | "preparing"
  | "dispatched"
  | "delivered"
  | "fulfilled"
  | "failed"
  | "cancelled";

const steps = [
  { key: "pending", label: "Order placed" },
  { key: "paid", label: "Payment confirmed" },
  { key: "preparing", label: "In preparation" },
  { key: "dispatched", label: "Dispatched" },
  { key: "delivered", label: "Delivered" },
] as const;

const statusIndex: Record<OrderTrackingStatus, number> = {
  pending: 0,
  paid: 1,
  preparing: 2,
  dispatched: 3,
  delivered: 4,
  fulfilled: 4,
  failed: -1,
  cancelled: -1,
};

export function getOrderTimeline(status: OrderTrackingStatus, paymentMethod: string) {
  const currentIndex = statusIndex[status];
  return steps.map((step, index) => ({
    ...step,
    label: index === 1 && paymentMethod === "cash_on_delivery" ? "Deposit confirmed" : step.label,
    complete: currentIndex >= index && currentIndex >= 0,
    current: currentIndex === index,
  }));
}

export function getOrderStatusLabel(status: OrderTrackingStatus) {
  if (status === "fulfilled") return "Delivered";
  if (status === "preparing") return "In preparation";
  return status.charAt(0).toUpperCase() + status.slice(1);
}