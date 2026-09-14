import { cn } from '@/lib/utils';

interface BrandMarkProps {
  className?: string;
  /**
   * « auto » suit le thème : traits noirs sur fond clair, traits clairs sur
   * fond sombre. « dark » force la version claire, pour un aplat sombre.
   */
  tone?: 'auto' | 'dark';
}

/** Monogramme SynerZam, le « S » bordeaux et noir, lisible sur tout fond. */
export const BrandMark = ({ className, tone = 'auto' }: BrandMarkProps) => (
  <>
    {tone === 'auto' && (
      <img src="/logosansbg.png" alt="" width={40} height={40} className={cn('object-contain dark:hidden', className)} />
    )}
    <img
      src="/logosansbg-dark.png"
      alt=""
      width={40}
      height={40}
      className={cn('object-contain', tone === 'auto' && 'hidden dark:block', className)}
    />
  </>
);
