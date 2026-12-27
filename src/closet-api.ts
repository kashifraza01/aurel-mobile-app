import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import type { ImagePickerAsset } from "expo-image-picker";
import { cropRect } from "./crop";
import { Expired } from "./auth";
import { serviceRequest } from "./service-request";

export type Details = { name: string; category: string; color: string };
export type Detection = Details & {
  view: "front" | "side";
  box: number[];
  productId: string;
};
export type Product = Details & {
  id: string;
  outfitId?: string;
  views: { view: string; url: string; box: number[] }[];
};
export type Upload = Detection & { image: string };
export class ImportError extends Error {
  readonly retryItem: boolean;
  constructor(message: string, retryItem = false) {
    super(message);
    this.retryItem = retryItem;
  }
}

export async function request<T>(
  path: string,
  token: string,
  signal: AbortSignal,
  body?: unknown,
): Promise<T> {
  const controller = new AbortController();
  const stop = () => controller.abort();
  if (signal.aborted) stop();
  signal.addEventListener("abort", stop);
  const timer = setTimeout(stop, path === "/generate" ? 235000 : 45000);
  try {
    const response = await serviceRequest(
      process.env.EXPO_PUBLIC_CLOSET_URL + path,
      {
        method: body ? "POST" : "GET",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: body ? JSON.stringify(body) : undefined,
      },
    );
    if (response.status === 401) throw new Expired();
    if (response.status === 404 && path === "/style-me")
      throw new ImportError(
        "Style Me isn’t available on this server yet. Your closet is still available.",
      );
    if (response.status === 503)
      throw new ImportError(
        "Your wardrobe is temporarily unavailable. Please retry in a moment.",
      );
    const result = await response.json();
    if (!response.ok)
      throw new ImportError(
        result?.message || "Please try again.",
        response.status === 422,
      );
    return result;
  } catch (error) {
    if (error instanceof Expired || error instanceof ImportError) throw error;
    throw new ImportError(
      controller.signal.aborted
        ? "Request timed out. Please retry."
        : "Couldn’t reach your closet. Check your connection and retry.",
    );
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", stop);
  }
}
export const listItems = (
  token: string,
  signal: AbortSignal,
  revision: number,
) =>
  request<{ items: Product[] }>("/items?revision=" + revision, token, signal);
export const saveItems = (
  token: string,
  signal: AbortSignal,
  id: string,
  items: Upload[],
  manual: boolean,
  outfitId: string,
) =>
  request<{ count: number }>("/items", token, signal, {
    id,
    items,
    manual,
    outfitId,
  });

export const deletePieces = (
  token: string,
  signal: AbortSignal,
  ids: string[],
) => request<{ removed: string[] }>("/items/delete", token, signal, { ids });

export async function prepare(asset: ImagePickerAsset) {
  const context = ImageManipulator.manipulate(asset.uri);
  try {
    if (Math.max(asset.width, asset.height) > 1500)
      context.resize(
        asset.width > asset.height ? { width: 1500 } : { height: 1500 },
      );
    const image = await context.renderAsync();
    try {
      const result = await image.saveAsync({
        format: SaveFormat.JPEG,
        compress: 0.87,
        base64: true,
      });
      if (result.uri.startsWith("blob:")) URL.revokeObjectURL(result.uri);
      if (!result.base64)
        throw new ImportError("Couldn’t read this photo. Choose another.");
      return result.base64;
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}
export async function inventory(
  token: string,
  signal: AbortSignal,
  photo: string,
) {
  return (
    await request<{ items: Detection[] }>("/generate", token, signal, { photo })
  ).items;
}
export async function makeItems(
  token: string,
  signal: AbortSignal,
  photo: string,
  manual: Details | null,
  target: Detection | undefined,
  progress: (status: string) => void,
): Promise<Upload[]> {
  if (manual)
    return [
      {
        ...manual,
        image: photo,
        box: [0, 0, 1000, 1000],
        view: "front",
        productId: "1",
      },
    ];
  if (!target) throw new ImportError("No item selected.");
  const result = await request<{
    sheet: string;
    width: number;
    height: number;
    items: Detection[];
  }>("/generate", token, signal, { photo, target });
  const boxes = result.items.map((item) => item.box);
  const uploads: Upload[] = [];
  for (const item of result.items) {
    if (signal.aborted) throw new ImportError("Import stopped.");
    progress(
      "Cropping view " +
        (uploads.length + 1) +
        " of " +
        result.items.length +
        "…",
    );
    const ctx = ImageManipulator.manipulate(
      "data:image/png;base64," + result.sheet,
    );
    try {
      ctx.crop(cropRect(item.box, boxes, result.width, result.height));
      const image = await ctx.renderAsync();
      try {
        const crop = await image.saveAsync({
          format: SaveFormat.PNG,
          base64: true,
        });
        if (crop.uri.startsWith("blob:")) URL.revokeObjectURL(crop.uri);
        if (!crop.base64)
          throw new ImportError(
            "Couldn’t crop this outfit. Try a different photo.",
          );
        uploads.push({ ...item, image: crop.base64 });
      } finally {
        image.release();
      }
    } finally {
      ctx.release();
    }
  }
  return uploads;
}
