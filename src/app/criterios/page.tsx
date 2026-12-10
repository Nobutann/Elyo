import Image from "next/image";
import OperatorCriteriaRegistration from "@/components/OperatorCriteriaRegistration";

export default function CriteriaPage() {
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
      <OperatorCriteriaRegistration />
    </>
  );
}