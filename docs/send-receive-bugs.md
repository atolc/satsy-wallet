# Send & Receive Bitcoin — Bug Report and Fixes

**Date:** 2026-03-11  
**Scope:** On-chain sends, Lightning sends, Lightning invoice creation

---

## Bug 1 — Lightning payments always crash (CRITICAL)

### Causa

`ln-service`'s `lnPay()` devuelve el campo `fee` como `number | undefined`.  
Cuando LND no incluye datos de routing fee en la respuesta (común en regtest, simnet, o pagos a nodo propio), `payment.fee` es `undefined`.

En `lib/server/services/lightning/service.ts` el valor se devolvía sin guardar:

```ts
// ANTES — falla si payment.fee es undefined
return {
  feeSats: payment.fee,   // undefined
  ...
}
```

Luego en `lib/server/services/wallet/service.ts`:

```ts
feeSats: BigInt(payment.feeSats),   // TypeError: Cannot convert undefined to a BigInt
```

`BigInt(undefined)` lanza un `TypeError`. Esto hace que **todo pago Lightning falle** en el paso de guardar la transacción en la base de datos, incluso cuando LND sí procesó el pago correctamente. El usuario recibe un error `INTERNAL_ERROR 500`.

### Solución

Usar el operador de nullish coalescing para garantizar un valor numérico:

```ts
// DESPUÉS — seguro ante undefined/null
return {
  feeSats: payment.fee ?? 0,
  ...
}
```

**Archivo modificado:** `lib/server/services/lightning/service.ts`

---

## Bug 2 — La prioridad de fee on-chain no tiene efecto (CRITICAL)

### Causa

En `lib/server/services/wallet/service.ts`, la función `sendOnChain` parsea correctamente `feePriority` del cuerpo de la petición pero **no lo usaba al construir la llamada RPC**:

```ts
// ANTES — feePriority se descartaba silenciosamente
const { address, amountSats, memo } = parsed.data  // feePriority omitido
const txid = await bitcoin.sendToAddress(address, amountBtc, memo)
```

Además, `bitcoin.sendToAddress` en `lib/server/services/bitcoin/service.ts` no aceptaba ni enviaba `conf_target` al nodo Bitcoin Core:

```ts
// ANTES — sin soporte para conf_target
export async function sendToAddress(address, amountBtc, comment?) {
  return callBitcoinRpc('sendtoaddress', [address, amountBtc, comment ?? '', '', false])
}
```

El resultado: **la selección low/medium/high del usuario no tenía ningún efecto**. Todas las transacciones on-chain usaban la fee por defecto del nodo.

### Solución

1. Extraer `feePriority` del resultado parseado y mapearlo a `conf_target` según blocks:

```ts
// DESPUÉS
const { address, amountSats, feePriority, memo } = parsed.data

const confTargetMap = { low: 12, medium: 6, high: 2 } as const
const confTarget = confTargetMap[feePriority]

const txid = await bitcoin.sendToAddress(address, amountBtc, memo, confTarget)
```

2. Añadir `confTarget` como parámetro opcional en `sendToAddress` y pasarlo como quinto argumento al RPC `sendtoaddress`:

```ts
// DESPUÉS
export async function sendToAddress(address, amountBtc, comment?, confTarget?) {
  const params = [address, amountBtc, comment || '', '', false]
  if (confTarget && confTarget > 0) params.push(confTarget)
  return callBitcoinRpc('sendtoaddress', params)
}
```

| feePriority | conf_target (blocks) | Tiempo estimado |
|-------------|----------------------|-----------------|
| `high`      | 2                    | ~10 min         |
| `medium`    | 6                    | ~30 min         |
| `low`       | 12                   | ~60 min         |

**Archivos modificados:**  
- `lib/server/services/wallet/service.ts`  
- `lib/server/services/bitcoin/service.ts`

---

## Bug 3 — Balance check Lightning ignora routing fees (MODERATE)

### Causa

La verificación de saldo antes de pagar una factura Lightning solo comparaba el importe de la factura contra el balance:

```ts
// ANTES — sin margen para routing fees
if (BigInt(decoded.amountSats) > balanceSats) {
  throw new WalletServiceError('Insufficient balance.', 400, 'INSUFFICIENT_BALANCE')
}
```

Si el usuario tiene exactamente el importe de la factura pero sin margen para routing fees, el check pasaba, pero LND fallaba con un error interno poco descriptivo al intentar el pago.

### Solución

Añadir un buffer conservador (1% del importe + 100 sats mínimo) para cubrir routing fees antes de intentar el pago:

```ts
// DESPUÉS — con buffer de routing fee
const routingFeeBuffer = BigInt(decoded.amountSats) / 100n + 100n
if (BigInt(decoded.amountSats) + routingFeeBuffer > balanceSats) {
  throw new WalletServiceError('Insufficient balance.', 400, 'INSUFFICIENT_BALANCE')
}
```

El error ahora se lanza con `INSUFFICIENT_BALANCE` de forma limpia en lugar de llegar a LND y recibir un error genérico.

**Archivo modificado:** `lib/server/services/wallet/service.ts`

---

## Bug 4 — Campo de importe visible para facturas Lightning (UX)

### Causa

En `components/wallet/send-view.tsx`, la sección de importe y el resumen de fee **siempre se renderizaban**, incluso cuando el usuario pegaba una factura Lightning (BOLT11). Las facturas BOLT11 ya contienen su propio importe; mostrar el campo de BTC confundía al usuario y la función `Send Max` calculaba incorrectamente restando fees on-chain.

### Solución

Envolver la sección de importe con `{!isLn && (...)}` para ocultarla cuando se detecta una factura Lightning (prefijos `lnbc`, `lntb`, `lnbcrt`). También se actualizó el diálogo de confirmación para mostrar "From invoice" en lugar del importe del formulario cuando el pago es Lightning.

```tsx
{/* DESPUÉS — sólo visible para pagos on-chain */}
{!isLn && (
  <div className="space-y-2">
    {/* ... input de importe en BTC ... */}
  </div>
)}
```

**Archivo modificado:** `components/wallet/send-view.tsx`

---

## Resumen de cambios

| # | Severidad | Archivo | Descripción |
|---|-----------|---------|-------------|
| 1 | CRÍTICO | `lib/server/services/lightning/service.ts` | `feeSats: payment.fee ?? 0` — evita crash con BigInt(undefined) |
| 2 | CRÍTICO | `lib/server/services/bitcoin/service.ts` | Añadir `confTarget` param a `sendToAddress` |
| 2 | CRÍTICO | `lib/server/services/wallet/service.ts` | Extraer `feePriority`, mapear a `confTarget` y pasarlo al RPC |
| 3 | MODERADO | `lib/server/services/wallet/service.ts` | Buffer de routing fee en balance check Lightning |
| 4 | UX | `components/wallet/send-view.tsx` | Ocultar campo de importe para facturas Lightning |
