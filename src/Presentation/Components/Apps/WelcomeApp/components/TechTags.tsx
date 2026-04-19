import { type FC } from 'react';
import { motion } from 'framer-motion';
import { Badge, Group } from '@mantine/core';
import { staggerContainer, staggerChild } from '../motionVariants';
import classes from './TechTags.module.css';

interface TechTagsProps {
  tags: string[];
}

const TechTags: FC<TechTagsProps> = ({ tags }) => {
  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true }}
    >
      <Group gap="xs" wrap="wrap">
        {tags.map(tag => (
          <motion.div key={tag} variants={staggerChild}>
            <Badge variant="light" size="sm" classNames={{ root: classes.badge }}>
              {tag}
            </Badge>
          </motion.div>
        ))}
      </Group>
    </motion.div>
  );
};

export default TechTags;
