export interface Coordenada {
  latitude: number;
  longitude: number;
}

const RAIO_TERRA_METROS = 6_371_000;
/** Velocidade média de caminhada: 80 m/min (4,8 km/h). */
const VELOCIDADE_CAMINHADA_M_POR_MIN = 80;

const paraRadianos = (graus: number) => (graus * Math.PI) / 180;

export class CalculadoraDistancia {
  /** Distância em linha reta (fórmula de haversine), arredondada para metros. */
  static haversineMetros(a: Coordenada, b: Coordenada): number {
    const dLat = paraRadianos(b.latitude - a.latitude);
    const dLon = paraRadianos(b.longitude - a.longitude);
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(paraRadianos(a.latitude)) * Math.cos(paraRadianos(b.latitude)) * Math.sin(dLon / 2) ** 2;
    return Math.round(2 * RAIO_TERRA_METROS * Math.asin(Math.sqrt(h)));
  }

  /** Tempo estimado a pé, em minutos inteiros (arredondado para cima). */
  static tempoAPeMinutos(metros: number): number {
    if (metros < 0) throw new RangeError('A distância não pode ser negativa.');
    return Math.ceil(metros / VELOCIDADE_CAMINHADA_M_POR_MIN);
  }
}
