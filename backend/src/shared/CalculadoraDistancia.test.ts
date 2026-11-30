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

describe('CalculadoraDistancia.tempoAPeMinutos', () => {
  it('arredonda para cima', () => {
    expect(CalculadoraDistancia.tempoAPeMinutos(81)).toBe(2);
  });

  it('retorna 0 para distância 0', () => {
    expect(CalculadoraDistancia.tempoAPeMinutos(0)).toBe(0);
  });

  it('rejeita distância negativa', () => {
    expect(() => CalculadoraDistancia.tempoAPeMinutos(-1)).toThrow(RangeError);
  });
});
