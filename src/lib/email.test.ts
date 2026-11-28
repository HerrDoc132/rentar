import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  send: vi.fn(async () => ({ id: 'email-1' })),
  Resend: vi.fn(),
}));

vi.mock('resend', () => {
  m.Resend.mockImplementation(function () {
    return { emails: { send: m.send } };
  });
  return { Resend: m.Resend };
});

import { enviarCorreo } from './email';

describe('lib/email', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.RESEND_API_KEY = 're_test_key';
    process.env.EMAIL_FROM = 'RentAr <no-reply@ejemplo.com>';
  });

  afterEach(() => {
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
  });

  it('envía el correo con el remitente configurado', async () => {
    await enviarCorreo({
      para: 'ana@test.com',
      asunto: 'Recuperá tu contraseña',
      html: '<p>Hola</p>',
    });

    expect(m.Resend).toHaveBeenCalledWith('re_test_key');
    expect(m.send).toHaveBeenCalledWith({
      from: 'RentAr <no-reply@ejemplo.com>',
      to: ['ana@test.com'],
      subject: 'Recuperá tu contraseña',
      html: '<p>Hola</p>',
    });
  });

  it('falla si falta la configuración sin imprimir secretos', async () => {
    delete process.env.RESEND_API_KEY;

    await expect(enviarCorreo({ para: 'a@b.com', asunto: 'x', html: 'x' }))
      .rejects.toThrow('Configuración de correo incompleta.');
    expect(m.send).not.toHaveBeenCalled();
  });
});
