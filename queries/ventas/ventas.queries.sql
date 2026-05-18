-- ============================================================
--  FEATURE: ventas
--  Capa: infrastructure / VentaRepositoryPg
--  RF satisfechos: RF-01.1, RF-01.2, RF-01.3, RF-01.4,
--                  RF-01.5, RF-01.6, RF-01.7, RF-01.8
--  Reglas de negocio aplicadas: RN-1, RN-3, RN-5
--
--  RESPONSABILIDADES DEL BACKEND (capa application):
--    BACKEND-01 · Verificar rol='admin' antes de anular
--    BACKEND-02 · Verificar caja abierta antes de vender
--    BACKEND-03 · Acumular venta_total y coste_total en memoria
--    BACKEND-04 · Verificar stock completo del pedido
--    BACKEND-05 · Generar PDF/ticket y enviar por WhatsApp
--    BACKEND-08 · Envolver en transacción: BEGIN→pasos→COMMIT
-- ============================================================

-- ============================================================
--  CONTRATOS DE ENDPOINTS
-- ============================================================

-- ┌─────────────────────────────────────────────────────────┐
-- │ GET /api/caja/estado                                    │
-- │ RF-01.5 · Verificar caja abierta (guard del POS)        │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ PARAMS  : ninguno                                       │
-- │ RESPONSE 200:                                           │
-- │   { abierta: boolean,                                   │
-- │     sesion_caja_id: number | null,                      │
-- │     monto_inicial: number | null,                       │
-- │     fecha_apertura: string | null }                     │
-- │ ERRORES : ninguno (siempre devuelve 200)                │
-- │ NOTA    : frontend bloquea el POS si abierta=false      │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ GET /api/platos                                         │
-- │ RF-01.1+01.2 · Menú completo para pantalla POS         │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ PARAMS  : ninguno                                       │
-- │ RESPONSE 200:                                           │
-- │   { platos: [                                           │
-- │     { plato_id: number, nombre: string,                 │
-- │       precio_venta: number,                             │
-- │       costo_unitario_plato: number,                     │
-- │       margen: number }] }                               │
-- │ NOTA    : usado por el POS para armar pedido            │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ POST /api/ventas                                        │
-- │ RF-01.1→01.4 · Confirmar venta completa                │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ BODY:                                                   │
-- │   { metodo_pago: 'efectivo'|'yape'|'transferencia',    │
-- │     canal: 'mostrador'|'whatsapp',                      │
-- │     items: [{ plato_id: number, cantidad: number }] }   │
-- │ RESPONSE 201:                                           │
-- │   { venta_id: number, venta_total: number,             │
-- │     coste_total: number, ganancia: number,              │
-- │     metodo_pago: string, fecha_hora: string }           │
-- │ ERRORES :                                               │
-- │   409 · caja no abierta (RN-1)                         │
-- │   409 · stock insuficiente para [insumo] (RN-2)        │
-- │   422 · items vacíos / cantidad <= 0                    │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ GET /api/ventas/:id/ticket                              │
-- │ RF-01.6 · Datos del ticket de venta                    │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ PARAMS  : id (number) — venta_id                       │
-- │ RESPONSE 200:                                           │
-- │   { nro_venta: number, fecha_hora: string,              │
-- │     canal: string, metodo_pago: string,                 │
-- │     venta_total: number, estado: string,                │
-- │     items: [{ plato: string, cantidad: number,          │
-- │              precio_unitario: number,                   │
-- │              subtotal: number }] }                      │
-- │ ERRORES : 404 · venta no existe                        │
-- │ NOTA    : backend genera PDF a partir de este JSON      │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ POST /api/ventas/:id/anular                             │
-- │ RF-01.7 · Anular venta (solo admin)                    │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : rol='admin'                                   │
-- │ PARAMS  : id (number) — venta_id                       │
-- │ BODY    : {} (vacío, el usuario lo toma del token)      │
-- │ RESPONSE 200:                                           │
-- │   { venta_id: number, estado: 'anulada',               │
-- │     fecha_anulacion: string,                            │
-- │     stock_revertido: true }                             │
-- │ ERRORES :                                               │
-- │   403 · usuario no es admin                            │
-- │   404 · venta no existe                                 │
-- │   409 · venta ya está anulada                          │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ GET /api/ventas                                         │
-- │ RF-01.8 · Historial de ventas del día                  │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ QUERY   : fecha=YYYY-MM-DD (default: hoy)              │
-- │           estado='activa'|'anulada'|'todas' (def: todas)│
-- │ RESPONSE 200:                                           │
-- │   { ventas: [                                           │
-- │     { nro_venta: number, fecha_hora: string,            │
-- │       canal: string, metodo_pago: string,               │
-- │       venta_total: number, ganancia: number,            │
-- │       estado: string }] }                               │
-- │ ERRORES : 400 · fecha inválida                         │
-- └─────────────────────────────────────────────────────────┘


