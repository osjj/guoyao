import Image from "next/image";
import type { Locale } from "@/i18n/routing";
import { editorialMedia } from "@/i18n/editorial-media";
import type { CaseStudyImage } from "@/lib/case-study-content";
import { canOptimizeImage } from "@/lib/image-optimization";
import { ImagePreviewButton } from "@/components/admin/image-preview";
import styles from "./case-study-image-gallery.module.css";

export function CaseStudyImageGallery({ images, label, locale = "en", bodyLocale = "en" }: {
  images: readonly CaseStudyImage[];
  label: string;
  locale?: Locale;
  bodyLocale?: Locale;
}) {
  if (images.length === 0) return null;

  const text = locale === "en" ? undefined : editorialMedia[locale];
  const multiple = images.length > 1;
  // Next.js serializes server-rendered keys into the page. Keep URLs out of them.
  return (
    <div className={`${styles.gallery} ${multiple ? styles.multiple : ""}`} role="group"
      lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} aria-label={text?.gallery(label) ?? `${label} images`}>
      {images.map((image, index) => (
        <figure className={styles.figure} key={`gallery-image-${index}`}>
          <ImagePreviewButton labels={text?.preview} src={image.url} alt={image.alt} className={styles.preview}>
            <Image
              src={image.url}
              alt={image.alt}
              lang={bodyLocale}
              width={1536}
              height={1024}
              unoptimized={!canOptimizeImage(image.url)}
              loading="lazy"
              sizes={multiple ? "(min-width: 1000px) 30vw, (min-width: 761px) 40vw, 92vw" : "(min-width: 1000px) 60vw, 92vw"}
            />
          </ImagePreviewButton>
          {image.caption && <figcaption lang={bodyLocale} dir="auto">{image.caption}</figcaption>}
        </figure>
      ))}
    </div>
  );
}
