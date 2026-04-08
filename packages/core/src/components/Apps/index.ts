// Non-lazy apps — always bundled
export { default as StorybookApp } from './StorybookApp/StorybookApp';
export { default as TerminalApp } from './TerminalApp/TerminalApp';
export { default as CodeServerApp } from './CodeServerApp/CodeServerApp';
export { SETTINGS_SECTIONS } from './SettingsApp/sections/sectionRegistry';
export type { SettingsSection } from './SettingsApp/sections/sectionRegistry';

// TerminalMenuBar has no lazy version (always needed)
export { TerminalMenuBar } from './TerminalApp/TerminalMenuBar';
