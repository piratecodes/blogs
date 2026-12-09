import { connection } from "next/server";
import { notFound } from "next/navigation";
import { validateResetTokenForPage } from "@/actions/password-reset";
import ResetPasswordClient from "@/components/admin/auth/ResetPasswordClient";

export const metadata = {
  title: "Reset Password",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function ResetPasswordPage({ params }) {
  await connection();
  const { token } = await params;
  const info = await validateResetTokenForPage(token);

  if (!info) {
    notFound();
  }

  return (
    <ResetPasswordClient
      token={token}
      username={info.username}
      expiresAtIso={info.expiresAtIso}
    />
  );
}
