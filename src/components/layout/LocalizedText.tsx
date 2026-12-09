'use client';

import { usePathname } from 'next/navigation';

/**
 * Renders route-aware localized text inside otherwise static Server Components
 * (such as Footer) so /nepali/* routes show Nepali copy without calling
 * cookies() in RootLayout.
 */
export default function LocalizedText({ en, ne }: { en: string; ne: string }) {
  const pathname = usePathname();
  return <>{pathname?.startsWith('/nepali') ? ne : en}</>;
}
