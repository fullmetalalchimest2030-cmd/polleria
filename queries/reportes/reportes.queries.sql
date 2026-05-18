-- ============================================================
--  FEATURE: reportes
--  Capa: infrastructure / (solo queries, sin repositorio de escritura)
--  RF satisfechos: RF-06.1, RF-06.2, RF-06.3
--
--  NOTA DE DISEÑO:
--    Este módulo es read-only. No tiene entidades de dominio propias
--    ni repositorios de escritura. Solo expone vistas agregadas
--    que consolidan datos de ventas, inventario y gastos.
--    Los use cases son Query Objects (CQRS light).
--
--  RESPONSABILIDADES DEL BACKEND:
--    Ninguna lógica adicional. El backend pasa los parámetros
--    de fecha y devuelve los resultados directamente.
-- ============================================================

-- ============================================================
--  CONTRATOS DE ENDPOINTS
-- ============================================================

-- ┌─────────────────────────────────────────────────────────┐
-- │ GET /api/reportes/dia                                   │
-- │ RF-06.1 · Resumen del día: ventas, costos, pagos       │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ QUERY   : fecha=YYYY-MM-DD (default: hoy)              │
-- │ RESPONSE 200:                                           │
-- │   { fecha: string,                                      │
-- │     total_ventas: number,                               │
-- │     ventas_anuladas: number,                            │
-- │     ingresos_brutos: number,                            │
-- │     costos_totales: number,                             │
-- │     ganancia_bruta: number,                             │
-- │     total_efectivo: number,                             │
-- │     total_yape: number,                                 │
-- │     total_transferencia: number }                       │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ GET /api/reportes/productos-vendidos                    │
-- │ RF-06.2 · Productos más vendidos del día               │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ QUERY   : fecha=YYYY-MM-DD (default: hoy)              │
-- │ RESPONSE 200:                                           │
-- │   { fecha: string,                                      │
-- │     ranking: [                                          │
-- │       { plato: string, cantidad_vendida: number,        │
-- │         ingreso_generado: number,                       │
-- │         costo_total: number }] }                        │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ GET /api/reportes/mermas                                │
-- │ RF-06.3 · Reporte de mermas del período                │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : rol='admin'                                   │
-- │ QUERY   : desde=YYYY-MM-DD, hasta=YYYY-MM-DD           │
-- │           (default: últimos 7 días)                     │
-- │ RESPONSE 200:                                           │
-- │   { desde: string, hasta: string,                       │
-- │     detalle: [                                          │
-- │       { producto: string, cantidad: number,             │
-- │         motivo: string, costo_perdida: number,          │
-- │         fecha_hora: string,                             │
-- │         registrado_por: string }],                      │
-- │     resumen: [                                          │
-- │       { producto: string, cantidad_total: number,       │
-- │         perdida_total: number }] }                      │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ GET /api/dashboard                                      │
-- │ ENRIQUECIDO · Vista única para pantalla principal       │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ PARAMS  : ninguno (siempre fecha=hoy)                   │
-- │ RESPONSE 200:                                           │
-- │   {                                                     │
-- │     caja: {                                             │
-- │       abierta: boolean,                                 │
-- │       sesion_id: number | null,                         │
-- │       saldo_actual: number | null,                      │
-- │       hora_apertura: string | null },                   │
-- │                                                         │
-- │     ventas_hoy: {                                       │
-- │       total_ventas: number,                             │
-- │       ingresos_brutos: number,                          │
-- │       ganancia_bruta: number,                           │
-- │       total_efectivo: number,                           │
-- │       total_yape: number,                               │
-- │       total_transferencia: number },                    │
-- │                                                         │
-- │     gastos_hoy: {                                       │
-- │       gastos_operativos: number,                        │
-- │       ganancia_neta: number },                          │
-- │                                                         │
-- │     top_platos: [                                       │
-- │       { plato: string,                                  │
-- │         cantidad_vendida: number }],   ← top 3         │
-- │                                                         │
-- │     alertas: {                                          │
-- │       stock_bajo: number,              ← cantidad       │
-- │       proximos_a_vencer: number }      ← cantidad       │
-- │   }                                                     │
-- │ NOTA    : un solo round-trip para cargar el dashboard.  │
-- │   El backend ejecuta las 5 queries en paralelo y        │
-- │   ensambla el objeto. El frontend no hace más llamadas. │
-- └─────────────────────────────────────────────────────────┘


