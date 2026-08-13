import { MountGate } from '@/components/shared/MountGate';
import { ShopShell } from '@/components/shell/ShopShell';

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <MountGate>
      <ShopShell>{children}</ShopShell>
    </MountGate>
  );
}
