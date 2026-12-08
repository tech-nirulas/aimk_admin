"use client";

import { useState } from "react";
import {
  Alert, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  Paper, Stack, TextField, Typography,
} from "@mui/material";
import { useChangeScheduledOrderMutation } from "@/features/order/orderApiService";
import { deliveryDateKey, formatDeliveryDate, isScheduledOrderOpen } from "./scheduledOrders";

interface ScheduledOrder {
  id: string;
  status: string;
  paymentStatus: string;
  scheduledDeliveryDate: string;
  scheduleRefundPending?: boolean;
  outletInformedAt?: string;
  outletId?: string;
  outlet?: { name: string };
  scheduleEvents?: {
    id: string;
    kind: string;
    adminName: string;
    deliveryDate: string;
    outletName?: string;
    createdAt: string;
  }[];
}

const eventLabels: Record<string, string> = {
  informed: "Outlet informed",
  rescheduled: "Delivery date changed",
  outlet_changed: "Outlet reassigned",
  cancelled: "Order cancelled",
};

export default function ScheduledOrderPanel({ order, canManage }: { order: ScheduledOrder; canManage: boolean }) {
  const [changeOrder, { isLoading }] = useChangeScheduledOrderMutation();
  const [dialog, setDialog] = useState<"reschedule" | "cancel" | null>(null);
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  const active = order.paymentStatus === "CAPTURED" && isScheduledOrderOpen(order.status);
  const dateKey = order.scheduledDeliveryDate.slice(0, 10);
  const overdue = active && dateKey < deliveryDateKey();

  const run = async (action: "scheduled-date" | "outlet-informed" | "cancel-scheduled") => {
    setError("");
    try {
      await changeOrder({
        id: order.id, action,
        ...(action === "scheduled-date" ? { scheduledDeliveryDate: date }
          : action === "outlet-informed" ? { scheduledDeliveryDate: dateKey, outletId: order.outletId } : {}),
      }).unwrap();
      setDialog(null);
    } catch (failure) {
      setError((failure as { data?: { message?: string } }).data?.message || "Could not update this scheduled order.");
    }
  };

  return (
    <Paper variant="outlined" sx={{ mb: 3, p: 3, borderRadius: 3 }}>
      <Stack spacing={1.5}>
        <Typography variant="h6">Scheduled delivery</Typography>
        <Typography variant="body2">{formatDeliveryDate(order.scheduledDeliveryDate)}</Typography>
        <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap" }}>
          {overdue && <Chip label="Overdue" size="small" color="error" />}
          {order.scheduleRefundPending && <Chip label="Refund pending" size="small" color="warning" />}
          {active && <Chip label={order.outletInformedAt ? "Outlet informed" : "Needs handoff"}
            size="small" color={order.outletInformedAt ? "success" : "warning"} />}
          {order.status === "pending" && <Chip label="Awaiting payment" size="small" />}
        </Stack>
        {error && !dialog && <Alert severity="error">{error}</Alert>}
        {canManage && active && (
          <Stack direction={{ xs: "column", sm: "row" }} sx={{ gap: 1, flexWrap: "wrap" }}>
            <Button variant="contained" disabled={!order.outletId || Boolean(order.outletInformedAt) || isLoading}
              onClick={() => void run("outlet-informed")}>Mark outlet informed</Button>
            {["confirmed", "processing"].includes(order.status) && (
              <Button variant="outlined" onClick={() => {
                setError("");
                setDate("");
                setDialog("reschedule");
              }}>Reschedule</Button>
            )}
            <Button color="error" onClick={() => { setError(""); setDialog("cancel"); }}>Cancel and refund</Button>
          </Stack>
        )}
        {Boolean(order.scheduleEvents?.length) && (
          <Stack spacing={0.5}>
            <Typography variant="subtitle2">Handoff history</Typography>
            {order.scheduleEvents?.map((event) => (
              <Typography key={event.id} variant="body2">
                {eventLabels[event.kind] ?? event.kind} · {formatDeliveryDate(event.deliveryDate)}
                {event.outletName ? ` · ${event.outletName}` : ""} · {event.adminName} ·{" "}
                {new Date(event.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
              </Typography>
            ))}
          </Stack>
        )}
      </Stack>
      <Dialog open={dialog !== null} onClose={() => { if (!isLoading) setDialog(null); }} fullWidth maxWidth="xs">
        <DialogTitle>{dialog === "reschedule" ? "Change delivery date" : "Cancel and refund"}</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {dialog === "reschedule" ? (
            <Stack spacing={2} sx={{ pt: 1 }}>
              <Typography variant="body2">Agree the new date with the customer first.</Typography>
              <TextField type="date" fullWidth label="New delivery date" value={date}
                onChange={(event) => setDate(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
            </Stack>
          ) : <Typography variant="body2">
            This releases the booking and starts a full refund.
            {order.outletInformedAt ? ` Inform ${order.outlet?.name || "the outlet"} that the order is cancelled.` : ""}
          </Typography>}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog(null)} disabled={isLoading}>Back</Button>
          <Button variant="contained" disabled={isLoading || (dialog === "reschedule" && (!date || date === dateKey))}
            color={dialog === "cancel" ? "error" : "primary"}
            onClick={() => void run(dialog === "reschedule" ? "scheduled-date" : "cancel-scheduled")}>
            {dialog === "reschedule" ? "Save date" : "Confirm cancellation"}
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
