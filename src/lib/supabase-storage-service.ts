import type { FileOptions } from "@supabase/storage-js";

import { supabase } from "@/lib/supabase";

export const storageService = {
  upload(
    bucket: string,
    path: string,
    file: ArrayBuffer | Blob | File,
    options?: FileOptions,
  ) {
    return supabase.storage.from(bucket).upload(path, file, options);
  },
  download(bucket: string, path: string) {
    return supabase.storage.from(bucket).download(path);
  },
  remove(bucket: string, paths: string[]) {
    return supabase.storage.from(bucket).remove(paths);
  },
  createSignedUrl(bucket: string, path: string, expiresInSeconds: number) {
    return supabase.storage
      .from(bucket)
      .createSignedUrl(path, expiresInSeconds);
  },
};
