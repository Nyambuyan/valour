import { connection } from "next/server";
import { readLocalUpload } from "@/lib/storage/images";

/** Serves images stored by the local (development) storage adapter. */
export async function GET(_request: Request, { params }: RouteContext<"/uploads/[file]">) {
  await connection();
  const { file } = await params;
  const found = await readLocalUpload(file);
  if (!found) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(found.bytes), {
    headers: {
      "Content-Type": found.mime,
      // File names are random UUIDs and never reused, so they can be cached forever.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
