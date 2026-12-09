"use client";

import { useState, type FormEvent } from "react";
import {
  Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControl, FormControlLabel, FormLabel, Radio, RadioGroup, Stack,
} from "@mui/material";
import {
  useGetCheckoutPaymentSettingsQuery, useSaveCheckoutPaymentSettingsMutation,
} from "@/features/order/orderApiService";
import type { CheckoutPaymentMode } from "@/features/order/orderEndpoints";

const options: { value: CheckoutPaymentMode; label: string }[] = [
  { value: "BOTH", label: "Online payment and Cash on Delivery" },
  { value: "ONLINE_ONLY", label: "Online payment only" },
  { value: "COD_ONLY", label: "Cash on Delivery only" },
];

function SettingsForm({ initialMode, onClose }: { initialMode: CheckoutPaymentMode; onClose: () => void }) {
  const [mode, setMode] = useState(initialMode);
  const [error, setError] = useState("");
  const [save, { isLoading }] = useSaveCheckoutPaymentSettingsMutation();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mode === initialMode || isLoading) return;
    setError("");
    try {
      await save({ mode }).unwrap();
      onClose();
    } catch {
      setError("Could not save checkout payment methods. Try again.");
    }
  };

  return (
    <Box component="form" onSubmit={submit}>
      <DialogContent>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          <FormControl disabled={isLoading}>
            <FormLabel id="checkout-payment-mode">Payment methods for new Angels orders</FormLabel>
            <RadioGroup aria-labelledby="checkout-payment-mode" name="checkout-payment-mode" value={mode}
              onChange={(_, value) => {
                setMode(value as CheckoutPaymentMode);
                setError("");
              }}>
              {options.map(({ value, label }) => (
                <FormControlLabel key={value} value={value} control={<Radio />} label={label} />
              ))}
            </RadioGroup>
          </FormControl>
          {mode === "COD_ONLY" && (
            <Alert severity="warning">
              New scheduled bookings pause until online payment is available again. Active payment holds can still be paid before they expire.
            </Alert>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isLoading}>Cancel</Button>
        <Button type="submit" variant="contained" disabled={mode === initialMode || isLoading}>
          {isLoading ? "Saving…" : "Save settings"}
        </Button>
      </DialogActions>
    </Box>
  );
}

export default function CheckoutPaymentSettingsDialog({ onClose }: { onClose: () => void }) {
  const { data, isFetching, isError, refetch } = useGetCheckoutPaymentSettingsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="checkout-payment-settings-title">
      <DialogTitle id="checkout-payment-settings-title">Checkout payment methods</DialogTitle>
      {isFetching || isError || !data?.data ? (
        <>
          <DialogContent>
            {isFetching ? <CircularProgress aria-label="Loading settings" size={24} /> : (
              <Alert severity="error" action={<Button color="inherit" onClick={() => void refetch()}>Retry</Button>}>
                Could not load checkout payment methods.
              </Alert>
            )}
          </DialogContent>
          <DialogActions><Button onClick={onClose}>Close</Button></DialogActions>
        </>
      ) : <SettingsForm initialMode={data.data.mode} onClose={onClose} />}
    </Dialog>
  );
}
