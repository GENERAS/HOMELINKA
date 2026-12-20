import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error: "use_landlord_workspace",
      message: "Use your landlord workspace to create and submit listings.",
      next: "/list-property",
    },
    { status: 410 },
  );
}
