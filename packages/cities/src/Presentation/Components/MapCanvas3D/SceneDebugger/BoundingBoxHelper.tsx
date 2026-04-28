/**
 * BoundingBoxHelper — Renders wireframe bounding box around selected object
 *
 * Runs INSIDE Canvas, reads selectedObjectId from sceneDebugStore,
 * reads showBoundingBox from citiesStore (Theatre Debug group),
 * finds object in scene by UUID, and renders BoxHelper.
 */

import { type FC, useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { BoxHelper, type Object3D } from 'three';
import { useSceneDebugStore } from './sceneDebugStore';
import { useCitiesStore } from '../../../../Infrastructure/Stores/citiesStore';

export const BoundingBoxHelper: FC = () => {
  const { scene } = useThree();
  const selectedObjectId = useSceneDebugStore(s => s.selectedObjectId);
  const showBoundingBox = useCitiesStore(s => s.showBoundingBox);

  const helperRef = useRef<BoxHelper | null>(null);
  const targetRef = useRef<Object3D | null>(null);

  useEffect(() => {
    if (helperRef.current) {
      scene.remove(helperRef.current);
      helperRef.current.dispose();
      helperRef.current = null;
      targetRef.current = null;
    }

    if (!selectedObjectId || showBoundingBox < 0.5) return;

    const target = scene.getObjectByProperty('uuid', selectedObjectId);
    if (!target) return;

    targetRef.current = target;

    const helper = new BoxHelper(target, 0x00ff00);
    helperRef.current = helper;
    scene.add(helper);

    return () => {
      if (helperRef.current) {
        scene.remove(helperRef.current);
        helperRef.current.dispose();
        helperRef.current = null;
      }
    };
  }, [scene, selectedObjectId, showBoundingBox]);

  useEffect(() => {
    if (!helperRef.current || !targetRef.current) return;

    const interval = setInterval(() => {
      helperRef.current?.update();
    }, 100);

    return () => clearInterval(interval);
  }, [selectedObjectId]);

  return null;
};
