-- ============================================================
--  FEATURE: caja
--  Capa: infrastructure / SesionCajaRepositoryPg
--  RF satisfechos: RF-03.1, RF-03.2, RF-03.3, RF-03.4, RF-03.5
--  Reglas de negocio aplicadas: RN-1, RN-3
--
--  RESPONSABILIDADES DEL BACKEND (capa application):
--    BACKEND-02 · Verificar que no hay otra caja abierta
--                 antes de insertar (unicidad, no constraint en DB).
--    CerrarCajaUseCase · Calcular saldo_sistema con SaldoActualQuery
--                        y pasar la diferencia al UPDATE de cierre.
-- ============================================================

-- ============================================================
--  CONTRATOS DE ENDPOINTS
-- ============================================================

-- ┌─────────────────────────────────────────────────────────┐
-- │ POST /api/caja/abrir                                    │
-- │ RF-03.1 · Abrir sesión de caja                         │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ BODY    : { monto_inicial: number }                     │
-- │ RESPONSE 201:                                           │
-- │   { sesion_caja_id: number,                             │
-- │     fecha_apertura: string,                             │
-- │     monto_inicial: number }                             │
-- │ ERRORES :                                               │
-- │   409 · ya existe una caja abierta (RN-1)              │
-- │   422 · monto_inicial < 0                              │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ GET /api/caja/saldo                                     │
-- │ RF-03.2 · Saldo actual de caja en tiempo real          │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ PARAMS  : ninguno (usa la sesión abierta activa)        │
-- │ RESPONSE 200:                                           │
-- │   { sesion_caja_id: number,                             │
-- │     monto_inicial: number,                              │
-- │     ingresos_efectivo: number,                          │
-- │     egresos_efectivo: number,                           │
-- │     saldo_actual: number }                              │
-- │ ERRORES : 409 · no hay caja abierta                    │
-- │ NOTA    : yape/transferencia NO aparecen aquí (RN-3)   │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ POST /api/caja/cerrar                                   │
-- │ RF-03.3 · Cerrar sesión de caja                        │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ BODY    : { monto_real: number }                        │
-- │ RESPONSE 200:                                           │
-- │   { sesion_caja_id: number,                             │
-- │     monto_cierre_sistema: number,                       │
-- │     monto_cierre_real: number,                          │
-- │     diferencia: number,                                 │
-- │     tiene_diferencia: boolean }                         │
-- │ ERRORES : 409 · no hay caja abierta                    │
-- │ NOTA    : si diferencia != 0 el frontend muestra alerta │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ GET /api/caja/resumen/:sesion_id                        │
-- │ RF-03.4 · Resumen completo de cierre de caja           │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ PARAMS  : sesion_id (number)                            │
-- │ RESPONSE 200:                                           │
-- │   { sesion_id: number,                                  │
-- │     fecha_apertura: string, fecha_cierre: string,       │
-- │     monto_inicial: number,                              │
-- │     ventas_efectivo: number,                            │
-- │     ventas_yape: number,                                │
-- │     ventas_transferencia: number,                       │
-- │     egresos_efectivo: number,                           │
-- │     monto_cierre_sistema: number,                       │
-- │     monto_cierre_real: number,                          │
-- │     diferencia: number }                                │
-- │ ERRORES : 404 · sesión no existe                       │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ GET /api/caja/historial                                 │
-- │ RF-03.5 · Historial de sesiones de caja                │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : rol='admin'                                   │
-- │ PARAMS  : ninguno                                       │
-- │ RESPONSE 200:                                           │
-- │   { sesiones: [                                         │
-- │     { id: number, fecha_apertura: string,               │
-- │       fecha_cierre: string | null,                      │
-- │       monto_inicial: number,                            │
-- │       monto_cierre_sistema: number | null,              │
-- │       monto_cierre_real: number | null,                 │
-- │       diferencia: number | null,                        │
-- │       estado: 'abierta'|'cerrada' }] }                  │
-- └─────────────────────────────────────────────────────────┘


-- ────────────────────────────────────────────────────────────
-- RF-03.1 · Abrir caja
-- Prerrequisito: BACKEND-02 confirma que no existe sesión abierta.
-- $1=usuario_id, $2=monto_inicial
-- ────────────────────────────────────────────────────────────
INSERT INTO sesiones_caja (usuario_id, monto_inicial, estado)
VALUES ($1, $2, 'abierta')
RETURNING id, fecha_apertura;


