import { createHash } from "node:crypto";
import { NextResponse } from "next/server";

import { verifyContactToken } from "@/lib/otp";
import { getSeekerSession } from "@/lib/seeker-session";

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

function cloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

export async function POST(req: Request) {
  const config = cloudinaryConfig();
  if (!config) {
    return NextResponse.json(
      { error: "upload_not_configured" },
      { status: 503 },
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const tokenIdentity = verifyContactToken(String(form.get("verificationToken") ?? ""));
  const session = await getSeekerSession();
  if (!tokenIdentity && !session) {
    return NextResponse.json({ error: "verify_phone" }, { status: 401 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "missing_file" }, { status: 400 });
  }
  if (!ALLOWED.has(file.type)) {
    return NextResponse.json({ error: "invalid_type" }, { status: 400 });
  }
  if (file.size <= 0 || file.size > MAX_BYTES) {
    return NextResponse.json({ error: "invalid_size" }, { status: 400 });
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "homelinka/listings";
  const toSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = createHash("sha1")
    .update(`${toSign}${config.apiSecret}`)
    .digest("hex");

  const upload = new FormData();
  upload.set("file", file);
  upload.set("api_key", config.apiKey);
  upload.set("timestamp", String(timestamp));
  upload.set("folder", folder);
  upload.set("signature", signature);

  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
      { method: "POST", body: upload },
    );
    const data = (await response.json()) as {
      public_id?: string;
      secure_url?: string;
      error?: { message?: string };
    };
    if (!response.ok || !data.public_id || !data.secure_url) {
      return NextResponse.json(
        { error: "upload_failed", detail: data.error?.message },
        { status: 502 },
      );
    }
    return NextResponse.json({
      publicId: data.public_id,
      secureUrl: data.secure_url,
    });
  } catch {
    return NextResponse.json({ error: "upload_failed" }, { status: 502 });
  }
}
