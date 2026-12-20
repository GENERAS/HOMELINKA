import Image from "next/image";
import { Suspense } from "react";

import { AcceptInviteForm } from "./accept-form";

async function InviteContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-10">
      <div className="mb-5 inline-flex w-fit rounded-lg bg-white p-3">
        <Image
          src="/homelinka-logo.png"
          alt="HomeLinka"
          width={465}
          height={112}
          priority
          className="h-9 w-auto"
        />
      </div>
      <h1 className="text-xl font-bold text-ink">Join HomeLinka staff</h1>
      <p className="mt-1 text-sm text-muted">
        Set your name and password to activate your staff account.
      </p>
      <AcceptInviteForm token={token} />
    </main>
  );
}

export default function AcceptInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-10">
          <div className="h-40 animate-pulse rounded-2xl bg-surface-muted" />
        </main>
      }
    >
      <InviteContent params={params} />
    </Suspense>
  );
}
