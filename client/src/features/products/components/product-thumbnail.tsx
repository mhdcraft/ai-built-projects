import { ImageIcon } from 'lucide-react';

/** 40 px product image, or a placeholder icon when the product has none. */
export function ProductThumbnail({ imageUrl }: { imageUrl: string | null }) {
  return imageUrl ? (
    <img src={imageUrl} alt="" className="size-10 rounded-md border object-cover" />
  ) : (
    <span className="flex size-10 items-center justify-center rounded-md border bg-muted text-muted-foreground">
      <ImageIcon className="size-4" aria-hidden />
    </span>
  );
}
