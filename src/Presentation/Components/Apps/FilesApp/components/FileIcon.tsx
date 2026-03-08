import type { FC } from 'react';
import { createElement } from 'react';
import { useVscIcon } from '@presentation/Hooks/useVscIcon';
import { getFileExtension } from '@/Shared/Utils/getFileExtension';
import type { FileIconProps } from '@/Shared/Interfaces/IFileIconProps';

const EXTENSION_ICONS: Record<string, string> = {
  pdf: 'VscFilePdf',
  md: 'VscMarkdown',
  txt: 'VscFile',
  jpg: 'VscFileMedia',
  jpeg: 'VscFileMedia',
  png: 'VscFileMedia',
  gif: 'VscFileMedia',
  svg: 'VscFileCode',
  ts: 'VscFileCode',
  tsx: 'VscFileCode',
  js: 'VscFileCode',
  jsx: 'VscFileCode',
  json: 'VscJson',
  html: 'VscFileCode',
  css: 'VscFileCode',
};

const FileIcon: FC<FileIconProps> = ({ type, name = '', folderNode, fileNode, size = 20 }) => {
  let iconName: string;
  let iconColor: string | undefined;

  if (type === 'folder') {
    iconName = folderNode?.iconName ?? 'VscFolder';
    iconColor = folderNode?.iconColor ?? undefined;
  } else if (type === 'file' && fileNode?.iconName) {
    iconName = fileNode.iconName;
    iconColor = fileNode.iconColor ?? undefined;
  } else {
    const ext = getFileExtension(name);
    iconName = EXTENSION_ICONS[ext] ?? 'VscFile';
  }

  const Icon = useVscIcon(iconName);
  if (!Icon) return null;
  return createElement(Icon, { size, color: iconColor, 'aria-hidden': 'true' });
};

export default FileIcon;
