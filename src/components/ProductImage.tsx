import { useState } from 'react';
import styles from './ProductImage.module.css';

/** Store image of the bottle; a neutral placeholder if there is none or it fails to load. */
export function ProductImage({ src, size }: { src: string | null | undefined; size: number }) {
  // Remember which src failed, so a new src (another product) gets its own chance to load.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const style = { width: size, height: size };
  if (!src || failedSrc === src)
    return <div className={styles.placeholder} style={style} aria-hidden="true" />;
  return (
    <img
      className={styles.image}
      style={style}
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
    />
  );
}
