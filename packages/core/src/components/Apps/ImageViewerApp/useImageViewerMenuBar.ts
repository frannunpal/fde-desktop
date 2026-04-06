import { useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useDisplayZoom, useFitToWindow, useImageViewerStore } from './imageViewerStore';
import type { AppMenuElement } from '../../../interfaces/IAppMenuElement';

const ZOOM_MARKS = [
  { value: 25, label: '25%' },
  { value: 50, label: '50%' },
  { value: 75, label: '75%' },
  { value: 100, label: '100%' },
  { value: 200, label: '200%' },
];

interface UseImageViewerMenuBarOptions {
  windowId: string;
  onOpenPicker?: () => void;
  onExit: () => void;
}

export const useImageViewerMenuBarElements = (
  options: UseImageViewerMenuBarOptions,
): AppMenuElement[] => {
  const { windowId, onOpenPicker, onExit } = options;
  const { t } = useTranslation('common');
  const { t: tApps } = useTranslation('apps');

  const displayZoom = useDisplayZoom(windowId);
  const fitToWindow = useFitToWindow(windowId);

  const setUserZoom = useImageViewerStore(s => s.setUserZoom);
  const setFitToWindow = useImageViewerStore(s => s.setFitToWindow);

  const handleFitChange = useCallback(
    (checked: boolean) => setFitToWindow(windowId, checked),
    [windowId, setFitToWindow],
  );

  const handleZoomChange = useCallback(
    (value: number) => setUserZoom(windowId, value),
    [windowId, setUserZoom],
  );

  return useMemo(() => {
    const zoomLabel = `${tApps('imageViewer.zoom')}: ${displayZoom}%`;

    return [
      {
        type: 'menu' as const,
        label: t('menu.file'),
        items: [
          {
            type: 'item' as const,
            label: t('actions.open'),
            icon: 'FcOpenedFolder',
            onClick: onOpenPicker ?? (() => {}),
          },
          { type: 'divider' as const },
          {
            type: 'item' as const,
            label: t('actions.exit'),
            icon: 'FcLeft',
            onClick: onExit,
          },
        ],
      },
      {
        type: 'switch' as const,
        label: tApps('imageViewer.fitToWindow'),
        checked: fitToWindow,
        onChange: handleFitChange,
      },
      {
        type: 'slider' as const,
        label: zoomLabel,
        min: 10,
        max: 200,
        value: displayZoom,
        onChange: handleZoomChange,
        marks: ZOOM_MARKS,
        labelFormat: (value: number) => `${value}%`,
      },
    ];
  }, [t, tApps, onOpenPicker, onExit, displayZoom, fitToWindow, handleFitChange, handleZoomChange]);
};
