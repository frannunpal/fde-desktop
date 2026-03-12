import { useState, useEffect, useCallback } from 'react';
import { BREAKPOINTS } from '@/Shared/Constants/breakpoints';

export interface DeviceInfo {
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isPortrait: boolean;
  shouldShowWarning: boolean;
  screenWidth: number;
  screenHeight: number;
}

const getIsMobile = (): boolean => {
  const width = window.innerWidth;
  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
  return width < BREAKPOINTS.MOBILE || isCoarsePointer;
};

const getIsTablet = (): boolean => {
  const width = window.innerWidth;
  return width >= BREAKPOINTS.MOBILE && width < BREAKPOINTS.TABLET;
};

const getIsDesktop = (): boolean => {
  const width = window.innerWidth;
  return width >= BREAKPOINTS.TABLET;
};

const getIsPortrait = (): boolean => {
  if (screen.orientation) {
    return screen.orientation.type.includes('portrait');
  }
  return window.innerHeight > window.innerWidth;
};

export function useDeviceDetection(): DeviceInfo {
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo>(() => ({
    isMobile: getIsMobile(),
    isTablet: getIsTablet(),
    isDesktop: getIsDesktop(),
    isPortrait: getIsPortrait(),
    shouldShowWarning: getIsMobile() && getIsPortrait(),
    screenWidth: window.innerWidth,
    screenHeight: window.innerHeight,
  }));

  const updateDeviceInfo = useCallback(() => {
    const isMobile = getIsMobile();
    const isPortrait = getIsPortrait();
    setDeviceInfo({
      isMobile,
      isTablet: getIsTablet(),
      isDesktop: getIsDesktop(),
      isPortrait,
      shouldShowWarning: isMobile && isPortrait,
      screenWidth: window.innerWidth,
      screenHeight: window.innerHeight,
    });
  }, []);

  useEffect(() => {
    window.addEventListener('resize', updateDeviceInfo);
    screen.orientation?.addEventListener?.('change', updateDeviceInfo);
    return () => {
      window.removeEventListener('resize', updateDeviceInfo);
      screen.orientation?.removeEventListener?.('change', updateDeviceInfo);
    };
  }, [updateDeviceInfo]);

  return deviceInfo;
}
