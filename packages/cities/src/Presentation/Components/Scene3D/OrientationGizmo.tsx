/**
 * OrientationGizmo - Gizmo de orientación de cámara
 *
 * Muestra ejes 3D en la esquina inferior derecha del viewport.
 * Permite click en los ejes para orientar la cámara hacia esa dirección.
 *
 * @see PLAN-3D-Refinado.md - FASE 6.7: GizmoHelper
 */

import { GizmoHelper, GizmoViewport } from '@react-three/drei';

/**
 * Props para OrientationGizmo
 */
export interface OrientationGizmoProps {
  /** Posición del gizmo (default: "bottom-right") */
  alignment?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  /** Margen [x, y] en pixels (default: [80, 80]) */
  margin?: [number, number];
}

/**
 * Gizmo de orientación de cámara
 *
 * Muestra ejes X (rojo), Y (verde), Z (azul) que indican
 * la orientación actual de la cámara.
 *
 * Click en un eje orienta la cámara hacia esa dirección.
 *
 * @param alignment - Posición en el viewport
 * @param margin - Margen desde los bordes [x, y]
 */
export function OrientationGizmo({
  alignment = 'bottom-right',
  margin = [80, 80],
}: OrientationGizmoProps) {
  return (
    <GizmoHelper
      alignment={alignment}
      margin={margin}
      renderPriority={1} // Evita desaparecer con otros useFrame
    >
      <GizmoViewport
        axisColors={['#ff4444', '#44ff44', '#4444ff']} // Rojo, Verde, Azul
        labelColor="white"
      />
    </GizmoHelper>
  );
}

/**
 * Notas de implementación:
 *
 * 1. Colores de ejes:
 *    - X (rojo): #ff4444
 *    - Y (verde): #44ff44
 *    - Z (azul): #4444ff
 *    - Convención estándar de Three.js
 *
 * 2. Interacción:
 *    - Click en eje: Orienta cámara hacia esa dirección
 *    - Click enlabel: Orienta cámara perpendicular a ese eje
 *    - Requiere OrbitControls con makeDefault={true}
 *
 * 3. Render Priority:
 *    - renderPriority={1} para mantener el gizmo visible
 *    - Evita que otros useFrame lo oculten
 *
 * 4. Alternativas:
 *    - GizmoViewport: Ejes simples con labels
 *    - GizmoViewcube: Cubo 3D con caras clickables (más visual)
 *
 *    Para usar Viewcube:
 *    ```tsx
 *    <GizmoHelper alignment="bottom-right" margin={[80, 80]}>
 *      <GizmoViewcube />
 *    </GizmoHelper>
 *    ```
 *
 * 5. Sincronización con OrbitControls:
 *    - Si OrbitControls tiene makeDefault={true}, GizmoHelper lo encuentra automáticamente
 *    - Se sincroniza con el target y rotación de los controles
 *
 * Layout:
 * ┌────────────────────────────────────────────┐
 * │                                            │
 * │         Scene 3D                           │
 * │                                            │
 * │                                    ┌───┐   │
 * │                                    │ Z │   │ ← GizmoHelper
 * │                              Y     │   │   │   (bottom-right)
 * │                              ↑     │ X │   │
 * │                              │     └───┘   │
 * │                              ●────────→ X  │
 * │                             /              │
 * │                            /               │
 * │                           Z                │
 * └────────────────────────────────────────────┘
 */
