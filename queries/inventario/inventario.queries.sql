-- ============================================================
--  FEATURE: inventario
--  Capa: infrastructure / ProductoRepositoryPg
--  RF satisfechos: RF-02.1, RF-02.2, RF-02.3 (stock),
--                  RF-02.4, RF-02.5, RF-02.6, RF-02.7,
--                  RF-02.8, RF-02.9
--  Reglas de negocio aplicadas: RN-2, RN-4, RN-8
--
--  RESPONSABILIDADES DEL BACKEND (capa application):
--    BACKEND-04 · Verificar stock total del pedido (multi-plato)
--    BACKEND-06 · Decidir frecuencia de la alerta de stock mínimo
--    BACKEND-07 · Decidir días de anticipación en alerta vencimiento
--    BACKEND-08 · Envolver conversión y compras en transacción
-- ============================================================

-- ============================================================
--  CONTRATOS DE ENDPOINTS
-- ============================================================

-- ┌─────────────────────────────────────────────────────────┐
-- │ GET /api/productos                                      │
-- │ RF-02.1 · Listar inventario completo                   │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ QUERY   : categoria='pollo_entero'|'presa'|... (opcional)│
-- │ RESPONSE 200:                                           │
-- │   { productos: [                                        │
-- │     { id: number, nombre: string, categoria: string,    │
-- │       unidad: string, stock_actual: number,             │
-- │       stock_minimo: number, costo_unitario: number,     │
-- │       estado_stock: 'ok'|'bajo'|'critico' }] }          │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ POST /api/productos                                     │
-- │ RF-02.1 · Crear producto en inventario                 │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : rol='admin'                                   │
-- │ BODY:                                                   │
-- │   { nombre: string, categoria: string, unidad: string,  │
-- │     stock_inicial: number, stock_minimo: number,        │
-- │     costo_unitario: number }                            │
-- │ RESPONSE 201:                                           │
-- │   { id: number, nombre: string }                        │
-- │ ERRORES : 422 · campos requeridos faltantes            │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ PATCH /api/productos/:id                                │
-- │ RF-02.1 · Editar producto                              │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : rol='admin'                                   │
-- │ PARAMS  : id (number)                                   │
-- │ BODY    : { nombre?, unidad?, stock_minimo?,            │
-- │              costo_unitario? }                          │
-- │ RESPONSE 200:                                           │
-- │   { id: number, nombre: string, updated: true }         │
-- │ ERRORES : 404 · producto no existe                     │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ POST /api/inventario/conversion                         │
-- │ RF-02.2 · Convertir pollos enteros a presas (RN-4)     │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ BODY    : { cantidad_pollos: number }                   │
-- │ RESPONSE 200:                                           │
-- │   { pollos_descontados: number,                         │
-- │     presas_generadas: number,                           │
-- │     stock_pollos_restante: number,                      │
-- │     stock_presas_actual: number }                       │
-- │ ERRORES :                                               │
-- │   409 · stock pollos insuficiente                      │
-- │   422 · cantidad_pollos <= 0                           │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ POST /api/inventario/compras                            │
-- │ RF-02.5 · Registrar compra de insumo                   │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ BODY:                                                   │
-- │   { producto_id: number, cantidad: number,              │
-- │     monto_total: number,                                │
-- │     metodo_pago: 'efectivo'|'yape'|'transferencia',    │
-- │     concepto: string,                                   │
-- │     fecha_vencimiento?: string }   ← solo gaseosas     │
-- │ RESPONSE 201:                                           │
-- │   { stock_nuevo: number, egreso_id: number,             │
-- │     lote_id?: number }                                  │
-- │ ERRORES :                                               │
-- │   409 · caja no abierta                                │
-- │   422 · fecha_vencimiento requerida para gaseosas      │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ POST /api/inventario/mermas                             │
-- │ RF-02.6 · Registrar merma (solo admin)                 │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : rol='admin'                                   │
-- │ BODY:                                                   │
-- │   { producto_id: number, cantidad: number,              │
-- │     motivo: 'vencimiento'|'deterioro'|'error' }         │
-- │ RESPONSE 201:                                           │
-- │   { merma_id: number, costo_perdida: number,            │
-- │     stock_nuevo: number }                               │
-- │ ERRORES :                                               │
-- │   403 · usuario no es admin                            │
-- │   409 · cantidad > stock_actual                        │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ GET /api/productos/:id/kardex                           │
-- │ RF-02.7 · Kardex de movimientos de un producto         │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ PARAMS  : id (number)                                   │
-- │ QUERY   : desde=YYYY-MM-DD, hasta=YYYY-MM-DD           │
-- │           (default: últimos 7 días)                     │
-- │ RESPONSE 200:                                           │
-- │   { producto_id: number, movimientos: [                 │
-- │     { fecha_hora: string, tipo: string,                 │
-- │       cantidad: number, saldo_resultante: number,       │
-- │       referencia_tipo: string, referencia_id: number,   │
-- │       notas: string | null }] }                         │
-- │ ERRORES : 404 · producto no existe                     │
-- └─────────────────────────────────────────────────────────┘

