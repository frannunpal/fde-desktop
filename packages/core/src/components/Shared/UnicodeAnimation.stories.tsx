import type { Meta, StoryObj } from '@storybook/react-vite';
import UnicodeAnimation from './UnicodeAnimation';

const meta: Meta<typeof UnicodeAnimation> = {
  title: 'Shared/UnicodeAnimation',
  component: UnicodeAnimation,
  parameters: { layout: 'centered' },
  argTypes: {
    name: {
      control: 'select',
      options: [
        'braille',
        'braillewave',
        'dna',
        'scan',
        'rain',
        'scanline',
        'pulse',
        'snake',
        'sparkle',
        'cascade',
        'columns',
        'orbit',
        'breathe',
        'waverows',
        'checkerboard',
        'helix',
        'fillsweep',
        'diagswipe',
      ],
      description: 'Spinner animation name from unicode-animations',
    },
    style: { control: 'object', description: 'Inline styles (merged with monospace font)' },
    className: { control: 'text', description: 'CSS class name' },
  },
};

export default meta;
type Story = StoryObj<typeof UnicodeAnimation>;

export const Braille: Story = {
  args: { name: 'braille' },
};

export const DNA: Story = {
  args: { name: 'dna' },
};

export const Pulse: Story = {
  args: { name: 'pulse' },
};

export const Rain: Story = {
  args: { name: 'rain' },
};

export const AllSpinners: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', fontFamily: 'monospace' }}>
      {(
        [
          'braille',
          'braillewave',
          'dna',
          'scan',
          'rain',
          'scanline',
          'pulse',
          'snake',
          'sparkle',
          'cascade',
          'columns',
          'orbit',
          'breathe',
          'waverows',
          'checkerboard',
          'helix',
          'fillsweep',
          'diagswipe',
        ] as const
      ).map(name => (
        <div key={name} style={{ textAlign: 'center' }}>
          <UnicodeAnimation name={name} />
          <div style={{ fontSize: '10px', marginTop: '4px', color: '#888' }}>{name}</div>
        </div>
      ))}
    </div>
  ),
};