-- ────────────────────────────────────────────────────────────
-- RF-01.5 · Verificar que hay caja abierta
-- Llamar al inicio de cada sesión de venta.
-- Si devuelve NULL → bloquear UI (BACKEND-02).
-- ────────────────────────────────────────────────────────────
SELECT id AS sesion_caja_id, monto_inicial, fecha_apertura
FROM sesiones_caja
WHERE estado = 'abierta'
LIMIT 1;


-- ────────────────────────────────────────────────────────────
-- RF-01.1 + RF-01.2 · Obtener precio y costo de un plato
-- Usado para armar el pedido en memoria (BACKEND-03).
-- $1 = plato_id
-- ────────────────────────────────────────────────────────────
SELECT
    pl.id              AS plato_id,
    pl.nombre,
    pl.precio_venta,
    COALESCE(SUM(r.cantidad * p.costo_unitario), 0) AS costo_unitario_plato
FROM platos pl
LEFT JOIN recetas  r ON r.plato_id  = pl.id
LEFT JOIN productos p ON p.id       = r.producto_id
WHERE pl.id = $1
  AND pl.activo = TRUE
GROUP BY pl.id, pl.nombre, pl.precio_venta;


-- ────────────────────────────────────────────────────────────
-- RF-01.1 + RF-02.4 · Verificar stock para un plato
-- Devuelve filas solo si HAY insumos insuficientes.
-- Sin filas = stock OK para agregar el plato.
-- $1 = plato_id, $2 = cantidad solicitada
-- ────────────────────────────────────────────────────────────
SELECT
    p.id              AS producto_id,
    p.nombre          AS insumo,
    p.stock_actual,
    (r.cantidad * $2) AS cantidad_requerida
FROM recetas r
JOIN productos p ON p.id = r.producto_id
WHERE r.plato_id = $1
  AND p.stock_actual < (r.cantidad * $2);


-- ────────────────────────────────────────────────────────────
-- RF-01.1 · RF-01.2 · RF-01.3 · RF-01.4
-- Confirmar venta: insertar cabecera
-- venta_total y coste_total calculados en backend (BACKEND-03).
-- $1=sesion_caja_id, $2=usuario_id, $3=metodo_pago,
-- $4=venta_total, $5=coste_total, $6=canal
-- ────────────────────────────────────────────────────────────
INSERT INTO ventas (sesion_caja_id, usuario_id, metodo_pago, venta_total, coste_total, canal)
VALUES ($1, $2, $3, $4, $5, $6)
RETURNING id;


-- ────────────────────────────────────────────────────────────
-- RF-01.1 · RF-01.3 · Insertar línea de detalle
-- Ejecutar una vez por cada plato del pedido.
-- $1=venta_id, $2=plato_id, $3=cantidad,
-- $4=precio_unitario, $5=costo_unitario_plato
-- ────────────────────────────────────────────────────────────
INSERT INTO detalle_venta (venta_id, plato_id, cantidad, precio_unitario, costo_unitario)
VALUES ($1, $2, $3, $4, $5);


-- ────────────────────────────────────────────────────────────
-- RF-02.3 · Descontar stock al confirmar venta — Paso A
-- Ejecutar en transacción tras insertar el detalle (BACKEND-08).
-- $1 = venta_id
-- ────────────────────────────────────────────────────────────
UPDATE productos
SET stock_actual = stock_actual - insumos.total_usado
FROM (
    SELECT r.producto_id, SUM(r.cantidad * dv.cantidad) AS total_usado
    FROM detalle_venta dv
    JOIN recetas r ON r.plato_id = dv.plato_id
    WHERE dv.venta_id = $1
    GROUP BY r.producto_id
) AS insumos
WHERE productos.id = insumos.producto_id;


