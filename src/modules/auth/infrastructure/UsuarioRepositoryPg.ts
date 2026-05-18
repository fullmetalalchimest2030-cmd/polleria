import { Pool } from 'pg';
import { UsuarioRepository, UsuarioLoginRow, UsuarioListaRow, UsuarioIdRow, UsuarioCreadoRow } from '../domain/UsuarioRepository';
import { Usuario } from '../domain/Usuario';

/**
 * Implementación PostgreSQL del repositorio de Usuarios.
 * Queries tomados de la sección 9 de auth_modulo_documentacion.txt.
 */
export class UsuarioRepositoryPg implements UsuarioRepository {
  constructor(private readonly pool: Pool) {}

  // ── AUTH-Q1 · Buscar por nombre (login) ─────────────────────
  async buscarPorNombre(nombre: string): Promise<UsuarioLoginRow | null> {
    const sql = `
      SELECT id, nombre, rol, password_hash
      FROM usuarios
      WHERE nombre = $1
        AND activo = TRUE
    `;
    const { rows } = await this.pool.query<UsuarioLoginRow>(sql, [nombre]);
    return rows.length > 0 ? rows[0] : null;
  }

  // ── AUTH-Q6 · Buscar por id ──────────────────────────────────
  async buscarPorId(id: number): Promise<UsuarioIdRow | null> {
    const sql = `
      SELECT id, nombre, rol, activo
      FROM usuarios
      WHERE id = $1
    `;
    const { rows } = await this.pool.query<UsuarioIdRow>(sql, [id]);
    return rows.length > 0 ? rows[0] : null;
  }

  // ── AUTH-Q2 · Crear usuario ──────────────────────────────────
  async crear(usuario: Usuario): Promise<UsuarioCreadoRow> {
    const sql = `
      INSERT INTO usuarios (nombre, password_hash, rol)
      VALUES ($1, $2, $3)
      RETURNING id, nombre, rol, activo, creado_en
    `;
    const { rows } = await this.pool.query<UsuarioCreadoRow>(sql, [
      usuario.nombre,
      usuario.props.passwordHash,
      usuario.rol,
    ]);
    return rows[0];
  }

  // ── AUTH-Q3 · Listar (sin password_hash) ────────────────────
  async listar(): Promise<UsuarioListaRow[]> {
    const sql = `
      SELECT id, nombre, rol, activo, creado_en
      FROM usuarios
      ORDER BY rol, nombre
    `;
    const { rows } = await this.pool.query<UsuarioListaRow>(sql);
    return rows;
  }

  // ── AUTH-Q4 · Desactivar ─────────────────────────────────────
  async desactivar(
    id: number,
    adminId: number,
  ): Promise<{ id: number; activo: boolean } | null> {
    const sql = `
      UPDATE usuarios
      SET activo = FALSE
      WHERE id = $1
        AND id != $2
      RETURNING id, activo
    `;
    const { rows } = await this.pool.query<{ id: number; activo: boolean }>(sql, [id, adminId]);
    return rows.length > 0 ? rows[0] : null;
  }

  // ── AUTH-Q5 · Cambiar contraseña ─────────────────────────────
  async cambiarPassword(id: number, nuevoHash: string): Promise<{ id: number } | null> {
    const sql = `
      UPDATE usuarios
      SET password_hash = $1
      WHERE id = $2
        AND activo = TRUE
      RETURNING id
    `;
    const { rows } = await this.pool.query<{ id: number }>(sql, [nuevoHash, id]);
    return rows.length > 0 ? rows[0] : null;
  }
}
