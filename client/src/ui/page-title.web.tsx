import Head from 'expo-router/head';

/** The page keeps the title it was built with, so each screen sets its own once it is in front. */
export function PageTitle({ title }: { title: string }) {
  return (
    <Head>
      <title>{title}</title>
    </Head>
  );
}
