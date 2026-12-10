import { MAX_FILE_BYTES, type ImageInput } from "./schema";
export type Upload = {
  name: string;
  src: string;
  width: number;
  height: number;
  input: ImageInput;
  pdf: boolean;
};
function readUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("This file could not be read."));
    reader.readAsDataURL(file);
  });
}
export async function prepareUpload(file: File): Promise<Upload> {
  if (file.size > MAX_FILE_BYTES) throw new Error("Choose a document under 4 MB.");
  if (!file.size) throw new Error("This file is empty. Choose another document.");
  const pdf = file.type === "application/pdf";
  if (!pdf && !["image/png", "image/jpeg", "image/webp"].includes(file.type))
    throw new Error("Choose a PNG, JPG, WebP or PDF document.");
  let src: string, width: number, height: number;
  if (pdf) {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const task = pdfjs.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
      useSystemFonts: true,
      standardFontDataUrl: "/pdf-fonts/",
      useWasm: false,
    });
    try {
      const doc = await task.promise;
      const page = await doc.getPage(1);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({
        scale: Math.min(2, 1800 / Math.max(base.width, base.height)),
      });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({ canvas, viewport }).promise;
      src = canvas.toDataURL("image/jpeg", 0.9);
      width = canvas.width;
      height = canvas.height;
      canvas.width = 0;
      canvas.height = 0;
    } catch {
      throw new Error("Could not read PDF page 1. Use an unlocked PDF or upload an image.");
    } finally {
      await task.destroy();
    }
  } else {
    src = await readUrl(file);
    const image = new Image();
    image.src = src;
    try {
      await image.decode();
    } catch {
      throw new Error("This image could not be read. Choose another PNG, JPG or WebP.");
    }
    width = image.naturalWidth;
    height = image.naturalHeight;
    if (width * height > 40_000_000)
      throw new Error("This image has too many pixels. Resize it below 40 megapixels.");
  }
  const dataBase64 = src.split(",")[1];
  if (Math.floor((dataBase64.length * 3) / 4) > MAX_FILE_BYTES)
    throw new Error("The rendered page is too large. Upload a smaller image.");
  return {
    name: file.name,
    src,
    width,
    height,
    pdf,
    input: { mimeType: pdf ? "image/jpeg" : (file.type as ImageInput["mimeType"]), dataBase64 },
  };
}
