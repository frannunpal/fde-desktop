import { type FC, useState, useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { FileNode } from '@/Shared/Interfaces/FileNode';
import { FilePickerModal } from '@presentation/Components/Shared/FilePickerApp/FilePickerApp';
import AppEmptyState from '@presentation/Components/Shared/AppEmptyState/AppEmptyState';
import type { WindowContentProps } from '@/Shared/Interfaces/IWindowContentProps';
import { useResolvedUrl } from '@presentation/Hooks/useResolvedUrl';
import { useImageViewerStore } from './imageViewerStore';
import classes from './ImageViewerApp.module.css';
import { IMAGE_MIME_TYPES } from '@/Shared/Utils/getAppIdForMime';

const ACCEPTED_IMAGE_TYPES = [...IMAGE_MIME_TYPES, 'image/*'];

interface ImageDimensions {
  width: number;
  height: number;
}

const ImageViewerApp: FC<WindowContentProps> = ({ window, notifyReady }) => {
  const { t } = useTranslation('apps');
  const win = window;
  const windowId = win?.id ?? '';
  const initialSrc = win?.contentData?.src as string | undefined;

  const [src, setSrc] = useState(initialSrc);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [imageDimensions, setImageDimensions] = useState<ImageDimensions | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const displayZoom = useImageViewerStore(s => s.getDisplayZoom(windowId));
  const fitToWindow = useImageViewerStore(s => s.getFitToWindow(windowId));
  const updateCalculatedZoom = useImageViewerStore(s => s.updateCalculatedZoom);
  const reset = useImageViewerStore(s => s.reset);

  const resolvedSrc = useResolvedUrl(src);

  useEffect(() => {
    reset(windowId);
  }, [windowId, reset]);

  useEffect(() => {
    if (!fitToWindow || !imageDimensions || !containerRef.current) return;

    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        updateCalculatedZoom(windowId, imageDimensions, { width, height });
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [fitToWindow, imageDimensions, windowId, updateCalculatedZoom]);

  useEffect(() => {
    notifyReady?.({
      ...(win?.contentData ?? {}),
      setPickerOpen: () => setPickerOpen(true),
    });
  }, [win, notifyReady]);

  const handleFileSelected = useCallback(
    (node: FileNode) => {
      setSrc(node.url ?? node.name);
      setPickerOpen(false);
      reset(windowId);
      setImageDimensions(null);
    },
    [windowId, reset],
  );

  const handleImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setImageDimensions({ width: img.naturalWidth, height: img.naturalHeight });
  }, []);

  const imgStyle = fitToWindow ? undefined : { transform: `scale(${displayZoom / 100})` };

  const content = resolvedSrc ? (
    <img
      src={resolvedSrc}
      alt={resolvedSrc.split('/').pop() ?? 'image'}
      className={classes.image}
      style={imgStyle}
      onLoad={handleImageLoad}
    />
  ) : (
    <AppEmptyState label={t('imageViewer.noImage')} />
  );

  return (
    <div ref={containerRef} className={classes.container} data-windowid={win?.id}>
      {content}
      <FilePickerModal
        opened={pickerOpen}
        acceptedMimeTypes={ACCEPTED_IMAGE_TYPES}
        onConfirm={handleFileSelected}
        onCancel={() => setPickerOpen(false)}
      />
    </div>
  );
};

export default ImageViewerApp;
