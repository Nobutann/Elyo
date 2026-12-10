import Image from "next/image";
import Link from "next/link";

const links = [
  { href: "/criterios", label: "Para operadores" },
  { href: "/cadastro", label: "Para estabelecimentos" },
  { href: "/passaporte/exemplo", label: "Passaporte de exemplo" },
];

export default function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-6 print:hidden">
      <Link href="/" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange">
        <Image
          src="/brand/elyo-logo-horizontal.png"
          alt="Elyo, página inicial"
          width={1100}
          height={203}
          priority
          className="h-8 w-auto"
        />
      </Link>
      {children ?? (
        <nav aria-label="Principal">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-mist/90 hover:text-brand-orange focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
