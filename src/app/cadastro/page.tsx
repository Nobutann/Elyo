import Image from "next/image";
import EstablishmentRegistration from "@/components/EstablishmentRegistration";

export default function RegistrationPage() {
  return (
    <>
      <header className="mx-auto flex max-w-5xl items-center px-6 py-6">
        <Image
          src="/brand/elyo-logo-horizontal.png"
          alt="Elyo"
          width={1100}
          height={203}
          priority
          className="h-8 w-auto"
        />
      </header>
      <EstablishmentRegistration />
    </>
  );
}