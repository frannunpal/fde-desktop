/**
 * CitiesTheatreApp — Full-screen theatre mode app shell
 *
 * Renders the CitiesTheatre component as a standalone app.
 * Manages the full-viewport layout with embedded DeckGL map.
 */

import { type FC } from 'react';
import { CitiesTheatre } from './CitiesTheatre';

export const CitiesTheatreApp: FC = () => {
  return <CitiesTheatre />;
};