-- ┌─────────────────────────────────────────────────────────┐
-- │ GET /api/inventario/alertas                             │
-- │ RF-02.8+RN-8 · Alertas de stock bajo y vencimientos    │
-- ├─────────────────────────────────────────────────────────┤
-- │ AUTH    : cualquier rol autenticado                     │
-- │ PARAMS  : ninguno                                       │
-- │ RESPONSE 200:                                           │
-- │   { stock_bajo: [                                       │
-- │     { id, nombre, stock_actual, stock_minimo }],        │
-- │     proximos_a_vencer: [                                │
-- │     { nombre, cantidad, fecha_vencimiento,              │
-- │       dias_restantes }] }                               │
-- │ NOTA    : días anticipación vencimiento configurable    │
-- │           en backend (BACKEND-07, default 7 días)       │
-- └─────────────────────────────────────────────────────────┘


-- ────────────────────────────────────────────────────────────
-- RF-02.1 · Listar productos del inventario
-- ────────────────────────────────────────────────────────────
SELECT id, nombre, categoria, unidad, stock_actual, stock_minimo, costo_unitario, activo
FROM productos
ORDER BY categoria, nombre;


-- ────────────────────────────────────────────────────────────
-- RF-02.1 · Crear producto
-- $1=nombre, $2=categoria, $3=unidad,
-- $4=stock_actual, $5=stock_minimo, $6=costo_unitario
-- ────────────────────────────────────────────────────────────
INSERT INTO productos (nombre, categoria, unidad, stock_actual, stock_minimo, costo_unitario)
VALUES ($1, $2, $3, $4, $5, $6)
RETURNING id;


-- ────────────────────────────────────────────────────────────
-- RF-02.1 · Editar producto
-- $1=id, $2=nombre, $3=unidad, $4=stock_minimo, $5=costo_unitario
-- ────────────────────────────────────────────────────────────
UPDATE productos
SET nombre         = $2,
    unidad         = $3,
    stock_minimo   = $4,
    costo_unitario = $5
WHERE id = $1;


-- ────────────────────────────────────────────────────────────
-- RF-02.2 · Conversión pollo → presas (RN-4: 1 pollo = 8 presas)
-- Backend valida que stock pollos >= $1 antes de ejecutar.
-- Todo en transacción (BACKEND-08).
-- $1 = cantidad de pollos a convertir

-- Paso A: descontar pollos
-- ────────────────────────────────────────────────────────────
UPDATE productos
SET stock_actual = stock_actual - $1
WHERE categoria = 'pollo_entero'
RETURNING id, stock_actual;

-- Paso B: sumar presas
UPDATE productos
SET stock_actual = stock_actual + ($1 * 8)
WHERE categoria = 'presa'
RETURNING id, stock_actual;

-- Paso C: kardex salida pollos
INSERT INTO kardex (producto_id, tipo, cantidad, saldo_resultante, referencia_tipo, notas)
SELECT id, 'salida', -$1, stock_actual, 'produccion',
       'Procesado ' || $1 || ' pollo(s) → ' || ($1 * 8) || ' presas'
FROM productos WHERE categoria = 'pollo_entero';

-- Paso D: kardex entrada presas
INSERT INTO kardex (producto_id, tipo, cantidad, saldo_resultante, referencia_tipo, notas)
SELECT id, ($1 * 8), stock_actual, 'produccion',
       'Producción desde ' || $1 || ' pollo(s) entero(s)'
FROM productos WHERE categoria = 'presa';


-- ────────────────────────────────────────────────────────────
-- RF-02.5 · Registrar compra de insumo — 3 pasos en transacción
-- $1=producto_id, $2=cantidad, $3=sesion_caja_id,
-- $4=usuario_id, $5=monto_total, $6=metodo_pago, $7=concepto

-- Paso A: actualizar stock
-- ────────────────────────────────────────────────────────────
UPDATE productos
SET stock_actual = stock_actual + $2
WHERE id = $1
RETURNING stock_actual;

-- Paso B: kardex entrada
INSERT INTO kardex (producto_id, tipo, cantidad, saldo_resultante, referencia_tipo, notas)
SELECT $1, 'entrada', $2, stock_actual, 'compra', $7
FROM productos WHERE id = $1;

-- Paso C: egreso en caja
INSERT INTO salidas_caja (sesion_caja_id, usuario_id, tipo, concepto, monto, metodo_pago, producto_id, cantidad_comprada)
VALUES ($3, $4, 'egreso', $7, $5, $6, $1, $2)
RETURNING id;


