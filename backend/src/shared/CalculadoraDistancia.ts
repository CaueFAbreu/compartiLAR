export interface Coordenada {
  latitude: number;
  longitude: number;
}

const RAIO_TERRA_METROS = 6_371_000;
/** RN02: velocidade média de caminhada de 80 m/min (cerca de 4,8 km/h). */
const VELOCIDADE_CAMINHADA_M_POR_MIN = 80;
const METROS_POR_GRAU_LATITUDE = 111_320;
/** US08: o ponto exibido fica a esta distância do real, dentro do raio de ~300 m mostrado no mapa. */
const DESLOCAMENTO_MIN_M = 80;
const DESLOCAMENTO_MAX_M = 250;

const paraRadianos = (graus: number) => (graus * Math.PI) / 180;

/** Gerador pseudoaleatório determinístico (mulberry32): mesma semente, mesma sequência. */
function geradorDeterministico(semente: number) {
  let estado = semente >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class CalculadoraDistancia {
  /**
   * Distância em linha reta (fórmula de haversine), arredondada para metros.
   * Substitui, no MVP, a rota a pé do Serviço de Mapas prevista na RN02.
   */
  static haversineMetros(a: Coordenada, b: Coordenada): number {
    const dLat = paraRadianos(b.latitude - a.latitude);
    const dLon = paraRadianos(b.longitude - a.longitude);
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(paraRadianos(a.latitude)) * Math.cos(paraRadianos(b.latitude)) * Math.sin(dLon / 2) ** 2;
    return Math.round(2 * RAIO_TERRA_METROS * Math.asin(Math.sqrt(h)));
  }

  /** RN02: distância ÷ 80 m/min, arredondada para o minuto mais próximo (1.200 m → 15 min). */
  static tempoAPeMinutos(metros: number): number {
    if (metros < 0) throw new RangeError('A distância não pode ser negativa.');
    return Math.round(metros / VELOCIDADE_CAMINHADA_M_POR_MIN);
  }

  /**
   * US08: ponto aproximado para exibir no mapa antes do aceite do interesse.
   * O deslocamento depende só da semente (o id da moradia), então é sempre o mesmo para o
   * mesmo anúncio: recarregar a página não "revela" o ponto real pela média de várias posições.
   */
  static aproximar(c: Coordenada, semente: number): Coordenada {
    const aleatorio = geradorDeterministico(semente);
    const distancia = DESLOCAMENTO_MIN_M + aleatorio() * (DESLOCAMENTO_MAX_M - DESLOCAMENTO_MIN_M);
    const angulo = aleatorio() * 2 * Math.PI;
    const dLat = (distancia * Math.cos(angulo)) / METROS_POR_GRAU_LATITUDE;
    const dLon = (distancia * Math.sin(angulo)) / (METROS_POR_GRAU_LATITUDE * Math.cos(paraRadianos(c.latitude)));
    return { latitude: c.latitude + dLat, longitude: c.longitude + dLon };
  }
}
