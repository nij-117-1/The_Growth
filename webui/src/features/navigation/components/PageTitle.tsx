'use client';

import { usePageTitle } from './page-title-context';

export function PageTitle() {
  const { title } = usePageTitle();

  if (!title) return null;

  return (
    <span
      className="max-w-56 truncate text-sm font-medium text-muted-foreground hidden md:inline"
      title={title}
    >
      {title}
    </span>
  );
}
