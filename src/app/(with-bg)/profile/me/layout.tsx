import type { Metadata } from 'next';
//import '';

export const generateMetadata = async (): Promise<Metadata> => {
  return {
    title: 'Your Profile',
    description: 'A page about you!',
  };
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div>{children}</div>;
}
