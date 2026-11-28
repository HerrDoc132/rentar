import { Resend } from 'resend';

export interface DatosCorreo {
  para: string;
  asunto: string;
  html: string;
}

/** Envía un correo con Resend. Las credenciales se leen solo del entorno del servidor. */
export async function enviarCorreo({ para, asunto, html }: DatosCorreo): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    throw new Error('Configuración de correo incompleta.');
  }

  const resend = new Resend(apiKey);
  await resend.emails.send({ from, to: [para], subject: asunto, html });
}
