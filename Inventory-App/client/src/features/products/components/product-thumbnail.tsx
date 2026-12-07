import { ImageIcon } from 'lucide-react';

/** 40 px product image, or a placeholder icon when the product has none. */
export function ProductThumbnail({ imageUrl }: { imageUrl: string | null }) {
  return imageUrl ? (
    <img
      src={imageUrl}
      alt=""
      className="size-10 rounded-sm border object-cover in-data-[density=compact]:size-7"
    />
  ) : (
    <span className="flex size-10 items-center justify-center rounded-sm border border-dashed text-muted-foreground in-data-[density=compact]:size-7">
      <ImageIcon className="size-4" aria-hidden />
    </span>
  );
}
