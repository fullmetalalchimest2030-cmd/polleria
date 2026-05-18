import { UseCase } from '../../../../shared/application/UseCase';
import { VentaRepository } from '../../domain/VentaRepository';
import { MenuResponseDto, PlatoMenuDto } from '../dtos/VentasResponseDtos';

/**
 * RF-01.1+01.2 · Menú completo para la pantalla POS.
 * Incluye precio, costo calculado desde recetas y margen.
 */
export class ObtenerMenuUseCase implements UseCase<void, MenuResponseDto> {
  constructor(private readonly repo: VentaRepository) {}

  async execute(): Promise<MenuResponseDto> {
    const rows = await this.repo.obtenerMenu();

    const platos: PlatoMenuDto[] = rows.map((r) => {
      const precioVenta = parseFloat(r.precio_venta);
      const costoUnitarioPlato = parseFloat(r.costo_unitario_plato);
      return {
        platoId: r.plato_id,
        nombre: r.nombre,
        precioVenta,
        costoUnitarioPlato,
        margen: Math.round((precioVenta - costoUnitarioPlato) * 100) / 100,
      };
    });

    return { platos };
  }
}
