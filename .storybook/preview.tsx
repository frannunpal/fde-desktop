import type { Preview } from '@storybook/react-vite';
import { MantineProvider } from '@mantine/core';
import '@mantine/core/styles.css';
import '@mantine/dates/styles.css';
import { useEffect, useRef } from 'react';
import { I18nextProvider } from 'react-i18next';
import i18n from '../packages/core/src/i18n';
import { useSettingsStore, useDesktopStore } from '@fde-desktop/fde-core';
import { MINIMAL_VIEWPORTS } from 'storybook/viewport';
import '@presentation/Components/Window/AppRegistry';

const customViewports = {
  responsive: {
    name: 'Responsive (default)',
    styles: { width: '100%', height: '100%' },
    type: 'desktop' as const,
  },
  mobile1: {
    name: 'Mobile Portrait (375x667)',
    styles: { width: '375px', height: '667px' },
    type: 'mobile' as const,
  },
  mobile2: {
    name: 'Mobile Landscape (667x375)',
    styles: { width: '667px', height: '375px' },
    type: 'mobile' as const,
  },
  tablet: {
    name: 'Tablet (768x1024)',
    styles: { width: '768px', height: '1024px' },
    type: 'tablet' as const,
  },
  desktop: {
    name: 'Desktop (1280x800)',
    styles: { width: '1280px', height: '800px' },
    type: 'desktop' as const,
  },
  largeDesktop: {
    name: 'Large Desktop (1920x1080)',
    styles: { width: '1920px', height: '1080px' },
    type: 'desktop' as const,
  },
};

function StorybookReset({ children }: { children: React.ReactNode }) {
  const hasReset = useRef(false);

  if (!hasReset.current) {
    hasReset.current = true;
    useDesktopStore.setState({ windows: [] });
  }

  return <>{children}</>;
}

const preview: Preview = {
  globalTypes: {
    colorScheme: {
      description: 'Color scheme',
      toolbar: {
        title: 'Color scheme',
        icon: 'circlehollow',
        items: [
          { value: 'light', title: 'Light', icon: 'sun' },
          { value: 'dark', title: 'Dark', icon: 'moon' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    colorScheme: 'dark',
  },
  decorators: [
    (Story, context) => {
      const colorScheme = (context.globals.colorScheme ?? 'dark') as 'light' | 'dark';
      const language = useSettingsStore(state => state.language);

      // Sync call: update store BEFORE children render so FdeProvider/FdeDesktop
      // read the correct mode on their first render
      useSettingsStore.getState().setThemeMode(colorScheme);

      useEffect(() => {
        if (language && i18n.language !== language) {
          i18n.changeLanguage(language);
        }
      }, [language]);

      return (
        <I18nextProvider i18n={i18n}>
          <MantineProvider forceColorScheme={colorScheme}>
            <StorybookReset>
              <Story />
            </StorybookReset>
          </MantineProvider>
        </I18nextProvider>
      );
    },
  ],
  parameters: {
    viewport: {
      defaultViewport: 'responsive',
      options: { ...MINIMAL_VIEWPORTS, ...customViewports },
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};

export default preview;
