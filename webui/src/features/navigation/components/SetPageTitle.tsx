'use client';

import { useEffect } from 'react';
import { usePageTitle } from './page-title-context';

export function SetPageTitle({ title }: { title: string }) {
  const { setPageTitle } = usePageTitle();
  useEffect(() => {
    setPageTitle(title);
    // Cleared on leaving, so the next page never shows this title in its breadcrumb.
    return () => setPageTitle('');
  }, [setPageTitle, title]);
  return null;
}
