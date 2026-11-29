import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: [
        'src/features/**/*.{ts,tsx}',
        'src/lib/**/*.{ts,tsx}',
        'src/hooks/**/*.{ts,tsx}',
        'src/components/alertas/*.tsx',
        'src/components/dashboard/*.tsx',
        'src/components/auditoria/*.tsx',
        'src/components/solicitudes/SolicitudesTable.tsx',
        'src/components/contratos/ContratoForm.tsx',
        'src/components/contratos/ContratosTable.tsx',
        'src/components/contratos/ActualizarMontoModal.tsx',
        'src/components/contratos/ContratoHistorialModal.tsx',
        'src/components/propiedades/CatalogoPropiedades.tsx',
        'src/components/propiedades/FiltrosPropiedades.tsx',
        'src/components/propiedades/Paginador.tsx',
        'src/components/propiedades/PropiedadCard.tsx',
        'src/components/propiedades/PropiedadForm.tsx',
        'src/components/propiedades/PropiedadesGrid.tsx',
        'src/components/propiedades/PropiedadesPanel.tsx',
        'src/components/propietarios/PropietarioForm.tsx',
        'src/components/propietarios/PropietariosTable.tsx',
        'src/components/inquilinos/InquilinoForm.tsx',
        'src/components/inquilinos/InquilinosTable.tsx',
        'src/components/pagos/PagoForm.tsx',
        'src/components/pagos/PagosTable.tsx',
        'src/components/pagos/ReciboLink.tsx',
        'src/components/usuarios/AsignarRolModal.tsx',
        'src/components/usuarios/UsuariosTable.tsx',
      ],
      thresholds: {
        lines: 60,
        'src/features/**': { lines: 80 },
        'src/lib/**': { lines: 80 },
        'src/hooks/**': { lines: 80 },
      },
    },
  },
});
