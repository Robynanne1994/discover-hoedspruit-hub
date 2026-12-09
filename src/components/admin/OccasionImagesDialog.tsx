import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ImageSlotField from "@/components/admin/ImageSlotField";
import GalleryUpload from "@/components/admin/GalleryUpload";
import { ADMIN_IMAGE_GRID } from "@/lib/adminEditorLayout";
import { eventImageSlot } from "@/lib/eventImageSlots";
import { toast } from "sonner";
import type { Tables } from "@/integrations/supabase/types";

type Occasion = Tables<"occasions">;

const IMAGE_SLOT_KEYS = ["card", "poster", "detail", "homepage", "saved", "search"] as const;

interface Props {
  occasion: Occasion | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const OccasionImagesDialog = ({ occasion, open, onOpenChange }: Props) => {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    image_url: "",
    poster_image_url: "",
    detail_image_url: "",
    homepage_image_url: "",
    saved_image_url: "",
    search_image_url: "",
    gallery_images: [] as string[],
  });

  useEffect(() => {
    if (!occasion || !open) return;
    setForm({
      image_url: occasion.image_url || "",
      poster_image_url: occasion.poster_image_url || "",
      detail_image_url: occasion.detail_image_url || "",
      homepage_image_url: occasion.homepage_image_url || "",
      saved_image_url: occasion.saved_image_url || "",
      search_image_url: occasion.search_image_url || "",
      gallery_images: occasion.gallery_images ?? [],
    });
  }, [occasion, open]);

  const save = useMutation({
    mutationFn: async () => {
      if (!occasion) return;
      const { error } = await supabase
        .from("occasions")
        .update({
          image_url: form.image_url.trim() || null,
          poster_image_url: form.poster_image_url.trim() || null,
          detail_image_url: form.detail_image_url.trim() || null,
          homepage_image_url: form.homepage_image_url.trim() || null,
          saved_image_url: form.saved_image_url.trim() || null,
          search_image_url: form.search_image_url.trim() || null,
          gallery_images: form.gallery_images,
        })
        .eq("id", occasion.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-occasions"] });
      if (occasion) qc.invalidateQueries({ queryKey: ["occasion-detail", occasion.id] });
      toast.success("Occasion images saved");
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!occasion) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Images — {occasion.title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-5 pt-2">
          <div className={ADMIN_IMAGE_GRID}>
            {IMAGE_SLOT_KEYS.map((key) => {
              const slot = eventImageSlot(key);
              const field = slot.field as keyof Omit<typeof form, "gallery_images">;
              return (
                <ImageSlotField
                  key={key}
                  slot={slot}
                  value={form[field]}
                  onChange={(url) => setForm((prev) => ({ ...prev, [field]: url }))}
                />
              );
            })}
          </div>
          <GalleryUpload
            folder="occasions"
            value={form.gallery_images.join("\n")}
            onChange={(value) =>
              setForm((prev) => ({
                ...prev,
                gallery_images: value.split("\n").map((u) => u.trim()).filter(Boolean),
              }))
            }
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={save.isPending}>
              Cancel
            </Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending}>
              {save.isPending ? "Saving..." : "Save Images"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default OccasionImagesDialog;