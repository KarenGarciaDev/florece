import { useState } from 'react';
import { View } from 'react-native';
import { Periodo } from '../../core/application/dtos';
import { MUESTRA_MINIMA, ResultadoBenford, Veredicto } from '../../core/domain/AuditorBenfordService';
import { Tarjeta, Texto } from '../design-system/atoms';
import { Barra, Segmentos } from '../design-system/molecules';
import { Pantalla } from '../design-system/organisms/Pantalla';
import { useTema } from '../design-system/theme/BusinessThemeProvider';
import { useEsAncho } from '../design-system/responsive';
import { colors, spacing } from '../design-system/tokens';
import { usePanel } from '../hooks/usePanel';

const PERIODOS = [
  { valor: 'hoy', titulo: 'Hoy' }, { valor: 'semana', titulo: 'Semana' },
  { valor: 'mes', titulo: 'Mes' }, { valor: 'anio', titulo: 'Año' },
] as const;

const VEREDICTOS: Record<Veredicto, string> = {
  muestra_insuficiente: `Faltan datos (mínimo ${MUESTRA_MINIMA})`,
  conforme: 'Sigue el patrón esperado',
  revisar: 'Conviene revisar',
  anomalia: 'Se aleja del patrón: revisa los registros',
};

function Auditoria({ a }: { a: ResultadoBenford }) {
  const ancho = useEsAncho();
  return (
    <Tarjeta style={ancho && { flexBasis: '30%', flexGrow: 1 }}>
      <Texto variante="accion">{a.fuente.toUpperCase()} · {a.muestra} datos</Texto>
      <Texto variante="detalle" color={colors.texto}>{VEREDICTOS[a.veredicto]}</Texto>
      {a.veredicto !== 'muestra_insuficiente' && a.observada.map((p, i) => (
        <Barra key={i} etiqueta={`Dígito ${i + 1} (${Math.round(a.esperada[i] * 100)}%)`} proporcion={p} valor={`${Math.round(p * 100)}%`} />
      ))}
    </Tarjeta>
  );
}

export function ReportesScreen() {
  const tema = useTema();
  const [periodo, setPeriodo] = useState<Periodo>('hoy');
  const { negocio, panel } = usePanel(periodo);
  const maximo = Math.max(panel?.totalVentas.centavos ?? 0, panel?.totalGastos.centavos ?? 0, 1);

  return (
    <Pantalla saludo={negocio.nombre} titulo="Informes" alertas={panel?.alertas ?? []}>
      <Segmentos opciones={PERIODOS} valor={periodo} onCambio={setPeriodo} />
      {panel && (
        <Tarjeta style={{ backgroundColor: tema.suave }}>
          <Barra etiqueta="Ingresos" proporcion={panel.totalVentas.centavos / maximo} valor={panel.totalVentas.formatear()} color={colors.verde} />
          <Barra etiqueta="Gastos" proporcion={panel.totalGastos.centavos / maximo} valor={panel.totalGastos.formatear()} color={colors.rosa} />
          <Texto variante="accion">Ganancia estimada</Texto>
          <Texto variante="dato" color={tema.acento}>{panel.ganancia.formatear()}</Texto>
        </Tarjeta>
      )}
      <Texto variante="titulo">Auditoría Ley de Benford</Texto>
      <Texto color={colors.texto}>Usa todo tu historial, se guarda sola y Flor la tiene en cuenta. Una diferencia no prueba fraude: precios fijos o redondeados también la causan.</Texto>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        {panel?.auditorias.map((a) => <Auditoria key={a.fuente} a={a} />)}
      </View>
    </Pantalla>
  );
}
