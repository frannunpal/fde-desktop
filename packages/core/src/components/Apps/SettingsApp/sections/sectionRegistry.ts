export interface SettingsSection {
  id:
    | 'wallpaper'
    | 'appearance'
    | 'skins'
    | 'launcher'
    | 'font'
    | 'language'
    | 'sound'
    | 'reset'
    | 'users';
  label: string;
  fcIcon: string;
  description: string;
}

export const SETTINGS_SECTIONS: SettingsSection[] = [
  {
    id: 'wallpaper',
    label: 'Wallpaper',
    fcIcon: 'FcPicture',
    description: 'Change the desktop background image.',
  },
  {
    id: 'skins',
    label: 'Skins',
    fcIcon: 'FcBiotech',
    description: 'Choose a preset skin to customize the look.',
  },
  {
    id: 'appearance',
    label: 'Appearance',
    fcIcon: 'FcBinoculars',
    description: 'Switch between light and dark mode.',
  },
  {
    id: 'launcher',
    label: 'Launcher',
    fcIcon: 'FcElectronics',
    description: 'Choose the launcher button icon.',
  },
  {
    id: 'font',
    label: 'Font',
    fcIcon: 'FcEditImage',
    description: 'Select the system font family.',
  },
  {
    id: 'language',
    label: 'Language',
    fcIcon: 'FcGlobe',
    description: 'Choose your preferred language.',
  },
  {
    id: 'sound',
    label: 'Sounds',
    fcIcon: 'FcSpeaker',
    description: 'Configure notification sounds.',
  },
  {
    id: 'users',
    label: 'Users',
    fcIcon: 'FcConferenceCall',
    description: 'Manage user accounts and session preferences.',
  },
  {
    id: 'reset',
    label: 'Reset to Default',
    fcIcon: 'FcDisclaimer',
    description: 'Reset all settings and data to defaults.',
  },
];