-- ────────────────────────────────────────────────────────────
-- RF-03.2 · Saldo actual de caja en tiempo real (RN-3)
-- Solo efectivo entra/sale de la caja física.
-- $1 = sesion_caja_id
-- ────────────────────────────────────────────────────────────
SELECT
    sc.monto_inicial,
    COALESCE(ing.total_efectivo, 0)                AS ingresos_efectivo,
    COALESCE(sal.total_egresos,  0)                AS egresos_efectivo,
    sc.monto_inicial
        + COALESCE(ing.total_efectivo, 0)
        - COALESCE(sal.total_egresos,  0)          AS saldo_actual
FROM sesiones_caja sc
LEFT JOIN (
    SELECT sesion_caja_id, SUM(venta_total) AS total_efectivo
    FROM ventas
    WHERE metodo_pago = 'efectivo' AND estado = 'activa'
    GROUP BY sesion_caja_id
) ing ON ing.sesion_caja_id = sc.id
LEFT JOIN (
    SELECT sesion_caja_id, SUM(monto) AS total_egresos
    FROM salidas_caja
    WHERE metodo_pago = 'efectivo'
    GROUP BY sesion_caja_id
) sal ON sal.sesion_caja_id = sc.id
WHERE sc.id = $1;


-- ────────────────────────────────────────────────────────────
-- RF-03.3 · Cerrar caja
-- Backend calcula diferencia = saldo_sistema - monto_real (BACKEND)
-- y la pasa como $4. Si diferencia != 0 → alerta al usuario.
-- $1=sesion_id, $2=monto_cierre_sistema,
-- $3=monto_cierre_real, $4=diferencia
-- ────────────────────────────────────────────────────────────
UPDATE sesiones_caja
SET estado                = 'cerrada',
    fecha_cierre          = NOW(),
    monto_cierre_sistema  = $2,
    monto_cierre_real     = $3,
    diferencia            = $4
WHERE id = $1
  AND estado = 'abierta'
RETURNING id, diferencia;


-- ────────────────────────────────────────────────────────────
-- RF-03.4 · Resumen completo de cierre de caja
-- $1 = sesion_caja_id
-- ────────────────────────────────────────────────────────────
SELECT
    sc.id,
    sc.fecha_apertura,
    sc.fecha_cierre,
    sc.monto_inicial,
    COALESCE(ven.total_efectivo,      0) AS ventas_efectivo,
    COALESCE(ven.total_yape,          0) AS ventas_yape,
    COALESCE(ven.total_transferencia, 0) AS ventas_transferencia,
    COALESCE(sal.total_egresos,       0) AS egresos_efectivo,
    sc.monto_cierre_sistema,
    sc.monto_cierre_real,
    sc.diferencia
FROM sesiones_caja sc
LEFT JOIN (
    SELECT
        sesion_caja_id,
        SUM(CASE WHEN metodo_pago = 'efectivo'      THEN venta_total ELSE 0 END) AS total_efectivo,
        SUM(CASE WHEN metodo_pago = 'yape'          THEN venta_total ELSE 0 END) AS total_yape,
        SUM(CASE WHEN metodo_pago = 'transferencia' THEN venta_total ELSE 0 END) AS total_transferencia
    FROM ventas WHERE estado = 'activa'
    GROUP BY sesion_caja_id
) ven ON ven.sesion_caja_id = sc.id
LEFT JOIN (
    SELECT sesion_caja_id, SUM(monto) AS total_egresos
    FROM salidas_caja WHERE metodo_pago = 'efectivo'
    GROUP BY sesion_caja_id
) sal ON sal.sesion_caja_id = sc.id
WHERE sc.id = $1;


-- ────────────────────────────────────────────────────────────
-- RF-03.5 · Historial de sesiones de caja
-- ────────────────────────────────────────────────────────────
SELECT
    id,
    fecha_apertura,
    fecha_cierre,
    monto_inicial,
    monto_cierre_sistema,
    monto_cierre_real,
    diferencia,
    estado
FROM sesiones_caja
ORDER BY fecha_apertura DESC;
