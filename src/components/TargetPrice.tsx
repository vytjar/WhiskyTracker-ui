import { useId, useState, type FormEvent } from 'react';
import { errorMessage } from '../api/errors';
import { formatPrice } from '../format';
import { parseTarget, targetText, useSetTarget, type WatchlistItem } from '../watchlist';
import styles from './TargetPrice.module.css';

/**
 * The alert price of a followed bottle: shown as text with "Change", or edited in place.
 * It's a threshold on the shelf price, nothing more: an alert comes when the price is at or below it.
 */
export function TargetPrice({ item }: { item: WatchlistItem }) {
  const [editing, setEditing] = useState(false);
  if (editing) return <TargetForm item={item} onDone={() => setEditing(false)} />;
  return (
    <p className={styles.target}>
      {item.targetPrice != null ? (
        <>
          Alert at or below <strong>{formatPrice(item.targetPrice)}</strong>{' '}
          <button type="button" className="link-button" onClick={() => setEditing(true)}>
            Change
          </button>
        </>
      ) : (
        <button type="button" className="link-button" onClick={() => setEditing(true)}>
          Set an alert price
        </button>
      )}
    </p>
  );
}

function TargetForm({ item, onDone }: { item: WatchlistItem; onDone: () => void }) {
  const [text, setText] = useState(targetText(item.targetPrice));
  const [invalid, setInvalid] = useState<string | null>(null);
  const setTarget = useSetTarget();
  const inputId = useId();
  const errorId = useId();

  const save = (targetPrice: number | null) =>
    setTarget.mutate({ id: item.id, targetPrice }, { onSuccess: onDone });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseTarget(text);
    if (!parsed.ok) return setInvalid(parsed.message);
    setInvalid(null);
    if (parsed.value === item.targetPrice) return onDone();
    save(parsed.value);
  };

  const error = invalid ?? (setTarget.isError ? errorMessage(setTarget.error) : null);
  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <label htmlFor={inputId}>Alert when the shelf price is at or below</label>
      <div className={styles.row}>
        <span className={styles.field}>
          <input
            id={inputId}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            // Opened by the user's own tap on "Change", so focus belongs here.
            autoFocus
            placeholder="79,99"
            value={text}
            aria-invalid={!!invalid}
            aria-describedby={error ? errorId : undefined}
            onChange={(e) => setText(e.target.value)}
          />
          <span aria-hidden="true">€</span>
        </span>
        <button type="submit" className="button" disabled={setTarget.isPending}>
          {setTarget.isPending ? 'Saving…' : 'Save'}
        </button>
        <button type="button" className="link-button" onClick={onDone}>
          Cancel
        </button>
      </div>
      {item.targetPrice != null && (
        <button
          type="button"
          className="link-button"
          disabled={setTarget.isPending}
          onClick={() => save(null)}
        >
          Remove alert price
        </button>
      )}
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
