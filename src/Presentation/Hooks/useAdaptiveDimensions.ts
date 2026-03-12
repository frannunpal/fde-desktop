import { useState, useEffect, useCallback } from 'react';
import { BREAKPOINTS } from '@/Shared/Constants/breakpoints';

export interface AdaptiveDimensions {
  defaultWidth: number;
  defaultHeight: number;
  minWidth: number;
  minHeight: number;
}

const DIMENSIONS = {
  mobile: { defaultWidth: 300, defaultHeight: 500, minWidth: 280, minHeight: 400 },
  tablet: { defaultWidth: 600, defaultHeight: 450, minWidth: 400, minHeight: 350 },
  desktop: { defaultWidth: 800, defaultHeight: 600, minWidth: 640, minHeight: 480 },
  largeDesktop: { defaultWidth: 1000, defaultHeight: 700, minWidth: 800, minHeight: 600 },
};

const LARGE_DESKTOP = 1440;

const getAdaptiveDimensions = (): AdaptiveDimensions => {
  const width = window.innerWidth;

  if (width < BREAKPOINTS.MOBILE) {
    return DIMENSIONS.mobile;
  }
  if (width < BREAKPOINTS.TABLET) {
    return DIMENSIONS.tablet;
  }
  if (width < LARGE_DESKTOP) {
    return DIMENSIONS.desktop;
  }
  return DIMENSIONS.largeDesktop;
};

export function useAdaptiveDimensions(): AdaptiveDimensions {
  const [dimensions, setDimensions] = useState<AdaptiveDimensions>(() => getAdaptiveDimensions());

  const updateDimensions = useCallback(() => {
    setDimensions(getAdaptiveDimensions());
  }, []);

  useEffect(() => {
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, [updateDimensions]);

  return dimensions;
}
