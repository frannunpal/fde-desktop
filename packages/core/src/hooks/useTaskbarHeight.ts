import { useRef, useState, useLayoutEffect } from 'react';

export const useTaskbarHeight = (opened: boolean) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuHeight, setMenuHeight] = useState(0);

  useLayoutEffect(() => {
    if (menuRef.current && opened) {
      const height = menuRef.current.offsetHeight;
      setMenuHeight(height);
    }
  }, [opened]);

  return { menuRef, menuHeight };
};
