/**
 * KeplerScene3D — Componente autónomo 3D con Redux + kepler.gl
 *
 * Maneja su propia generación procedural y renderizado.
 * CERO dependencia del Zustand store.
 */

import { Box } from '@mantine/core';
import { useMapGenerationRedux } from '../../Hooks/useMapGenerationRedux';
import { ProgressOverlay } from '../ProgressOverlay/ProgressOverlay';
import { KeplerMap } from './KeplerMap';

export function KeplerScene3D() {
  const { status, phase, progress, error, generate, cancel } = useMapGenerationRedux();

  return (
    <Box style={{ display: 'flex', height: '100%', width: '100%', minHeight: 0, minWidth: 0, position: 'relative' }}>
      {status === 'generating' && (
        <ProgressOverlay phase={phase as any} progress={progress} onCancel={cancel} />
      )}
      {status === 'error' && (
        <Box style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '20px' }}>
          <p style={{ color: '#ff6b6b' }}>Generation failed</p>
          {error && <p style={{ color: '#ccc', fontSize: '12px', maxWidth: '400px', textAlign: 'center' }}>{error}</p>}
          <button onClick={() => generate()} style={{ marginTop: '12px', padding: '8px 16px', cursor: 'pointer' }}>Retry</button>
        </Box>
      )}
      <KeplerMap />
    </Box>
  );
}
