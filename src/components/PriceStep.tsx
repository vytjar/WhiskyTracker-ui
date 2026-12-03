import { formatPrice } from '../format';
import styles from './PriceStep.module.css';

/**
 * A shelf-price change: the previous and the current price side by side with a step between,
 * never a reduction amount, percentage or strikethrough (alcohol discounts can't be advertised).
 */
export function PriceStep({
  previous,
  price,
  className,
}: {
  previous: number;
  price: number;
  className?: string;
}) {
  const up = price > previous;
  const before = formatPrice(previous);
  const now = formatPrice(price);
  return (
    <span
      className={className}
      role="img"
      aria-label={`Price went ${up ? 'up' : 'down'} from ${before} to ${now}`}
    >
      <span className={styles.previous}>{before}</span>
      <Step up={up} />
      <strong>{now}</strong>
    </span>
  );
}

/** A small step, the same shape as the price-history chart's lines. */
function Step({ up }: { up: boolean }) {
  return (
    <svg className={styles.step} width="18" height="12" viewBox="0 0 18 12" aria-hidden="true">
      <path d={up ? 'M1 10h7V2h9' : 'M1 2h7v8h9'} />
    </svg>
  );
}
