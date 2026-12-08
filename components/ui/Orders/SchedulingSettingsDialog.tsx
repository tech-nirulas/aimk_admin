"use client";

import { useState } from "react";
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, FormControlLabel, Stack, Switch, TextField, Typography,
} from "@mui/material";
import { useGetSchedulingSettingsQuery, useSaveSchedulingSettingsMutation } from "@/features/order/orderApiService";
import type { SchedulingSettings } from "@/features/order/orderEndpoints";
import { formatDeliveryDate } from "./scheduledOrders";

function SettingsForm({ settings, onClose }: { settings: SchedulingSettings; onClose: () => void }) {
  const [enabled, setEnabled] = useState(settings.enabled);
  const [dailyCap, setDailyCap] = useState(String(settings.dailyCap));
  const [blockedDates, setBlockedDates] = useState(settings.blockedDates);
  const [newDate, setNewDate] = useState("");
  const [error, setError] = useState("");
  const [save, { isLoading }] = useSaveSchedulingSettingsMutation();
  const cap = Number(dailyCap);
  const valid = dailyCap !== "" && Number.isInteger(cap) && cap >= (enabled ? 1 : 0);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    setError("");
    try {
      await save({ enabled, dailyCap: cap, blockedDates }).unwrap();
      onClose();
    } catch (failure) {
      setError((failure as { data?: { message?: string } }).data?.message || "Could not save scheduling settings.");
    }
  };

  return (
    <Box component="form" onSubmit={submit}>
      <DialogContent>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          <FormControlLabel label="Enable Later at checkout"
            control={<Switch checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />} />
          <TextField label="Daily order limit" type="number" value={dailyCap}
            onChange={(event) => setDailyCap(event.target.value)} slotProps={{ htmlInput: { min: 0, step: 1 } }}
            helperText="Applies across Angels. Each scheduled order uses one place." />
          <Typography variant="subtitle2">Blocked delivery dates</Typography>
          <Stack direction="row" spacing={1}>
            <TextField type="date" label="Date to block" size="small" value={newDate}
              onChange={(event) => setNewDate(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
            <Button disabled={!newDate || blockedDates.includes(newDate)} onClick={() => {
              setBlockedDates([...blockedDates, newDate].sort());
              setNewDate("");
            }}>Block date</Button>
          </Stack>
          <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap" }}>
            {blockedDates.map((date) => <Chip key={date} label={formatDeliveryDate(date)}
              onDelete={() => setBlockedDates(blockedDates.filter((blocked) => blocked !== date))} />)}
          </Stack>
          <Typography variant="caption" color="text.secondary">
            Changes to booking settings apply to new bookings. Paid orders and active payment holds keep their appointments.
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
        <Button variant="contained" type="submit" disabled={!valid || isLoading}>Save settings</Button>
      </DialogActions>
    </Box>
  );
}

export default function SchedulingSettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, isFetching, isError } = useGetSchedulingSettingsQuery(undefined, { skip: !open, refetchOnMountOrArgChange: true });
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Scheduling settings</DialogTitle>
      {open && (data?.data
        ? <SettingsForm settings={data.data} onClose={onClose} />
        : <DialogContent>{isFetching ? <CircularProgress size={24} /> :
          isError ? <Alert severity="error">Could not load settings.</Alert> : null}</DialogContent>)}
    </Dialog>
  );
}
