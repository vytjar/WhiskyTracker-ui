import { useParams } from 'react-router';
import { Placeholder } from '../components/Placeholder';

export function ProductPage() {
  const { id } = useParams();
  return (
    <Placeholder title={`Product ${id ?? ''}`.trim()}>
      Current shelf price per store and price history.
    </Placeholder>
  );
}
