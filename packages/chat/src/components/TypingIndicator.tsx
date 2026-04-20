import { type FC } from 'react';
import { Avatar, Text, Group, Paper } from '@mantine/core';
import { motion } from 'framer-motion';
import classes from './TypingIndicator.module.css';

interface TypingIndicatorProps {
  text?: string;
  avatarUrl?: string;
}

const TypingIndicator: FC<TypingIndicatorProps> = ({
  text,
  avatarUrl,
}) => {
  const displayText = text ?? 'Typing...';

  return (
    <Group gap="xs" className={classes.typing} data-testid="typing-indicator">
      {avatarUrl && (
        <Avatar src={avatarUrl} size="sm" radius="xl" />
      )}
      <Paper shadow="xs" radius="lg" className={classes.bubble}>
        <Group gap={4}>
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className={classes.dot}
              animate={{ y: [0, -4, 0] }}
              transition={{
                repeat: Infinity,
                duration: 0.6,
                delay: i * 0.15,
              }}
            />
          ))}
        </Group>
        <Text size="xs" c="dimmed" ml="xs">{displayText}</Text>
      </Paper>
    </Group>
  );
};

export { TypingIndicator };