import { trpc } from "@/_core/trpc";

type UploadResult = { key: string; publicPath: string };

/**
 * Téléverse un fichier vers le stockage de l'application via une URL signée,
 * puis l'enregistre (commit) et renvoie son chemin public (/app-storage/…).
 * Utilisé pour les photos de biens, les documents et les signatures.
 */
export async function uploadFile(
  file: File,
  client: ReturnType<typeof trpc.useUtils>,
): Promise<UploadResult> {
  const { key, uploadUrl, publicPath } = await client.client.files.uploadUrl.mutate({
    name: file.name,
    contentType: file.type || "application/octet-stream",
  });

  const res = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type || "application/octet-stream" },
    body: file,
  });
  if (!res.ok) throw new Error("Échec du téléversement du fichier");

  await client.client.files.commit.mutate({ key, name: file.name });
  return { key, publicPath };
}

/** Convertit une data URL (tracé de signature) en File pour l'upload. */
export function dataUrlToFile(dataUrl: string, filename: string): File {
  const [meta, b64] = dataUrl.split(",");
  const mime = /:(.*?);/.exec(meta)?.[1] ?? "image/png";
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], filename, { type: mime });
}
