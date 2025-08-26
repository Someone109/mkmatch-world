import BgImage from '@/components/ui/bgImage';

export default function WithBgLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
        <BgImage>{children}</BgImage>
    </>
  );
}
