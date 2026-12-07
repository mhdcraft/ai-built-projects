import { Link } from 'react-router';
import { Button } from '@/components/ui/button';

/** The call to action of every empty Dashboard block: stock starts on the Products page. */
export function GoToProducts() {
  return (
    <Button asChild variant="outline">
      <Link to="/products">رفتن به کالاها</Link>
    </Button>
  );
}
