import { EstadoPipe, HoraPipe, horaParaApi, sumarDias } from './formato';

describe('formato', () => {
  it('muestra la hora en formato de 12 horas', () => {
    const pipe = new HoraPipe();
    expect(pipe.transform('08:00:00')).toBe('8:00 a. m.');
    expect(pipe.transform('12:30:00')).toBe('12:30 p. m.');
    expect(pipe.transform('00:15')).toBe('12:15 a. m.');
    expect(pipe.transform('14:05:00', 'numero')).toBe('2:05');
    expect(pipe.transform('14:05:00', 'periodo')).toBe('p. m.');
  });

  it('traduce los estados de la cita', () => {
    const pipe = new EstadoPipe();
    expect(pipe.transform('CONFIRMADA')).toBe('Confirmada');
    expect(pipe.transform(null)).toBe('Nueva');
  });

  it('envía la hora al backend sin segundos', () => {
    expect(horaParaApi('14:30:00')).toBe('14:30');
  });

  it('suma días cruzando el cambio de mes', () => {
    expect(sumarDias('2026-12-30', 3)).toBe('2027-01-02');
  });
});
