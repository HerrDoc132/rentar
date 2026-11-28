import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ReciboLink } from './ReciboLink';

describe('ReciboLink', () => {
  it('abre el PDF del recibo en una pestaña nueva', () => {
    render(<ReciboLink pagoId={7} pagado />);

    const enlace = screen.getByRole('link', { name: 'PDF' });
    expect(enlace).toHaveAttribute('href', '/api/pagos/7/recibo');
    expect(enlace).toHaveAttribute('target', '_blank');
    expect(enlace).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('no muestra enlace para pagos no cobrados', () => {
    render(<ReciboLink pagoId={7} pagado={false} />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });
});
