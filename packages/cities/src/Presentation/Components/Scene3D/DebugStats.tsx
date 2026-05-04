/**
 * DebugStats - Panel de rendimiento WebGL con toggle
 *
 * Usa StatsGl de drei para mostrar FPS y opcionalmente GPU timing.
 * Toggle con Ctrl+Shift+S.
 *
 * @see PLAN-3D-Refinado.md - FASE 6.6: StatsGl toggle
 */

import { useEffect, useState } from 'react';
import { StatsGl } from '@react-three/drei';

/**
 * Props para DebugStats
 */
export interface DebugStatsProps {
  /** Mostrar el panel (default: false) */
  show?: boolean;
}

/**
 * Panel de rendimiento WebGL con toggle por teclado
 *
 * Uso:
 * - Ctrl+Shift+S: Toggle visibilidad
 * - Click en panel: Cicla entre vistas (FPS/GPU/etc)
 *
 * @param show - Forzar visibilidad
 */
export function DebugStats({ show = false }: DebugStatsProps) {
  const [visible, setVisible] = useState(show);

  // Toggle con Ctrl+Shift+S
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'S') {
        e.preventDefault();
        setVisible(v => !v);
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // No renderizar si no es visible
  if (!visible) return null;

  // StatsGl acepta props de StatsOptions parcialmente
  // id, clearStatsGlStyle, showPanel, className, parent, ref
  return <StatsGl />;
}

/**
 * Notas de implementación:
 *
 * 1. Posicionamiento:
 *    - StatsGl se posiciona arriba a la izquierda por defecto
 *    - Se puede cambiar con CSS si es necesario
 *
 * 2. GPU Timing:
 *    - Requiere extensión EXT_disjoint_timer_query_webgl2
 *    - Solo disponible en algunos navegadores/GPUs
 *
 * 3. Performance:
 *    - El panel tiene overhead mínimo
 *    - Se puede desactivar en producción fácilmente
 */
