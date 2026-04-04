import { type FC, memo } from 'react';
import { useTranslation } from 'react-i18next';
import type { ReactNode } from 'react';
import classes from '../FilePickerApp/FilePickerApp.module.css';

export interface PickerModalProps {
  opened: boolean;
  children: ReactNode;
  ariaLabelKey: string;
  ariaLabelNs?: string;
}

const PickerModalComponent: FC<PickerModalProps> = ({
  opened,
  children,
  ariaLabelKey,
  ariaLabelNs = 'window',
}) => {
  const { t } = useTranslation(ariaLabelNs);

  if (!opened) return null;

  return (
    <div className={classes.overlay} role="dialog" aria-label={t(ariaLabelKey)}>
      <div className={classes.panel}>{children}</div>
    </div>
  );
};

export const PickerModal = memo(PickerModalComponent);
