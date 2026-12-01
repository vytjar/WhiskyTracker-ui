import { useState } from 'react';
import styles from './ProductImage.module.css';

/** Store image of the bottle; a neutral placeholder if there is none or it fails to load. */
export function ProductImage({ src, size }: { src: string | null | undefined; size: number }) {
  const [failed, setFailed] = useState(false);
  const style = { width: size, height: size };
  if (!src || failed)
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
      onError={() => setFailed(true)}
    />
  );
}