-- RF-02.3 · Insertar kardex tras descontar stock — Paso B
-- Ejecutar inmediatamente después del UPDATE de stock.
-- $1 = venta_id
-- ────────────────────────────────────────────────────────────
INSERT INTO kardex (producto_id, tipo, cantidad, saldo_resultante, referencia_tipo, referencia_id)
SELECT
    insumos.producto_id,
    'salida',
    -insumos.total_usado,
    p.stock_actual,
    'venta',
    $1
FROM (
    SELECT r.producto_id, SUM(r.cantidad * dv.cantidad) AS total_usado
    FROM detalle_venta dv
    JOIN recetas r ON r.plato_id = dv.plato_id
    WHERE dv.venta_id = $1
    GROUP BY r.producto_id
) AS insumos
JOIN productos p ON p.id = insumos.producto_id;


-- ────────────────────────────────────────────────────────────
-- RF-01.6 · Datos para generar ticket
-- El backend genera PDF/imagen (BACKEND-05).
-- $1 = venta_id
-- ────────────────────────────────────────────────────────────
SELECT
    v.id            AS nro_venta,
    v.fecha_hora,
    v.canal,
    v.metodo_pago,
    v.venta_total,
    v.coste_total,
    v.ganancia,
    v.estado,
    pl.nombre       AS plato,
    dv.cantidad,
    dv.precio_unitario,
    dv.subtotal
FROM ventas v
JOIN detalle_venta dv ON dv.venta_id = v.id
JOIN platos pl        ON pl.id       = dv.plato_id
WHERE v.id = $1
ORDER BY dv.id;


-- ────────────────────────────────────────────────────────────
-- RF-01.7 · Anular venta — 3 pasos en transacción (BACKEND-08)
-- Prerrequisito: BACKEND-01 verifica rol='admin'.
-- $1 = venta_id, $2 = usuario_id del admin

-- Paso A: marcar como anulada
-- ────────────────────────────────────────────────────────────
UPDATE ventas
SET estado          = 'anulada',
    anulado_por     = $2,
    fecha_anulacion = NOW()
WHERE id = $1
  AND estado = 'activa';

-- Paso B: devolver stock
UPDATE productos
SET stock_actual = stock_actual + insumos.total_usado
FROM (
    SELECT r.producto_id, SUM(r.cantidad * dv.cantidad) AS total_usado
    FROM detalle_venta dv
    JOIN recetas r ON r.plato_id = dv.plato_id
    WHERE dv.venta_id = $1
    GROUP BY r.producto_id
) AS insumos
WHERE productos.id = insumos.producto_id;

-- Paso C: kardex reversa
INSERT INTO kardex (producto_id, tipo, cantidad, saldo_resultante, referencia_tipo, referencia_id, notas)
SELECT
    insumos.producto_id,
    'entrada',
    insumos.total_usado,
    p.stock_actual,
    'venta',
    $1,
    'Reversa por anulación de venta'
FROM (
    SELECT r.producto_id, SUM(r.cantidad * dv.cantidad) AS total_usado
    FROM detalle_venta dv
    JOIN recetas r ON r.plato_id = dv.plato_id
    WHERE dv.venta_id = $1
    GROUP BY r.producto_id
) AS insumos
JOIN productos p ON p.id = insumos.producto_id;


-- ────────────────────────────────────────────────────────────
-- RF-01.8 · Historial de ventas del día con filtro de estado
-- $1 = fecha (DATE), $2 = estado ('activa'|'anulada'|'todas')
-- ────────────────────────────────────────────────────────────
SELECT
    v.id            AS nro_venta,
    v.fecha_hora,
    v.canal,
    v.metodo_pago,
    v.venta_total,
    v.ganancia,
    v.estado
FROM ventas v
WHERE DATE(v.fecha_hora) = $1
  AND ($2 = 'todas' OR v.estado = $2)
ORDER BY v.fecha_hora DESC;
