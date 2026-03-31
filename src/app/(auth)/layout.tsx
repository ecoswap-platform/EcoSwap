import Image from "next/image";
import { Button } from "@/components/ui/button";
import Logo from "../../../public/main.jpg";
import Link from "next/link";

export default function AuthLayout({ children }) {
    return (
        <>
            <div className="flex justify-between w-full items-center border">
                <div>
                    <Image src={Logo} height={70} width={70} alt="logo" />
                </div>
                <div className="flex items-center gap-4">
                    <Button asChild>
                        <Link href="/login">Login</Link>
                    </Button>
                    <Button variant="secondary" className="rounded-sm" asChild>
                        <Link href="/signup">Sign Up</Link>
                    </Button>
                </div>
            </div>

            <div className="h-full w-full">{children}</div>
        </>
    );
}
