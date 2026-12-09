import { APP_NAME } from '../config'

/** Logotipo: el nombre subrayado con fosforito y un bocadillo de diálogo. */
export const Logo = ({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) => {
  const text = { sm: 'text-xl', md: 'text-2xl', lg: 'text-5xl' }[size]
  return (
    <span className={`inline-flex items-center gap-1.5 font-display font-black tracking-tight ${text}`}>
      <svg viewBox="0 0 32 32" aria-hidden className="h-[1.1em] w-[1.1em] -rotate-6">
        <path
          d="M5 6.5C5 5.1 6.1 4 7.5 4h17C25.9 4 27 5.1 27 6.5v12c0 1.4-1.1 2.5-2.5 2.5H14l-6 5v-5h-.5C6.1 21 5 19.9 5 18.5z"
          fill="var(--color-mark-yellow)"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M11 11.5h10M11 15h6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <span className="mark">{APP_NAME}</span>
    </span>
  )
}
