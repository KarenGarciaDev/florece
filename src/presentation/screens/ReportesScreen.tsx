import { useState } from 'react';
import { Periodo } from '../../core/application/dtos';
import { resumirFinanzas } from '../../core/domain/ResumenFinanciero';
import { Tarjeta, Texto } from '../design-system/atoms';
import { Barra, Fila, Segmentos } from '../design-system/molecules';
import { Pantalla } from '../design-system/organisms/Pantalla';
import { useTema } from '../design-system/theme/BusinessThemeProvider';
import { colors } from '../design-system/tokens';
import { usePanel } from '../hooks/usePanel';

const PERIODOS = [
  { valor: 'hoy', titulo: 'Hoy' }, { valor: 'semana', titulo: 'Semana' },
  { valor: 'mes', titulo: 'Mes' }, { valor: 'anio', titulo: 'Año' },
] as const;

export function ReportesScreen() {
  const tema = useTema();
  const [periodo, setPeriodo] = useState<Periodo>('hoy');
  const { negocio, panel } = usePanel(periodo);
  const maximo = Math.max(panel?.totalVentas.centavos ?? 0, panel?.totalGastos.centavos ?? 0, 1);
  const resumen = panel ? resumirFinanzas(panel) : null;

  return (
    <Pantalla saludo={negocio.nombre} titulo="Informes" alertas={panel?.alertas ?? []}>
      <Segmentos opciones={PERIODOS} valor={periodo} onCambio={setPeriodo} />
      {panel && resumen && (
        <>
          <Tarjeta style={{ backgroundColor: tema.suave }}>
            <Texto variante="titulo">Balance del período</Texto>
            <Barra etiqueta="Ingresos" proporcion={panel.totalVentas.centavos / maximo} valor={panel.totalVentas.formatear()} color={colors.verde} />
            <Barra etiqueta="Gastos" proporcion={panel.totalGastos.centavos / maximo} valor={panel.totalGastos.formatear()} color={colors.rosa} />
            <Texto variante="accion">Ganancia estimada</Texto>
            <Texto variante="dato" color={tema.acento}>{panel.ganancia.formatear()}</Texto>
          </Tarjeta>
          {resumen.margen !== null && (
            <Tarjeta>
              <Texto variante="titulo">Margen de ganancia</Texto>
              <Texto variante="dato" color={tema.acento}>{resumen.margen}%</Texto>
              <Texto variante="detalle" color={colors.texto}>{resumen.explicacionMargen}</Texto>
            </Tarjeta>
          )}
          <Tarjeta>
            <Texto variante="titulo">Lo más vendido</Texto>
            {!panel.masVendidos.length && <Texto variante="detalle" color={colors.texto}>Todavía no hay ventas en este período.</Texto>}
            {panel.masVendidos.map((v) => (
              <Fila key={v.concepto} titulo={v.concepto} detalle={`${v.unidades} ${v.unidades === 1 ? 'vendido' : 'vendidos'}`} valor={v.total.formatear()} />
            ))}
          </Tarjeta>
          <Tarjeta>
            <Texto variante="titulo">Para tener en cuenta</Texto>
            {resumen.avisos.map((a) => <Texto key={a} variante="accion">• {a}</Texto>)}
          </Tarjeta>
        </>
      )}
    </Pantalla>
  );
}
