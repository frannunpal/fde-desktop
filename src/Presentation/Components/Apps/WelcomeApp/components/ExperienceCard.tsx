import { type FC } from 'react';
import { motion } from 'framer-motion';
import { Card, Text, Group } from '@mantine/core';
import { fadeSlideUpLarge, hoverLift } from '../motionVariants';
import classes from './ExperienceCard.module.css';

interface Experience {
  company: string;
  role: string;
  period: string;
  description: string;
}

interface ExperienceCardProps {
  experience: Experience;
  index?: number;
}

const ExperienceCard: FC<ExperienceCardProps> = ({ experience, index = 0 }) => {
  return (
    <motion.div {...fadeSlideUpLarge(index * 0.1)} {...hoverLift}>
      <Card shadow="sm" padding="md" radius="md" className={classes.card}>
        <Group justify="space-between" mb="xs">
          <Text fw={600} size="lg">
            {experience.company}
          </Text>
          <Text size="sm" c="dimmed">
            {experience.period}
          </Text>
        </Group>
        <Text size="sm" c="blue" mb="xs">
          {experience.role}
        </Text>
        <Text size="sm" c="dimmed">
          {experience.description}
        </Text>
      </Card>
    </motion.div>
  );
};

export default ExperienceCard;
