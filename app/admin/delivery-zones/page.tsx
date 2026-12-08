"use client";

import { useState } from "react";
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import { PERMISSIONS } from "@aimk/permissions";
import { usePermission } from "@/hooks/usePermission";
import {
  type DeliveryZone, type ZoneDetails, type ZoneOutlet,
  useCreateDeliveryZoneMutation, useDeactivateDeliveryZoneMutation, useGetDeliveryZonesQuery,
  usePublishDeliveryZonesMutation, useUpdateDeliveryZoneMutation,
} from "@/features/delivery-zones/deliveryZoneApiService";

const pincodePattern = /^[1-9]\d{5}$/;

function errorMessage(error: unknown, fallback: string) {
  const message = (error as { data?: { message?: string | string[] } })?.data?.message;
  return Array.isArray(message) ? message.join(" ") : message || fallback;
}

function ZoneForm({
  zone, outlets, busy, error, onClose, onSubmit,
}: {
  zone: DeliveryZone | null;
  outlets: ZoneOutlet[];
  busy: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (details: ZoneDetails) => void;
}) {
  const [name, setName] = useState(zone?.name ?? "");
  const [outletId, setOutletId] = useState(zone?.outletId ?? "");
  const [priority, setPriority] = useState(String(zone?.priority ?? 100));
  const [codes, setCodes] = useState(zone?.pincodes.join("\n") ?? "");
  const pincodes = [...new Set(codes.split(/[\s,]+/).filter(Boolean))];
  const hasInvalidCode = pincodes.some((code) => !pincodePattern.test(code));
  const priorityValue = Number(priority);
  const valid = Boolean(name.trim() && outletId && pincodes.length && !hasInvalidCode &&
    pincodes.length <= 1000 && Number.isInteger(priorityValue) && priorityValue >= 1 && priorityValue <= 10000);

  return (
    <Dialog open fullWidth maxWidth="sm" onClose={busy ? undefined : onClose} aria-labelledby="zone-form-title">
      <Box component="form" onSubmit={(event) => {
        event.preventDefault();
        if (valid && !busy) onSubmit({ name: name.trim(), outletId, priority: priorityValue, pincodes });
      }}>
        <DialogTitle id="zone-form-title">{zone ? "Edit delivery zone" : "New delivery zone"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="Zone name" value={name} onChange={(event) => setName(event.target.value)}
              slotProps={{ htmlInput: { maxLength: 120 } }} required />
            <TextField select label="Outlet" value={outletId} onChange={(event) => setOutletId(event.target.value)} required>
              {zone && !outlets.some((outlet) => outlet.id === zone.outletId) && (
                <MenuItem value={zone.outletId} disabled>{zone.outlet.name} (inactive)</MenuItem>
              )}
              {outlets.map((outlet) => <MenuItem key={outlet.id} value={outlet.id}>{outlet.name} ({outlet.code})</MenuItem>)}
            </TextField>
            <TextField type="number" label="Priority" value={priority} onChange={(event) => setPriority(event.target.value)}
              helperText="A lower number makes this zone a higher priority."
              slotProps={{ htmlInput: { min: 1, max: 10000, step: 1 } }} required />
            <TextField multiline minRows={4} label="Approved pincodes" value={codes}
              onChange={(event) => setCodes(event.target.value)} error={hasInvalidCode || pincodes.length > 1000}
              helperText={hasInvalidCode ? "Each pincode must contain six digits."
                : pincodes.length > 1000 ? "Enter at most 1,000 pincodes per zone."
                : "Paste approved Delhi NCR pincodes separated by commas or new lines."} required />
            {!zone && <Typography variant="body2" color="text.secondary">New zones start inactive for review.</Typography>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={!valid || busy}>{zone ? "Save zone" : "Create zone"}</Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

export default function DeliveryZonesPage() {
  const { can } = usePermission();
  const { data, isLoading, isError, refetch } = useGetDeliveryZonesQuery();
  const [create] = useCreateDeliveryZoneMutation();
  const [update] = useUpdateDeliveryZoneMutation();
  const [deactivate] = useDeactivateDeliveryZoneMutation();
  const [publish] = usePublishDeliveryZonesMutation();
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<{ zone: DeliveryZone | null } | null>(null);
  const [confirmation, setConfirmation] = useState<{ kind: "publish" } | { kind: "deactivate"; zone: DeliveryZone } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const zones = data?.data.zones ?? [];
  const outlets = data?.data.outlets ?? [];
  const published = data?.data.published;
  const pin = search.trim();
  const exactPin = pincodePattern.test(pin);
  const matchingZones = zones.filter((zone) => !pin || zone.pincodes.some((code) => code.includes(pin)));
  const activeMatches = exactPin ? matchingZones.filter((zone) => zone.isActive && zone.outlet.isActive) : [];
  const tiedPrimary = activeMatches.length > 1 && activeMatches[0].priority === activeMatches[1].priority;
  const readyToPublish = zones.some((zone) => zone.isActive && zone.outlet.isActive && zone.pincodes.some((code) => pincodePattern.test(code)));

  const resetFeedback = () => { setError(""); setNotice(""); };

  const run = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true);
    resetFeedback();
    try {
      await action();
      setForm(null);
      setConfirmation(null);
      setNotice(success);
    } catch (failure) {
      setError(errorMessage(failure, "Could not update delivery coverage."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ p: { xs: 2, sm: 3 }, maxWidth: 1180, mx: "auto" }}>
      <Stack spacing={2.5}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 750 }}>Delivery Zones</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Set the Delhi NCR pincodes and outlets used by the Angels website.
            </Typography>
          </Box>
          {can(PERMISSIONS.DELIVERY_ZONE.CREATE) && (
            <Button variant="contained" disabled={busy || !outlets.length} onClick={() => {
              resetFeedback();
              setForm({ zone: null });
            }}>New zone</Button>
          )}
        </Stack>
        {notice && <Alert severity="success">{notice}</Alert>}
        {error && !form && !confirmation && <Alert severity="error">{error}</Alert>}
        {isLoading && <CircularProgress size={25} aria-label="Loading delivery zones" />}
        {isError && <Alert severity="error" action={<Button onClick={() => void refetch()}>Retry</Button>}>Could not load delivery zones.</Alert>}
        {data && (
          <>
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}
                sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}>
                <Box>
                  <Chip size="small" color={published ? "success" : "warning"}
                    label={published ? "Website coverage live" : "Website coverage awaiting approval"} />
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    {published
                      ? "The header and both checkout options use these zones."
                      : "Review the approved zones and outlet priorities before publishing to the website."}
                  </Typography>
                </Box>
                {!published && can(PERMISSIONS.DELIVERY_ZONE.UPDATE) && (
                  <Button variant="outlined" disabled={busy || !readyToPublish} onClick={() => {
                    resetFeedback();
                    setConfirmation({ kind: "publish" });
                  }}>Publish coverage</Button>
                )}
              </Stack>
            </Paper>
            <TextField size="small" label="Find a pincode" value={search}
              onChange={(event) => setSearch(event.target.value.replace(/\D/g, "").slice(0, 6))}
              slotProps={{ htmlInput: { inputMode: "numeric", maxLength: 6 } }}
              sx={{ width: { xs: "100%", sm: 300 } }} />
            {tiedPrimary && <Alert severity="warning">Set different priorities for the top zones covering {pin}.</Alert>}
            <TableContainer component={Paper} variant="outlined">
              <Table size="small" sx={{ minWidth: 640 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Zone</TableCell>
                    <TableCell>Outlet</TableCell>
                    <TableCell>Priority</TableCell>
                    <TableCell>Pincodes</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!matchingZones.length && (
                    <TableRow><TableCell colSpan={6}>{pin ? "No zones match this pincode." : "No delivery zones have been added."}</TableCell></TableRow>
                  )}
                  {matchingZones.map((zone) => {
                    const routeRank = activeMatches.findIndex((match) => match.id === zone.id);
                    return (
                      <TableRow key={zone.id}>
                        <TableCell>{zone.name}</TableCell>
                        <TableCell>{zone.outlet.name}{!zone.outlet.isActive && " (inactive)"}</TableCell>
                        <TableCell>
                          {zone.priority}
                          {routeRank >= 0 && !tiedPrimary && (
                            <Chip size="small" label={routeRank === 0 ? "Primary" : `Backup ${routeRank}`} sx={{ ml: 1 }} />
                          )}
                        </TableCell>
                        <TableCell>
                          <Box component="details">
                            <Box component="summary" sx={{ cursor: "pointer" }}>{zone.pincodes.length} pincodes</Box>
                            <Typography variant="caption" sx={{ display: "block", maxWidth: 320, py: 0.5 }}>
                              {zone.pincodes.join(", ")}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell><Chip size="small" color={zone.isActive ? "success" : "default"}
                          label={zone.isActive ? "Active" : "Inactive"} /></TableCell>
                        <TableCell align="right">
                          <Stack direction="row" spacing={0.5} sx={{ justifyContent: "flex-end" }}>
                            {can(PERMISSIONS.DELIVERY_ZONE.UPDATE) && (
                              <Button size="small" disabled={busy} onClick={() => {
                                resetFeedback();
                                setForm({ zone });
                              }}>Edit</Button>
                            )}
                            {!zone.isActive && can(PERMISSIONS.DELIVERY_ZONE.UPDATE) && (
                              <Button size="small" disabled={busy || !zone.outlet.isActive}
                                onClick={() => void run(() => update({ id: zone.id, changes: { isActive: true } }).unwrap(), "Zone activated.")}>Activate</Button>
                            )}
                            {zone.isActive && can(PERMISSIONS.DELIVERY_ZONE.DELETE) && (
                              <Button size="small" color="error" disabled={busy} onClick={() => {
                                resetFeedback();
                                setConfirmation({ kind: "deactivate", zone });
                              }}>Deactivate</Button>
                            )}
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        )}
      </Stack>
      {form && <ZoneForm key={form.zone?.id ?? "new"} zone={form.zone} outlets={outlets} busy={busy} error={error}
        onClose={() => { setForm(null); resetFeedback(); }}
        onSubmit={(details) => void run(
          () => form.zone ? update({ id: form.zone.id, changes: details }).unwrap() : create(details).unwrap(),
          form.zone ? "Zone updated." : "Zone created. Activate it when reviewed.",
        )} />}
      {confirmation && (
        <Dialog open onClose={busy ? undefined : () => { setConfirmation(null); resetFeedback(); }} aria-labelledby="zone-confirm-title">
          <DialogTitle id="zone-confirm-title">
            {confirmation.kind === "publish" ? "Publish website delivery coverage?" : `Deactivate ${confirmation.zone.name}?`}
          </DialogTitle>
          <DialogContent>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <Typography variant="body2">
              {confirmation.kind === "publish"
                ? "New Now and Later orders will only be accepted for pincodes in active Angels zones."
                : "New orders will use an eligible backup zone when available. Existing orders keep their assignment."}
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button disabled={busy} onClick={() => { setConfirmation(null); resetFeedback(); }}>Cancel</Button>
            <Button disabled={busy} variant="contained" color={confirmation.kind === "publish" ? "primary" : "error"}
              onClick={() => void run(
                () => confirmation.kind === "publish" ? publish().unwrap() : deactivate(confirmation.zone.id).unwrap(),
                confirmation.kind === "publish" ? "Website coverage published." : "Zone deactivated.",
              )}>{confirmation.kind === "publish" ? "Publish" : "Deactivate"}</Button>
          </DialogActions>
        </Dialog>
      )}
    </Box>
  );
}
