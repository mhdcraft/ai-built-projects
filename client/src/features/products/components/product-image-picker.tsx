import { IMAGE_MAX_BYTES, IMAGE_MIME_TYPES } from '@inv/shared';
import { ImagePlusIcon, Trash2Icon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { formatNumber } from '@/lib/format';

interface ProductImagePickerProps {
  /** The product's saved image, if it has one. */
  currentUrl: string | null;
  /** A newly chosen file, not uploaded until the form is saved. */
  file: File | null;
  /** The saved image is marked for removal. */
  removed: boolean;
  onFileChange: (file: File | null) => void;
  onRemovedChange: (removed: boolean) => void;
}

const MAX_MB = IMAGE_MAX_BYTES / (1024 * 1024);

/** Image choice with a preview. The server re-checks type and size; this just fails fast. */
export function ProductImagePicker({
  currentUrl,
  file,
  removed,
  onFileChange,
  onRemovedChange,
}: ProductImagePickerProps) {
  const input = useRef<HTMLInputElement>(null);
  // The preview URL is made in the event handlers (not in an effect) and released when replaced or on unmount.
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const latestUrl = useRef<string | null>(null);

  const showPreview = (next: File | null) => {
    if (latestUrl.current) URL.revokeObjectURL(latestUrl.current);
    latestUrl.current = next ? URL.createObjectURL(next) : null;
    setPreviewUrl(latestUrl.current);
  };

  useEffect(
    () => () => {
      if (latestUrl.current) URL.revokeObjectURL(latestUrl.current);
    },
    [],
  );

  const shown = previewUrl ?? (removed ? null : currentUrl);

  const onPick = (picked: File | undefined) => {
    if (!picked) return;
    if (!(IMAGE_MIME_TYPES as readonly string[]).includes(picked.type)) {
      toast.error('تصویر باید jpg، png یا webp باشد');
    } else if (picked.size > IMAGE_MAX_BYTES) {
      toast.error(`حجم تصویر باید حداکثر ${formatNumber(MAX_MB)} مگابایت باشد`);
    } else {
      showPreview(picked);
      onFileChange(picked);
      onRemovedChange(false);
    }
    // Lets the same file be picked again after it was cleared.
    if (input.current) input.current.value = '';
  };

  return (
    <div className="flex items-center gap-4">
      {shown ? (
        <img src={shown} alt="پیش‌نمایش تصویر کالا" className="size-24 rounded-md border object-cover" />
      ) : (
        <span className="flex size-24 items-center justify-center rounded-md border border-dashed bg-muted text-muted-foreground">
          <ImagePlusIcon className="size-6" aria-hidden />
        </span>
      )}
      <div className="space-y-2">
        <input
          ref={input}
          type="file"
          accept={IMAGE_MIME_TYPES.join(',')}
          className="sr-only"
          aria-label="انتخاب تصویر کالا"
          onChange={(event) => onPick(event.target.files?.[0])}
        />
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
            <ImagePlusIcon /> {shown ? 'تغییر تصویر' : 'انتخاب تصویر'}
          </Button>
          {shown && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                if (file) {
                  showPreview(null);
                  onFileChange(null);
                } else onRemovedChange(true);
              }}
            >
              <Trash2Icon /> حذف تصویر
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          jpg، png یا webp، حداکثر {formatNumber(MAX_MB)} مگابایت (اختیاری)
        </p>
      </div>
    </div>
  );
}
