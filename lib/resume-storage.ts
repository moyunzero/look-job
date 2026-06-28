import { createInsforgeServer } from "@/lib/insforge-server";

const BUCKET = "resumes";

export function baseResumeStoragePath(userId: string): string {
  return `${userId}/resume.pdf`;
}

export function tailoredResumeStoragePath(userId: string, jobId: string): string {
  return `${userId}/tailored/${jobId}.pdf`;
}

/** Resolve storage object key from profile resume_pdf_url or default path. */
export function resumeStorageKeyFromProfile(
  userId: string,
  resumePdfUrl: string | null | undefined,
): string {
  if (resumePdfUrl) {
    const match = resumePdfUrl.match(/\/objects\/([^?]+)/);
    if (match?.[1]) {
      return decodeURIComponent(match[1]);
    }
  }

  return baseResumeStoragePath(userId);
}

function toUploadFile(pdfBuffer: Buffer, fileName: string): File {
  return new File([new Uint8Array(pdfBuffer)], fileName, {
    type: "application/pdf",
  });
}

function resolveUploadKey(
  data: unknown,
  storagePath: string,
): string {
  if (
    data &&
    typeof data === "object" &&
    "key" in data &&
    typeof data.key === "string" &&
    data.key.length > 0
  ) {
    return data.key;
  }

  return storagePath;
}

/** Upload PDF to storage. Returns the object key on success. */
export async function uploadResumePdf(
  userId: string,
  storagePath: string,
  pdfBuffer: Buffer,
  fileName = "resume.pdf",
): Promise<string | null> {
  const insforge = await createInsforgeServer();
  const uploadFile = toUploadFile(pdfBuffer, fileName);

  await insforge.storage.from(BUCKET).remove(storagePath);

  let { data, error } = await insforge.storage.from(BUCKET).upload(storagePath, uploadFile);

  if (error) {
    ({ data, error } = await insforge.storage.from(BUCKET).upload(storagePath, uploadFile));
  }

  if (error) {
    console.error("[resume-storage/upload]", error);
    return null;
  }

  return resolveUploadKey(data, storagePath);
}

export async function tryDownloadResumePdf(
  storagePath: string,
): Promise<Buffer | null> {
  const insforge = await createInsforgeServer();
  const { data, error } = await insforge.storage.from(BUCKET).download(storagePath);

  if (error || !data) {
    return null;
  }

  return Buffer.from(await data.arrayBuffer());
}

export async function downloadResumePdf(storagePath: string): Promise<Buffer> {
  const buffer = await tryDownloadResumePdf(storagePath);

  if (!buffer) {
    console.error("[resume-storage/download] not found:", storagePath);
    throw new Error("Resume file not found.");
  }

  return buffer;
}

export async function resumeExists(storagePath: string): Promise<boolean> {
  return (await tryDownloadResumePdf(storagePath)) !== null;
}

export async function publicUrlForStorageKey(
  storageKey: string,
): Promise<string | null> {
  const insforge = await createInsforgeServer();
  const { data } = insforge.storage.from(BUCKET).getPublicUrl(storageKey);
  return data?.publicUrl ?? null;
}
