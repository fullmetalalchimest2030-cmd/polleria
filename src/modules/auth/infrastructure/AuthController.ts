import { Request, Response } from 'express';
import { BaseController } from '../../../shared/infrastructure/http/BaseController';
import { LoginUseCase } from '../application/LoginUseCase';
import { CrearUsuarioUseCase } from '../application/CrearUsuarioUseCase';
import { ListarUsuariosUseCase } from '../application/ListarUsuariosUseCase';
import { DesactivarUsuarioUseCase } from '../application/DesactivarUsuarioUseCase';
import { CambiarPasswordUseCase } from '../application/CambiarPasswordUseCase';
import {
  CredencialesInvalidasError,
  UsuarioInactivoError,
  UsuarioNoEncontradoError,
  NombreUsuarioDuplicadoError,
  AutoDesactivacionError,
  CambioPasswordNoAutorizadoError,
  PasswordDemasiadoCortaError,
} from '../domain/errors/AuthErrors';
import { esRolValido } from '../domain/Rol';

export class AuthController extends BaseController {
  constructor(
    private readonly login: LoginUseCase,
    private readonly crearUsuario: CrearUsuarioUseCase,
    private readonly listarUsuarios: ListarUsuariosUseCase,
    private readonly desactivarUsuario: DesactivarUsuarioUseCase,
    private readonly cambiarPassword: CambiarPasswordUseCase,
  ) {
    super();
  }

  async execute(_req: Request, _res: Response): Promise<void> {}

  private handleError(res: Response, err: unknown): void {
    if (err instanceof CredencialesInvalidasError) {
      res.status(401).json({ error: (err as Error).message });
    } else if (err instanceof UsuarioInactivoError) {
      res.status(403).json({ error: (err as Error).message });
    } else if (err instanceof UsuarioNoEncontradoError) {
      this.notFound(res, (err as Error).message);
    } else if (err instanceof NombreUsuarioDuplicadoError) {
      this.conflict(res, (err as Error).message);
    } else if (
      err instanceof AutoDesactivacionError ||
      err instanceof CambioPasswordNoAutorizadoError
    ) {
      this.forbidden(res, (err as Error).message);
    } else if (err instanceof PasswordDemasiadoCortaError) {
      res.status(422).json({ success: false, message: (err as Error).message });
    } else {
      this.serverError(res, err);
    }
  }

  // ── POST /api/auth/login ─────────────────────────────────────
  loginHandler = async (req: Request, res: Response): Promise<void> => {
    try {
      const { nombre, password } = req.body as Record<string, unknown>;

      if (!nombre || typeof nombre !== 'string') {
        this.badRequest(res, 'nombre es requerido');
        return;
      }
      if (!password || typeof password !== 'string') {
        this.badRequest(res, 'password es requerido');
        return;
      }

      const resultado = await this.login.execute({ nombre, password });
      this.ok(res, resultado);
    } catch (err) {
      this.handleError(res, err);
    }
  };

  // ── POST /api/auth/usuarios ──────────────────────────────────
  crearHandler = async (req: Request, res: Response): Promise<void> => {
    try {
      const { nombre, password, rol } = req.body as Record<string, unknown>;

      if (!nombre || typeof nombre !== 'string' || nombre.trim().length === 0) {
        this.badRequest(res, 'nombre es requerido');
        return;
      }
      if (!password || typeof password !== 'string') {
        this.badRequest(res, 'password es requerido');
        return;
      }
      if (!esRolValido(rol)) {
        res.status(422).json({ success: false, message: 'rol inválido. Válidos: admin, cajero' });
        return;
      }

      const resultado = await this.crearUsuario.execute({
        nombre: nombre.trim(),
        password,
        rol,
      });

      this.created(res, resultado);
    } catch (err) {
      this.handleError(res, err);
    }
  };

  // ── GET /api/auth/usuarios ───────────────────────────────────
  listarHandler = async (_req: Request, res: Response): Promise<void> => {
    try {
      const resultado = await this.listarUsuarios.execute();
      this.ok(res, resultado);
    } catch (err) {
      this.serverError(res, err);
    }
  };

  // ── PATCH /api/auth/usuarios/:id/desactivar ──────────────────
  desactivarHandler = async (req: Request, res: Response): Promise<void> => {
    try {
      const idObjetivo = parseInt(req.params.id, 10);
      if (isNaN(idObjetivo) || idObjetivo <= 0) {
        this.badRequest(res, 'id debe ser un número entero positivo');
        return;
      }

      const adminId = req.usuario!.id;

      const resultado = await this.desactivarUsuario.execute({ idObjetivo, adminId });
      this.ok(res, resultado);
    } catch (err) {
      this.handleError(res, err);
    }
  };

  // ── POST /api/auth/usuarios/:id/cambiar-password ─────────────
  cambiarPasswordHandler = async (req: Request, res: Response): Promise<void> => {
    try {
      const idObjetivo = parseInt(req.params.id, 10);
      if (isNaN(idObjetivo) || idObjetivo <= 0) {
        this.badRequest(res, 'id debe ser un número entero positivo');
        return;
      }

      const { password_nuevo } = req.body as Record<string, unknown>;
      if (!password_nuevo || typeof password_nuevo !== 'string') {
        this.badRequest(res, 'password_nuevo es requerido');
        return;
      }

      const resultado = await this.cambiarPassword.execute({
        idObjetivo,
        passwordNuevo: password_nuevo,
        solicitanteId: req.usuario!.id,
        solicitanteRol: req.usuario!.rol,
      });

      this.ok(res, resultado);
    } catch (err) {
      this.handleError(res, err);
    }
  };
}
