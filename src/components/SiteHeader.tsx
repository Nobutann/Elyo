import Image from "next/image";

export default function BrandHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-6 print:hidden">
      <Image
        src="/brand/elyo-logo-horizontal.png"
        alt="Elyo"
        width={1100}
        height={203}
        priority
        className="h-8 w-auto"
      />
      {children}
    </header>
  );
}
