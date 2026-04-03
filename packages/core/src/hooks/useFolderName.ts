import { useTranslation } from 'react-i18next';

const FOLDER_ID_TO_TRANSLATION_KEY: Record<string, string> = {
  'launcher-folder-social-links': 'socialLinks',
  'launcher-folder-office': 'office',
  'launcher-folder-programming': 'programming',
  'launcher-folder-games': 'games',
  'launcher-folder-custom-apps': 'customApps',
};

export function useFolderName(folder: { id: string; name: string; isPredefined: boolean }): string {
  const { t } = useTranslation('apps');

  if (!folder.isPredefined) {
    return folder.name;
  }

  const translationKey = FOLDER_ID_TO_TRANSLATION_KEY[folder.id];

  if (!translationKey) {
    return folder.name;
  }

  return t(`folders.${translationKey}`, folder.name);
}