-- ────────────────────────────────────────────────────────────
-- RF-06.1 · Reporte del día: ventas, costos, ganancia y métodos de pago
-- $1 = fecha (DATE)
-- ────────────────────────────────────────────────────────────
SELECT
    COUNT(*)                                                              AS total_ventas,
    COUNT(*) FILTER (WHERE estado = 'anulada')                            AS ventas_anuladas,
    COALESCE(SUM(venta_total) FILTER (WHERE estado = 'activa'), 0)        AS ingresos_brutos,
    COALESCE(SUM(coste_total) FILTER (WHERE estado = 'activa'), 0)        AS costos_totales,
    COALESCE(SUM(ganancia)    FILTER (WHERE estado = 'activa'), 0)        AS ganancia_bruta,
    COALESCE(SUM(venta_total) FILTER (WHERE estado = 'activa'
        AND metodo_pago = 'efectivo'),      0)                            AS total_efectivo,
    COALESCE(SUM(venta_total) FILTER (WHERE estado = 'activa'
        AND metodo_pago = 'yape'),          0)                            AS total_yape,
    COALESCE(SUM(venta_total) FILTER (WHERE estado = 'activa'
        AND metodo_pago = 'transferencia'), 0)                            AS total_transferencia
FROM ventas
WHERE DATE(fecha_hora) = $1;


-- ────────────────────────────────────────────────────────────
-- RF-06.2 · Productos más vendidos del día
-- $1 = fecha (DATE)
-- ────────────────────────────────────────────────────────────
SELECT
    pl.nombre                                 AS plato,
    SUM(dv.cantidad)                          AS cantidad_vendida,
    SUM(dv.subtotal)                          AS ingreso_generado,
    SUM(dv.costo_unitario * dv.cantidad)      AS costo_total
FROM detalle_venta dv
JOIN ventas  v  ON v.id  = dv.venta_id
JOIN platos  pl ON pl.id = dv.plato_id
WHERE DATE(v.fecha_hora) = $1
  AND v.estado = 'activa'
GROUP BY pl.nombre
ORDER BY cantidad_vendida DESC;


-- ────────────────────────────────────────────────────────────
-- RF-06.3 · Reporte de mermas del período — detalle
-- $1=fecha_inicio (DATE), $2=fecha_fin (DATE)
-- ────────────────────────────────────────────────────────────
SELECT
    p.nombre        AS producto,
    m.cantidad,
    m.motivo,
    m.costo_perdida,
    m.fecha_hora,
    u.nombre        AS registrado_por
FROM mermas m
JOIN productos p ON p.id = m.producto_id
JOIN usuarios  u ON u.id = m.registrado_por
WHERE DATE(m.fecha_hora) BETWEEN $1 AND $2
ORDER BY m.fecha_hora DESC;


-- ────────────────────────────────────────────────────────────
-- RF-06.3 · Reporte de mermas del período — subtotales por producto
-- $1=fecha_inicio (DATE), $2=fecha_fin (DATE)
-- ────────────────────────────────────────────────────────────
SELECT
    p.nombre              AS producto,
    SUM(m.cantidad)       AS cantidad_total,
    SUM(m.costo_perdida)  AS perdida_total
FROM mermas m
JOIN productos p ON p.id = m.producto_id
WHERE DATE(m.fecha_hora) BETWEEN $1 AND $2
GROUP BY p.nombre
ORDER BY perdida_total DESC;


-- ============================================================
--  QUERY ENRIQUECIDA: DASHBOARD
--  Endpoint: GET /api/dashboard
--  Ejecutar las 5 queries en paralelo desde el backend y
--  ensamblar el JSON de respuesta.
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- DASHBOARD · Bloque 1/5: estado y saldo de caja
-- ────────────────────────────────────────────────────────────
SELECT
    sc.id                                        AS sesion_id,
    TRUE                                         AS abierta,
    TO_CHAR(sc.fecha_apertura, 'HH24:MI')        AS hora_apertura,
    sc.monto_inicial
        + COALESCE(ing.total_efectivo, 0)
        - COALESCE(sal.total_egresos,  0)        AS saldo_actual
