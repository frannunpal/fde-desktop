import type { Meta, StoryObj } from '@storybook/react';
import { useDeviceDetection } from '@presentation/Hooks/useDeviceDetection';
import { useAdaptiveDimensions } from '@presentation/Hooks/useAdaptiveDimensions';
import { Text, Box, Paper, Stack, Code } from '@mantine/core';

const DeviceInfoDisplay = () => {
  const device = useDeviceDetection();
  const dimensions = useAdaptiveDimensions();

  return (
    <Paper p="md" shadow="sm" withBorder>
      <Stack gap="md">
        <Box>
          <Text fw="bold" mb="xs" size="lg">
            Device Detection
          </Text>
          <Stack gap={4}>
            <Text>
              <Code>isMobile:</Code> {device.isMobile.toString()}
            </Text>
            <Text>
              <Code>isTablet:</Code> {device.isTablet.toString()}
            </Text>
            <Text>
              <Code>isDesktop:</Code> {device.isDesktop.toString()}
            </Text>
            <Text>
              <Code>isPortrait:</Code> {device.isPortrait.toString()}
            </Text>
            <Text>
              <Code>shouldShowWarning:</Code> {device.shouldShowWarning.toString()}
            </Text>
            <Text>
              <Code>screenWidth:</Code> {device.screenWidth}px
            </Text>
            <Text>
              <Code>screenHeight:</Code> {device.screenHeight}px
            </Text>
          </Stack>
        </Box>

        <Box>
          <Text fw="bold" mb="xs" size="lg">
            Adaptive Dimensions
          </Text>
          <Stack gap={4}>
            <Text>
              <Code>defaultWidth:</Code> {dimensions.defaultWidth}px
            </Text>
            <Text>
              <Code>defaultHeight:</Code> {dimensions.defaultHeight}px
            </Text>
            <Text>
              <Code>minWidth:</Code> {dimensions.minWidth}px
            </Text>
            <Text>
              <Code>minHeight:</Code> {dimensions.minHeight}px
            </Text>
          </Stack>
        </Box>
      </Stack>
    </Paper>
  );
};

const meta: Meta<typeof DeviceInfoDisplay> = {
  title: 'Hooks/Device Detection',
  component: DeviceInfoDisplay,
  decorators: [
    Story => (
      <div style={{ padding: 20, background: 'var(--mantine-color-gray-1)', minHeight: '100vh' }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof DeviceInfoDisplay>;

export const Desktop: Story = {
  parameters: {
    viewport: {
      defaultViewport: 'desktop',
    },
  },
};

export const Tablet: Story = {
  parameters: {
    viewport: {
      defaultViewport: 'tablet',
    },
  },
};

export const MobilePortrait: Story = {
  parameters: {
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
};

export const MobileLandscape: Story = {
  parameters: {
    viewport: {
      defaultViewport: 'mobile2',
    },
  },
};
