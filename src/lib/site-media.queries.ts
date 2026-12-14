import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { SiteMedia } from "./site-media";

export const siteMediaOptions = queryOptions({
  queryKey: ["site-media"],
  queryFn: async (): Promise<SiteMedia[]> => {
    const { data, error } = await supabase.from("site_media").select("*").order("file_name");
    if (error) throw new Error(error.message);
    return data;
  },
});
