import { supabase } from "@/supabase/client";

export const avatarService = {
  async upload(userId: string, file: File): Promise<string> {
    const path = `${userId}/avatar`;
    const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true, contentType: file.type });
    if (error) throw error;
    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    return `${data.publicUrl}?v=${Date.now()}`;
  },
};
