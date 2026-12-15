import { lazy, Suspense, type JSX } from 'react';
import { Lock } from 'lucide-react';

import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const MilkyWay = lazy(() => import('@/components/MilkyWay'));

export interface UnauthorizedProps {
  title?: string;
  body?: string;
}

export function Unauthorized({
  title = 'Unauthorized Access',
  body = 'You must enter Access Key or Invalid Access Key.',
}: UnauthorizedProps): JSX.Element {
  return (
    <div className="relative min-h-screen w-full overflow-hidden text-foreground select-none">
      <Suspense fallback={null}>
        <MilkyWay fadeInDuration={2000} />
      </Suspense>

      <div className="fixed inset-0 z-10 flex items-center justify-center bg-background/30 p-4 backdrop-blur-[3px]">
        <Card
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="unauthorized-modal-title"
          aria-describedby="unauthorized-modal-body"
          className="w-full max-w-md border-border/60 bg-card/75 text-center shadow-2xl backdrop-blur-md"
        >
          <CardHeader className="gap-3 py-2 text-center">
            <div className="mx-auto mb-1 flex size-12 items-center justify-center rounded-xl border border-destructive/30 bg-destructive/10 text-destructive">
              <Lock className="size-6" aria-hidden="true" />
            </div>

            <CardTitle id="unauthorized-modal-title" className="text-xl tracking-tight sm:text-2xl">
              {title}
            </CardTitle>

            <CardDescription id="unauthorized-modal-body" className="text-sm leading-relaxed">
              {body}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}

export default Unauthorized;
