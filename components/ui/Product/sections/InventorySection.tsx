"use client";

import { MaterialTextField } from "@/components/common/CustomFields";
import SectionHeader from "@/components/common/SectionHeader";
import {
  Card,
  Checkbox,
  Divider,
  FormControlLabel,
  Grid,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { useFormikContext } from "formik";

export default function InventorySection() {
  const { values, handleChange, setFieldValue } = useFormikContext<any>();

  return (
    <Card
      id="sec-inventory"
      variant="outlined"
      sx={{ p: 3, borderRadius: 2, bgcolor: "background.paper" }}
    >
      <SectionHeader>Inventory & Stock</SectionHeader>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
        Manage real-time stock levels, low-quantity alerts, and pre-order lead times.
      </Typography>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <MaterialTextField
            name="stockQuantity"
            label="Stock Quantity"
            type="number"
            fullWidth
            slotProps={{ htmlInput: { min: 0 } }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <MaterialTextField
            name="lowStockThreshold"
            label="Low Stock Threshold"
            type="number"
            fullWidth
            helperText="Alert fires when stock drops below this"
            slotProps={{ htmlInput: { min: 0 } }}
          />
        </Grid>

        <Grid size={{ xs: 12 }}>
          <FormControlLabel
            control={
              <Checkbox
                name="inStock"
                checked={values.inStock !== false}
                onChange={handleChange}
              />
            }
            label="Item is Available in Stock"
          />
        </Grid>

        <Grid size={{ xs: 12 }}>
          <Divider sx={{ my: 0.5 }} />
        </Grid>

        <Grid size={{ xs: 12 }}>
          <Typography variant="subtitle2" fontWeight={600} gutterBottom>
            Order availability
          </Typography>
          <TextField select size="small" fullWidth label="Purchase mode"
            value={values.preorderOnly ? "preorder" : values.preorderPaused ? "now" : "standard"}
            onChange={(event) => {
              setFieldValue("preorderOnly", event.target.value === "preorder");
              setFieldValue("preorderPaused", event.target.value === "now");
            }}
            helperText={values.preorderOnly && values.preorderPaused
              ? "Later is currently paused for this product. Select another mode and switch back to resume it."
              : "Later requires an enabled category. Now only applies to every variant of this product."}>
            <MenuItem value="now">Now only</MenuItem>
            <MenuItem value="standard">Now or Later</MenuItem>
            <MenuItem value="preorder">Preorder only</MenuItem>
          </TextField>
          <FormControlLabel
            control={
              <Checkbox
                name="preorderEnabled"
                checked={Boolean(values.preorderEnabled)}
                onChange={handleChange}
              />
            }
            label="Set a product preparation lead time"
          />
        </Grid>

        {(values.preorderEnabled || values.preorderOnly) && (
          <Grid size={{ xs: 12 }}>
            <MaterialTextField
              name="preorderLeadDays"
              label="Pre-order Lead Time (Days)"
              type="number"
              fullWidth
              helperText={Number(values.preorderLeadDays) > 7
                ? "No dates fit within the seven-day booking window"
                : "Calendar days needed before scheduled delivery"}
              slotProps={{ htmlInput: { min: 1, step: 1 } }}
            />
          </Grid>
        )}
      </Grid>
    </Card>
  );
}
