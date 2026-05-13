/**
 * TipTapEditorLazy — Reusable rich markdown editor (lazy loaded)
 *
 * Wraps Mantine's RichTextEditor + TipTap with a clean interface
 * for editing markdown content. Decoupled from NotesApp-specific state.
 */
import { lazy, Suspense, type FC } from 'react';
import { Center, Loader } from '@mantine/core';
import type { TipTapEditorProps } from './TipTapEditor';

const TipTapEditorInner = lazy(() => import('./TipTapEditor'));

export const TipTapEditorLazy: FC<TipTapEditorProps> = props => (
  <Suspense
    fallback={
      <Center style={{ height: '100%' }}>
        <Loader />
      </Center>
    }
  >
    <TipTapEditorInner {...props} />
  </Suspense>
);
