-- ============================================================
--  FEATURE: gastos
--  Capa: infrastructure / SalidaRepositoryPg
--  RF satisfechos: RF-05.1, RF-05.2, RF-05.3, RF-05.4
--  Reglas de negocio aplicadas: RN-6
--
--  NOTA DE DISEÑO:
--    RF-05.1 (egreso por compra de insumo) normalmente se registra
--    como parte del flujo de compra de inventario
--    (inventario/inventario.queries.sql — Paso C de RF-02.5).
--    El INSERT aquí cubre egresos no ligados a un producto.
--
--  RESPONSABILIDADES DEL BACKEND (capa application):
--    RegistrarEgresoUseCase y RegistrarGastoUseCase aplican RN-6:
--    distinguen tipo='egreso' vs tipo='gasto' antes de persistir.
--    El backend también verifica caja abierta antes de insertar.
-- ============================================================

-- ============================================================
--  CONTRATOS DE ENDPOINTS
-- ============================================================

-- ┌─────────────────────────────────────────────────────────┐
-- │ POST /api/egresos                                       │
-- │ RF-05.1 · Registrar egreso (no genera stock)           │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ BODY:                                                   │
-- │   { concepto: string, monto: number,                    │
-- │     metodo_pago: 'efectivo'|'yape'|'transferencia' }    │
-- │ RESPONSE 201:                                           │
-- │   { id: number, tipo: 'egreso',                         │
-- │     concepto: string, monto: number,                    │
-- │     metodo_pago: string, fecha_hora: string }           │
-- │ ERRORES :                                               │
-- │   409 · no hay caja abierta                            │
-- │   422 · monto <= 0 / concepto vacío                    │
-- │ NOTA    : compras de inventario usan POST /api/inventario│
-- │           /compras, que también genera egreso interno   │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ POST /api/gastos                                        │
-- │ RF-05.2 · Registrar gasto operativo                    │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ BODY:                                                   │
-- │   { concepto: string, monto: number,                    │
-- │     metodo_pago: 'efectivo'|'yape'|'transferencia' }    │
-- │ RESPONSE 201:                                           │
-- │   { id: number, tipo: 'gasto',                          │
-- │     concepto: string, monto: number,                    │
-- │     metodo_pago: string, fecha_hora: string }           │
-- │ ERRORES :                                               │
-- │   409 · no hay caja abierta                            │
-- │   422 · monto <= 0 / concepto vacío                    │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ GET /api/gastos/resumen                                 │
-- │ RF-05.3 · Resumen de egresos y gastos por período      │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ QUERY   : desde=YYYY-MM-DD, hasta=YYYY-MM-DD           │
-- │           (default: hoy)                                │
-- │ RESPONSE 200:                                           │
-- │   { desde: string, hasta: string,                       │
-- │     filas: [                                            │
-- │       { tipo: 'egreso'|'gasto',                         │
-- │         metodo_pago: string,                            │
-- │         cantidad: number,                               │
-- │         total: number }] }                              │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ GET /api/gastos/ganancia                                │
-- │ RF-05.4 · Ganancia neta del día                        │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ QUERY   : fecha=YYYY-MM-DD (default: hoy)              │
-- │ RESPONSE 200:                                           │
-- │   { fecha: string,                                      │
-- │     ganancia_bruta: number,                             │
-- │     gastos_operativos: number,                          │
-- │     ganancia_neta: number }                             │
-- └─────────────────────────────────────────────────────────┘


-- ────────────────────────────────────────────────────────────
-- RF-05.1 · Registrar egreso (compra que no genera stock directamente)
-- $1=sesion_caja_id, $2=usuario_id,
-- $3=concepto, $4=monto, $5=metodo_pago
-- ────────────────────────────────────────────────────────────
INSERT INTO salidas_caja (sesion_caja_id, usuario_id, tipo, concepto, monto, metodo_pago)
VALUES ($1, $2, 'egreso', $3, $4, $5)
RETURNING id;


-- ────────────────────────────────────────────────────────────
-- RF-05.2 · Registrar gasto operativo (no genera stock)
-- $1=sesion_caja_id, $2=usuario_id,
-- $3=concepto, $4=monto, $5=metodo_pago
-- ────────────────────────────────────────────────────────────
INSERT INTO salidas_caja (sesion_caja_id, usuario_id, tipo, concepto, monto, metodo_pago)
VALUES ($1, $2, 'gasto', $3, $4, $5)
RETURNING id;


-- ────────────────────────────────────────────────────────────
-- RF-05.3 · Resumen de egresos y gastos por período
-- $1=fecha_inicio (DATE), $2=fecha_fin (DATE)
-- ────────────────────────────────────────────────────────────
SELECT
    tipo,
    metodo_pago,
    COUNT(*)   AS cantidad,
    SUM(monto) AS total
FROM salidas_caja
WHERE DATE(fecha_hora) BETWEEN $1 AND $2
GROUP BY tipo, metodo_pago
ORDER BY tipo, total DESC;


-- ────────────────────────────────────────────────────────────
-- RF-05.4 · Ganancia neta del día
-- ganancia_bruta = ventas activas − costo de lo vendido
-- ganancia_neta  = ganancia_bruta − gastos operativos del día
-- $1 = fecha (DATE)
-- ────────────────────────────────────────────────────────────
SELECT
    COALESCE(SUM(v.ganancia), 0)                          AS ganancia_bruta,
    COALESCE(
        (SELECT SUM(monto) FROM salidas_caja
         WHERE tipo = 'gasto'
           AND DATE(fecha_hora) = $1), 0)                 AS gastos_operativos,
    COALESCE(SUM(v.ganancia), 0)
    - COALESCE(
        (SELECT SUM(monto) FROM salidas_caja
         WHERE tipo = 'gasto'
           AND DATE(fecha_hora) = $1), 0)                 AS ganancia_neta
FROM ventas v
WHERE DATE(v.fecha_hora) = $1
  AND v.estado = 'activa';
