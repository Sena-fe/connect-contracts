import { createFileRoute } from '@tanstack/react-router';
import { usePersona } from '@/components/connect/PersonaContext';
import { pageHead } from '@/lib/meta';
import { SupplierHome } from '@/components/connect/SupplierHome';
import { LegalHome } from '@/components/connect/LegalHome';
import { OpsHome } from '@/components/connect/OpsHome';
import { BuyerHome } from '@/components/connect/BuyerHome';

export const Route = createFileRoute('/')({
  head: pageHead('Home', 'What is waiting on you, upcoming deadlines and contracts in flight in Connect Contracts.'),
  component: Home,
});

function Home() {
  const { persona } = usePersona();
  if (persona === 'Supplier') return <SupplierHome />;
  if (persona === 'Legal') return <LegalHome />;
  if (persona === 'Ops') return <OpsHome />;
  return <BuyerHome />;
}
