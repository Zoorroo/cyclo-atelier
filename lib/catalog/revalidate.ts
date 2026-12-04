import "server-only";

import { revalidatePath, revalidateTag } from "next/cache";

export function revalidateCatalog(tags: readonly string[], paths: readonly string[]): void {
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  for (const path of paths) revalidatePath(path);
}