-- ────────────────────────────────────────────────────────────
-- RF-02.5 (RN-8) · Registrar lote de gaseosas con vencimiento
-- Ejecutar ADEMÁS de los 3 pasos de compra cuando el producto
-- es de categoría 'gaseosa'.
-- $1=producto_id, $2=cantidad, $3=fecha_vencimiento (DATE)
-- ────────────────────────────────────────────────────────────
INSERT INTO lotes_gaseosa (producto_id, cantidad, fecha_vencimiento)
VALUES ($1, $2, $3)
RETURNING id;


-- ────────────────────────────────────────────────────────────
-- RF-02.6 · Registrar merma — 3 pasos en transacción
-- Prerrequisito: BACKEND-01 verifica rol='admin'.
-- $1=producto_id, $2=cantidad, $3=motivo, $4=usuario_id

-- Paso A: insertar merma (costo calculado en DB)
-- ────────────────────────────────────────────────────────────
INSERT INTO mermas (producto_id, cantidad, motivo, registrado_por, costo_perdida)
SELECT $1, $2, $3, $4, ($2 * costo_unitario)
FROM productos WHERE id = $1
RETURNING id, costo_perdida;

-- Paso B: descontar stock
UPDATE productos
SET stock_actual = stock_actual - $2
WHERE id = $1
RETURNING stock_actual;

-- Paso C: kardex merma
INSERT INTO kardex (producto_id, tipo, cantidad, saldo_resultante, referencia_tipo, notas)
SELECT $1, 'merma', -$2, stock_actual, 'merma', 'Motivo: ' || $3
FROM productos WHERE id = $1;


-- ────────────────────────────────────────────────────────────
-- RF-02.7 · Kardex de un producto por rango de fechas
-- $1=producto_id, $2=fecha_inicio (DATE), $3=fecha_fin (DATE)
-- ────────────────────────────────────────────────────────────
SELECT
    k.fecha_hora,
    k.tipo,
    k.cantidad,
    k.saldo_resultante,
    k.referencia_tipo,
    k.referencia_id,
    k.notas
FROM kardex k
WHERE k.producto_id = $1
  AND k.fecha_hora::DATE BETWEEN $2 AND $3
ORDER BY k.fecha_hora ASC;


-- ────────────────────────────────────────────────────────────
-- RF-02.8 · Productos por debajo del stock mínimo
-- El backend decide cuándo consultar (BACKEND-06).
-- ────────────────────────────────────────────────────────────
SELECT id, nombre, categoria, unidad, stock_actual, stock_minimo
FROM productos
WHERE activo = TRUE
  AND stock_actual <= stock_minimo
ORDER BY (stock_actual - stock_minimo) ASC;


-- ────────────────────────────────────────────────────────────
-- RF-02.9 · Vista general de stock con estado semáforo
-- El frontend interpreta 'critico'/'bajo'/'ok' para colorear.
-- ────────────────────────────────────────────────────────────
SELECT
    id,
    nombre,
    categoria,
    unidad,
    stock_actual,
    stock_minimo,
    costo_unitario,
    CASE
        WHEN stock_actual <= 0            THEN 'critico'
        WHEN stock_actual <= stock_minimo THEN 'bajo'
        ELSE                                   'ok'
    END AS estado_stock
FROM productos
WHERE activo = TRUE
ORDER BY
    CASE WHEN stock_actual <= 0            THEN 1
         WHEN stock_actual <= stock_minimo THEN 2
         ELSE 3
    END, nombre;


-- ────────────────────────────────────────────────────────────
-- RN-8 · Alerta de gaseosas próximas a vencer
-- El backend decide los días de anticipación (BACKEND-07).
-- $1 = días de anticipación (ej: 7)
-- ────────────────────────────────────────────────────────────
SELECT
    p.nombre,
    lg.cantidad,
    lg.fecha_vencimiento,
    (lg.fecha_vencimiento - CURRENT_DATE) AS dias_restantes
FROM lotes_gaseosa lg
JOIN productos p ON p.id = lg.producto_id
WHERE lg.activo = TRUE
  AND lg.fecha_vencimiento <= CURRENT_DATE + ($1 || ' days')::INTERVAL
ORDER BY lg.fecha_vencimiento ASC;


-- ────────────────────────────────────────────────────────────
-- UTILIDAD · Platos activos con costo y margen
-- Usar en pantalla POS para mostrar el menú.
-- ────────────────────────────────────────────────────────────
SELECT
    pl.id,
    pl.nombre,
    pl.precio_venta,
    COALESCE(SUM(r.cantidad * p.costo_unitario), 0) AS costo_plato,
    pl.precio_venta - COALESCE(SUM(r.cantidad * p.costo_unitario), 0) AS margen
FROM platos pl
LEFT JOIN recetas   r ON r.plato_id  = pl.id
LEFT JOIN productos p ON p.id        = r.producto_id
WHERE pl.activo = TRUE
GROUP BY pl.id, pl.nombre, pl.precio_venta
ORDER BY pl.nombre;
