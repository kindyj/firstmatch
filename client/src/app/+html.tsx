import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

import { LAUNCH } from '@/theme';

/** The page is dark before anything of the app is drawn, so opening it never flashes white. */
const PAGE_STYLE = `html, body { background-color: ${LAUNCH.ground}; } html { color-scheme: dark; }`;

/** The page around every screen of the website. It runs only while the website is built. */
export default function Page({ children }: PropsWithChildren) {
  const { headNodes, bodyNodes, htmlAttributes, bodyAttributes } = useServerDocumentContext();
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="color-scheme" content="dark" />
        <meta name="theme-color" content={LAUNCH.ground} />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: PAGE_STYLE }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
