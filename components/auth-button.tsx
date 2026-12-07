import Link from "next/link";
import { Button } from "./ui/button";
import { getOptionalUser } from "@/lib/auth/dal";
import { LogoutButton } from "./logout-button";

export async function AuthButton() {
  const user = await getOptionalUser();

  return user ? (
    <div className="flex items-center gap-3">
      <span className="hidden sm:inline text-sm text-muted-foreground">
        Hey, {user.email ?? "there"}!
      </span>
      <Button asChild size="sm" variant="outline">
        <Link href="/dashboard">Dashboard</Link>
      </Button>
      <LogoutButton />
    </div>
  ) : (
    <div className="flex gap-2">
      <Button asChild size="sm" variant={"outline"}>
        <Link href="/auth/login">Sign in</Link>
      </Button>
      <Button asChild size="sm" variant={"default"}>
        <Link href="/auth/sign-up">Sign up</Link>
      </Button>
    </div>
  );
}
