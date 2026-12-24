import { lazy, Suspense, useEffect, useState, type ComponentProps } from 'react';

// three.js is large, so the 3D visuals load after the page itself is already usable.
const Hero = lazy(() => import('./HeroSculpture3D.tsx').then((m) => ({ default: m.HeroSculpture3D })));
const Calculator = lazy(() => import('./CalculatorScene3D.tsx').then((m) => ({ default: m.CalculatorScene3D })));
const Lic = lazy(() => import('./LicScene3D.tsx').then((m) => ({ default: m.LicScene3D })));

/** Becomes true once the browser has painted the page and has a spare moment. */
function useIdle() {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => setIdle(true), { timeout: 800 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(() => setIdle(true), 200);
    return () => window.clearTimeout(id);
  }, []);
  return idle;
}

export function HeroSculpture3D() {
  const idle = useIdle();
  return idle ? (
    <Suspense fallback={null}>
      <div className="page-enter h-full w-full">
        <Hero />
      </div>
    </Suspense>
  ) : null;
}

export function CalculatorScene3D(props: ComponentProps<typeof Calculator>) {
  const idle = useIdle();
  const placeholder = <div className="h-60 w-full rounded-xl bg-[#0A162D] sm:h-64" />;
  return idle ? (
    <Suspense fallback={placeholder}>
      <Calculator {...props} />
    </Suspense>
  ) : (
    placeholder
  );
}

export function LicScene3D(props: ComponentProps<typeof Lic>) {
  const idle = useIdle();
  const placeholder = <div className="h-[210px] w-full rounded-2xl bg-[#0B1C3D] sm:h-[240px]" />;
  return idle ? (
    <Suspense fallback={placeholder}>
      <Lic {...props} />
    </Suspense>
  ) : (
    placeholder
  );
}
