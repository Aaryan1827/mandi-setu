# ADR 001: Net Realization Estimation Approach

## Context

Farmers comparing headline mandi modal prices often lose net margin to extra transport trips, per-quintal handling charges, and mandi commission fees.

## Decision

Rank markets by **estimated net take-home realization** (`src/lib/netRealization.ts`):

- `trips = Math.ceil(quantity / truckCapacity)`
- `grossRevenue = modalPrice * quantity`
- `transportCost = trips * transportCostPerTrip`
- `handlingCost = quantity * handlingPerUnit`
- `commissionCost = grossRevenue * (commissionPercent / 100)`
- `netRealization = grossRevenue - transportCost - handlingCost - commissionCost`

For FPO truck pooling (`src/lib/pool.ts`), share truck cost proportionally only up to remaining truck capacity (`cap - poolFilled`), routing any overflow to a new truck so savings never contradict the progress bar.

## Consequences

- Transparent, deterministic math with zero hidden assumptions.
- All cost defaults (`src/config/constants.ts`) are editable in the UI and explicitly labeled `"Estimated (editable)"`, never guaranteed.
