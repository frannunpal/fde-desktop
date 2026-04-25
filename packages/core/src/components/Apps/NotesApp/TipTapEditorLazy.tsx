import { lazy, Suspense, type FC } from 'react';
import { Center, Loader } from '@mantine/core';
import type { MantineTiptapEditorProps } from './MantineTiptapEditor';

// Dynamic import for TipTap-heavy component (~300KB)
// This ensures TipTap is in a separate chunk loaded only when NotesApp is used
const MantineTiptapEditorInner = lazy(() => import('./MantineTiptapEditor'));

export const TipTapEditorLazy: FC<MantineTiptapEditorProps> = props => (
  <Suspense
    fallback={
      <Center style={{ height: '100%' }}>
        <Loader />
      </Center>
    }
  >
    <MantineTiptapEditorInner {...props} />
  </Suspense>
);
