-- ============================================================
--  FEATURE: pagos
--  Capa: infrastructure / (sin repositorio propio)
--  RF satisfechos: RF-04.1, RF-04.2, RF-04.3, RF-04.4
--  Reglas de negocio aplicadas: RN-3
--
--  NOTA DE DISEÑO:
--    RF-04.1, RF-04.2 y RF-04.3 no tienen queries propias.
--    El método de pago se registra en la columna `metodo_pago`
--    de la tabla `ventas` al confirmar la venta (ver ventas.queries.sql).
--    La regla RN-3 (solo efectivo afecta caja) se aplica en
--    caja/SaldoActualQuery y en domain/PagoAfectaCaja.
--
--  RESPONSABILIDADES DEL BACKEND (capa application):
--    ResumenPagosDiaQuery aplica RN-3 implícitamente al separar
--    los totales por canal; no hay lógica adicional de backend aquí.
-- ============================================================

-- ============================================================
--  CONTRATOS DE ENDPOINTS
-- ============================================================

-- ┌─────────────────────────────────────────────────────────┐
-- │ GET /api/pagos/resumen                                  │
-- │ RF-04.4 · Desglose de ingresos por método de pago      │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ QUERY   : fecha=YYYY-MM-DD (default: hoy)              │
-- │ RESPONSE 200:                                           │
-- │   { fecha: string,                                      │
-- │     metodos: [                                          │
-- │       { metodo_pago: string,                            │
-- │         cantidad_ventas: number,                        │
-- │         total_ingresado: number }] }                    │
-- │ NOTA    : RF-04.1/4.2/4.3 no tienen endpoint propio.   │
-- │   El campo metodo_pago viaja en POST /api/ventas.       │
-- │   RN-3 se aplica en GET /api/caja/saldo, no aquí.      │
-- └─────────────────────────────────────────────────────────┘


-- ────────────────────────────────────────────────────────────
-- RF-04.4 · Desglose de ingresos por método de pago del día
-- Sirve tanto para consulta mid-día como para el cierre de caja.
-- $1 = fecha (DATE)
-- ────────────────────────────────────────────────────────────
SELECT
    metodo_pago,
    COUNT(*)         AS cantidad_ventas,
    SUM(venta_total) AS total_ingresado
FROM ventas
WHERE DATE(fecha_hora) = $1
  AND estado = 'activa'
GROUP BY metodo_pago
ORDER BY total_ingresado DESC;
