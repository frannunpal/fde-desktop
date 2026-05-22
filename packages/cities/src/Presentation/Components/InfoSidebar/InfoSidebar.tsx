import { type FC } from 'react';
import { CityInfoPanel } from './CityInfoPanel';

/**
 * InfoSidebar — fixed-width wrapper around CityInfoPanel for the 2D layout.
 * For an adaptive-width version (e.g. Theatre panel), use CityInfoPanel directly.
 */
export const InfoSidebar: FC = () => <CityInfoPanel hideDayNightControls={false} />;
