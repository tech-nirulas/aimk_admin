export function formatDeliveryDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "long", timeZone: "UTC",
  }).format(new Date(date));
}

export function deliveryDateKey(date = new Date()) {
  const indiaTime = new Date(date.getTime() + 330 * 60_000);
  return indiaTime.toISOString().slice(0, 10);
}

export function isScheduledOrderOpen(status: string) {
  return ["confirmed", "processing", "ready", "out_for_delivery"].includes(status);
}
