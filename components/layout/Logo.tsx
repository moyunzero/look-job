import Image from "next/image";
import Link from "next/link";

type LogoProps = {
  className?: string;
};

export function Logo({ className }: LogoProps) {
  return (
    <Link href="/" className={className ?? ""}>
      <Image
        src="/logo.png"
        alt="LookJob"
        width={496}
        height={168}
        className="h-10 w-auto"
        priority
      />
    </Link>
  );
}
