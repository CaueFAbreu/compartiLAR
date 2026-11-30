import { CalculadoraDistancia } from './CalculadoraDistancia';

const santaMonica = { latitude: -18.9186, longitude: -48.2583 };
const umuarama = { latitude: -18.8843, longitude: -48.2589 };

describe('CalculadoraDistancia.haversineMetros', () => {
  it('retorna 0 para o mesmo ponto', () => {
    expect(CalculadoraDistancia.haversineMetros(santaMonica, santaMonica)).toBe(0);
  });

  it('calcula ~3,8 km entre os campi Santa Mônica e Umuarama', () => {
    const d = CalculadoraDistancia.haversineMetros(santaMonica, umuarama);
    expect(d).toBeGreaterThan(3700);
    expect(d).toBeLessThan(3900);
  });

  it('é simétrica', () => {
    expect(CalculadoraDistancia.haversineMetros(santaMonica, umuarama)).toBe(
      CalculadoraDistancia.haversineMetros(umuarama, santaMonica),
    );
  });

  it('1 grau de latitude vale ~111 km', () => {
    const d = CalculadoraDistancia.haversineMetros({ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 0 });
    expect(d).toBeCloseTo(111_195, -2);
  });
});

describe('CalculadoraDistancia.tempoAPeMinutos (RN02)', () => {
  it('segue o exemplo da RN02: 1.200 m → 15 min', () => {
    expect(CalculadoraDistancia.tempoAPeMinutos(1200)).toBe(15);
  });

  it('arredonda para o minuto mais próximo', () => {
    expect(CalculadoraDistancia.tempoAPeMinutos(119)).toBe(1);
    expect(CalculadoraDistancia.tempoAPeMinutos(120)).toBe(2);
  });

  it('retorna 0 para distância 0', () => {
    expect(CalculadoraDistancia.tempoAPeMinutos(0)).toBe(0);
  });

  it('rejeita distância negativa', () => {
    expect(() => CalculadoraDistancia.tempoAPeMinutos(-1)).toThrow(RangeError);
  });
});

describe('CalculadoraDistancia.aproximar (US08)', () => {
  it.each([1, 2, 3, 42, 1000])('desloca entre 80 e 250 m (semente %i)', (semente) => {
    const aprox = CalculadoraDistancia.aproximar(santaMonica, semente);
    const d = CalculadoraDistancia.haversineMetros(santaMonica, aprox);
    expect(d).toBeGreaterThanOrEqual(79);
    expect(d).toBeLessThanOrEqual(251);
  });

  it('é determinística: a mesma moradia cai sempre no mesmo ponto', () => {
    expect(CalculadoraDistancia.aproximar(santaMonica, 7)).toEqual(CalculadoraDistancia.aproximar(santaMonica, 7));
  });

  it('moradias diferentes recebem deslocamentos diferentes', () => {
    expect(CalculadoraDistancia.aproximar(santaMonica, 7)).not.toEqual(CalculadoraDistancia.aproximar(santaMonica, 8));
  });
});
