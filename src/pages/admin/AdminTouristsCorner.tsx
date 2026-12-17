import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { MapPinned, Upload, X } from "lucide-react";
import type { Json } from "@/integrations/supabase/types";
import { useTouristsCornerImages } from "@/hooks/useTouristsCornerImages";
import {
  TOURISTS_CORNER_QUERY_KEY, TOURISTS_CORNER_SECTION, TOURISTS_IMAGE_SLOTS, type TouristsCornerImages,
} from "@/lib/touristsCorner";
import { GUIDE_IMAGE_SLOTS } from "@/lib/touristsGuides";

// The main page's cards, then each guide page's hero, product photos and airline logos.
const SLOTS = [...TOURISTS_IMAGE_SLOTS, ...GUIDE_IMAGE_SLOTS];
const GROUPS = Array.from(new Set(SLOTS.map((s) => s.group)));

const AdminTouristsCorner = () => {
  const queryClient = useQueryClient();
  const { data: images = {}, isLoading, isError } = useTouristsCornerImages();
  const [busy, setBusy] = useState<string | null>(null);
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});

  const save = async (next: TouristsCornerImages) => {
    const { data: existing, error: readError } = await supabase
      .from("site_content").select("id").eq("section", TOURISTS_CORNER_SECTION).maybeSingle();
    if (readError) throw readError;
    const content = next as unknown as Json;
    const { error } = existing
      ? await supabase.from("site_content").update({ content }).eq("id", existing.id)
      : await supabase.from("site_content").insert({ section: TOURISTS_CORNER_SECTION, content });
    if (error) throw error;
    queryClient.setQueryData(TOURISTS_CORNER_QUERY_KEY, next);
  };

  const upload = async (slot: string, file: File) => {
    setBusy(slot);
    try {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `tourists-corner/${slot}-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("listing-images").upload(path, file, { upsert: true });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from("listing-images").getPublicUrl(path);
      await save({ ...images, [slot]: data.publicUrl });
      toast.success("Image saved");
    } catch (err: any) {
      toast.error(err?.message || "The image could not be saved");
    } finally {
      setBusy(null);
      const input = inputs.current[slot];
      if (input) input.value = "";
    }
  };

  const remove = async (slot: string) => {
    setBusy(slot);
    try {
      const next = { ...images };
      delete next[slot];
      await save(next);
      toast.success("Image removed");
    } catch (err: any) {
      toast.error(err?.message || "The image could not be removed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary-tint border border-border">
          <MapPinned className="h-5 w-5 text-primary" />
        </span>
        <div className="min-w-0">
          <h1 className="font-heading text-2xl lg:text-3xl font-bold text-foreground">Tourists Corner</h1>
        </div>
      </div>

      {isError && <p className="text-sm text-destructive">The saved images could not be loaded. Reload the page before changing anything.</p>}

      {GROUPS.map((group) => (
        <section key={group} className="bg-card text-card-foreground border border-border rounded-xl shadow-sm">
          <div className="px-5 py-4 rounded-t-xl bg-primary-tint border-b border-border">
            <h2 className="font-heading text-lg font-bold text-foreground">{group}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Images save as soon as they are uploaded. A card with no image shows the warm plain fill.</p>
          </div>
          <div className="divide-y divide-border">
            {SLOTS.filter((s) => s.group === group).map(({ slot, label }) => {
              const url = images[slot];
              const working = busy === slot;
              return (
                <div key={slot} className="flex items-center gap-4 px-5 py-4" data-testid={`tc-slot-${slot}`}>
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-border" style={{ background: "#F4EFE3" }}>
                    {url && <img src={url} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground truncate">{label}</p>
                    <p className="text-xs text-muted-foreground">{url ? "Image added" : "No image yet"}</p>
                  </div>
                  <input
                    ref={(el) => (inputs.current[slot] = el)}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    aria-label={`Image file for ${label}`}
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(slot, f); }}
                  />
                  <Button
                    type="button"
                    className="h-7 px-2.5 text-xs gap-1"
                    disabled={working || isLoading || isError}
                    onClick={() => inputs.current[slot]?.click()}
                  >
                    <Upload className="h-3 w-3" /> {working ? "Saving" : url ? "Replace" : "Upload"}
                  </Button>
                  {url && (
                    <button
                      type="button"
                      aria-label={`Remove image for ${label}`}
                      disabled={working}
                      onClick={() => remove(slot)}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
                    >
                      <X size={14} strokeWidth={2.5} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
};

export default AdminTouristsCorner;
