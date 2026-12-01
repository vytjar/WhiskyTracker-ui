import { Link } from 'react-router';
import type { Schemas } from '../api/client';
import { formatAttributes, formatPrice } from '../format';
import { ProductImage } from './ProductImage';
import styles from './ProductCard.module.css';

export function ProductCard({ product }: { product: Schemas['ProductSummary'] }) {
  const attributes = formatAttributes(product);
  return (
    <Link to={`/product/${product.id}`} className={styles.card}>
      <ProductImage src={product.imageUrl} size={64} />
      <div className={styles.body}>
        <h2 className={styles.name}>{product.name}</h2>
        {attributes && <p className={styles.meta}>{attributes}</p>}
        <p className={styles.meta}>
          {product.storeCount === 1 ? '1 store' : `${product.storeCount} stores`}
          {!product.inStock && <span className={styles.out}> · out of stock</span>}
        </p>
      </div>
      <div className={styles.price}>
        {product.lowestPrice != null ? (
          <>
            <strong>{formatPrice(product.lowestPrice)}</strong>
            {product.lowestPriceStore && <span>{product.lowestPriceStore.name}</span>}
          </>
        ) : (
          <span>No price</span>
        )}
      </div>
    </Link>
  );
}