FROM sesiones_caja sc
LEFT JOIN (
    SELECT sesion_caja_id, SUM(venta_total) AS total_efectivo
    FROM ventas
    WHERE metodo_pago = 'efectivo' AND estado = 'activa'
    GROUP BY sesion_caja_id
) ing ON ing.sesion_caja_id = sc.id
LEFT JOIN (
    SELECT sesion_caja_id, SUM(monto) AS total_egresos
    FROM salidas_caja WHERE metodo_pago = 'efectivo'
    GROUP BY sesion_caja_id
) sal ON sal.sesion_caja_id = sc.id
WHERE sc.estado = 'abierta'
LIMIT 1;
-- Si no devuelve filas → { abierta: false, sesion_id: null,
--                           saldo_actual: null, hora_apertura: null }


-- ────────────────────────────────────────────────────────────
-- DASHBOARD · Bloque 2/5: ventas y pagos del día
-- ────────────────────────────────────────────────────────────
SELECT
    COUNT(*) FILTER (WHERE estado = 'activa')                             AS total_ventas,
    COALESCE(SUM(venta_total) FILTER (WHERE estado = 'activa'), 0)        AS ingresos_brutos,
    COALESCE(SUM(ganancia)    FILTER (WHERE estado = 'activa'), 0)        AS ganancia_bruta,
    COALESCE(SUM(venta_total) FILTER (WHERE estado = 'activa'
        AND metodo_pago = 'efectivo'),      0)                            AS total_efectivo,
    COALESCE(SUM(venta_total) FILTER (WHERE estado = 'activa'
        AND metodo_pago = 'yape'),          0)                            AS total_yape,
    COALESCE(SUM(venta_total) FILTER (WHERE estado = 'activa'
        AND metodo_pago = 'transferencia'), 0)                            AS total_transferencia
FROM ventas
WHERE DATE(fecha_hora) = CURRENT_DATE;


-- ────────────────────────────────────────────────────────────
-- DASHBOARD · Bloque 3/5: gastos y ganancia neta del día
-- ────────────────────────────────────────────────────────────
SELECT
    COALESCE(
        (SELECT SUM(monto) FROM salidas_caja
         WHERE tipo = 'gasto'
           AND DATE(fecha_hora) = CURRENT_DATE), 0)   AS gastos_operativos,
    COALESCE(v.ganancia_bruta, 0)
    - COALESCE(
        (SELECT SUM(monto) FROM salidas_caja
         WHERE tipo = 'gasto'
           AND DATE(fecha_hora) = CURRENT_DATE), 0)   AS ganancia_neta
FROM (
    SELECT COALESCE(SUM(ganancia), 0) AS ganancia_bruta
    FROM ventas
    WHERE DATE(fecha_hora) = CURRENT_DATE AND estado = 'activa'
) v;


-- ────────────────────────────────────────────────────────────
-- DASHBOARD · Bloque 4/5: top 3 platos del día
-- ────────────────────────────────────────────────────────────
SELECT
    pl.nombre            AS plato,
    SUM(dv.cantidad)     AS cantidad_vendida
FROM detalle_venta dv
JOIN ventas  v  ON v.id  = dv.venta_id
JOIN platos  pl ON pl.id = dv.plato_id
WHERE DATE(v.fecha_hora) = CURRENT_DATE
  AND v.estado = 'activa'
GROUP BY pl.nombre
ORDER BY cantidad_vendida DESC
LIMIT 3;


-- ────────────────────────────────────────────────────────────
-- DASHBOARD · Bloque 5/5: conteo de alertas activas
-- Un número por tipo — el frontend muestra el badge.
-- ────────────────────────────────────────────────────────────
SELECT
    (SELECT COUNT(*) FROM productos
     WHERE activo = TRUE AND stock_actual <= stock_minimo)     AS stock_bajo,
    (SELECT COUNT(*) FROM lotes_gaseosa
     WHERE activo = TRUE
       AND fecha_vencimiento <= CURRENT_DATE + INTERVAL '7 days') AS proximos_a_vencer;
