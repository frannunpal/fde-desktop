/**
 * CitiesTheatreApp — Full-screen theatre mode app shell
 *
 * Renders the CitiesTheatre component as a standalone app.
 * Acts as the window shell: receives WindowContentProps, notifies ready,
 * and renders the theatre panel inside a container div.
 */

import { type FC, useEffect } from 'react';
import type { WindowContentProps } from '@fde-desktop/fde-core';
import { CitiesTheatre } from './CitiesTheatre';
import classes from './CitiesTheatreApp.module.css';

export const CitiesTheatreApp: FC<WindowContentProps> = ({ notifyReady }) => {
  useEffect(() => {
    notifyReady?.({});
  }, [notifyReady]);

  return (
    <div className={classes.container}>
      <CitiesTheatre fullScreen={false} />
    </div>
  );
};
