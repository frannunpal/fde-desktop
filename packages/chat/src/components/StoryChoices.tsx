import { type FC } from 'react';
import { Button, Stack } from '@mantine/core';
import type { StoryChoice } from '../Types';
import classes from './StoryChoices.module.css';

interface StoryChoicesProps {
  choices: StoryChoice[];
  onSelect: (choiceId: string) => void;
  disabled?: boolean;
  canContinue?: boolean;
  onContinue?: () => void;
}

export const StoryChoices: FC<StoryChoicesProps> = ({
  choices,
  onSelect,
  disabled,
  canContinue,
  onContinue,
}) => {
  return (
    <Stack gap="xs" className={classes.root}>
      {choices.map(choice => (
        <Button
          key={choice.id}
          variant="light"
          fullWidth
          onClick={() => onSelect(choice.id)}
          disabled={disabled || choice.disabled}
          className={classes.choiceButton}
        >
          {choice.text}
        </Button>
      ))}
      {canContinue && onContinue && (
        <Button
          variant="filled"
          fullWidth
          onClick={onContinue}
          disabled={disabled}
          className={classes.continueButton}
        >
          Continue →
        </Button>
      )}
    </Stack>
  );
};
