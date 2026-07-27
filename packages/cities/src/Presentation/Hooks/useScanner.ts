import { useCallback } from 'react';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';

export function useScanner() {
  const updateNodeProperty = useCitiesStore(s => s.updateNodeProperty);

  const node = useCitiesStore(s => s.sceneNodes.find(n => n.schemaType === 'building-mesh'));

  const enabled = (node?.values?.scannerEnabled as boolean) ?? false;

  const setEnabled = useCallback(
    (value: boolean) => {
      if (!node) return;
      updateNodeProperty(node.id, 'scannerEnabled', value);
    },
    [node, updateNodeProperty],
  );

  const toggle = useCallback(() => setEnabled(!enabled), [setEnabled, enabled]);

  return { enabled, setEnabled, toggle };
}
