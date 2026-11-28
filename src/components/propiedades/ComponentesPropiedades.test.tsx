import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PropiedadItem } from '@/features/propiedades/propiedadesSlice';
import { FiltrosPropiedades } from './FiltrosPropiedades';
import { Paginador } from './Paginador';
import { PropiedadCard } from './PropiedadCard';
import { PropiedadesGrid } from './PropiedadesGrid';

const propiedad: PropiedadItem = {
  id: 3,
  nombre: 'Casa Centro',
  direccion: 'Av. Siempre Viva 123',
  tipo: 'Casa',
  precioCentavos: 30000000,
  estado: 'disponible',
  habitaciones: 3,
  banos: 2,
  garage: true,
  propietarioId: 2,
  imagenSeed: null,
  imagenUrl: 'https://blob.vercel-storage.com/casa.png',
  creadoEn: null,
};

describe('PropiedadCard', () => {
  it('muestra los datos principales y la imagen', () => {
    render(<PropiedadCard propiedad={propiedad} />);

    expect(screen.getByText('Casa Centro')).toBeInTheDocument();
    expect(screen.getByText('Av. Siempre Viva 123')).toBeInTheDocument();
    expect(screen.getByText('3 hab · 2 baños · Garage')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Casa Centro' })).toHaveAttribute('src', propiedad.imagenUrl!);
  });

  it('usa el emoji cuando no hay imagen', () => {
    render(<PropiedadCard propiedad={{ ...propiedad, imagenUrl: null }} />);

    expect(screen.getByText('🏠')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});

describe('PropiedadesGrid', () => {
  it('renderiza una tarjeta por propiedad', () => {
    render(<PropiedadesGrid propiedades={[propiedad, { ...propiedad, id: 4, nombre: 'Depto Norte' }]} />);

    expect(screen.getByText('Casa Centro')).toBeInTheDocument();
    expect(screen.getByText('Depto Norte')).toBeInTheDocument();
  });

  it('muestra el estado vacío', () => {
    render(<PropiedadesGrid propiedades={[]} />);

    expect(screen.getByText('Sin propiedades.')).toBeInTheDocument();
  });
});

describe('FiltrosPropiedades', () => {
  it('combina todos los filtros y los devuelve al aplicar', () => {
    const onChange = vi.fn();
    render(<FiltrosPropiedades valores={{}} onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'centro' } });
    fireEvent.change(screen.getByLabelText('Tipo'), { target: { value: 'Departamento' } });
    fireEvent.change(screen.getByLabelText('Estado'), { target: { value: 'ocupada' } });
    fireEvent.change(screen.getByLabelText('Precio mínimo'), { target: { value: '100000' } });
    fireEvent.change(screen.getByLabelText('Precio máximo'), { target: { value: '400000' } });
    fireEvent.change(screen.getByLabelText('Habitaciones'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Baños'), { target: { value: '1' } });
    fireEvent.click(screen.getByLabelText('Con garage'));
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar filtros' }));

    expect(onChange).toHaveBeenCalledWith({
      q: 'centro', tipo: 'Departamento', estado: 'ocupada',
      precioMin: 100000, precioMax: 400000,
      habitaciones: 2, banos: 1, garage: true,
    });
  });

  it('limpia los filtros', () => {
    const onChange = vi.fn();
    render(<FiltrosPropiedades valores={{ q: 'centro' }} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Limpiar' }));

    expect(onChange).toHaveBeenCalledWith({});
  });
});

describe('Paginador', () => {
  it('navega a la página anterior y siguiente', () => {
    const onPage = vi.fn();
    render(<Paginador page={2} totalPages={5} onPage={onPage} />);

    expect(screen.getByText('Página 2 de 5')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(onPage).toHaveBeenNthCalledWith(1, 1);
    expect(onPage).toHaveBeenNthCalledWith(2, 3);
  });

  it('deshabilita los extremos', () => {
    const { rerender } = render(<Paginador page={1} totalPages={1} onPage={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled();

    rerender(<Paginador page={1} totalPages={3} onPage={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled();
  });
});
