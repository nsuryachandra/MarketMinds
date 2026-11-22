import { AlertTriangle, Loader2, RefreshCw, SearchX } from 'lucide-react'
import { cn, humanizeMarketText } from '../../lib/utils'

function readableError(error) {
  if (error?.code === 'network_error') {
    return 'Market data could not be reached. Check your connection and try again.'
  }
  if (error?.code === 'ai_timeout') {
    return 'The assistant took too long to respond. Try a shorter question or retry.'
  }
  if (error?.code === 'ai_rate_limited') {
    return 'The assistant is busy right now. Try again in a moment.'
  }
  if (error?.code === 'ai_unavailable') {
    return 'The assistant is temporarily unavailable. Market analysis is still available.'
  }
  if (error?.message && !/fastapi|sqlite|nvidia|api key|backend|provider/i.test(error.message)) {
    return error.message
  }
  return 'Market analysis is temporarily unavailable. Please retry.'
}

export function LoadingBlock({ label = 'Preparing market analysis…', className }) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-line/80 bg-white p-6 shadow-2xs space-y-4 animate-in fade-in duration-300',
        className,
      )}
      role="status"
    >
      <div className="flex items-center justify-between border-b border-line/60 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-75"></span>
            <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-500"></span>
          </span>
          <p className="text-[13px] font-semibold text-ink">{label}</p>
        </div>
        <span className="text-[11px] font-medium tracking-wide text-ink-faint">Live market data</span>
      </div>
      <div className="space-y-3 pt-1">
        <div className="h-4 w-3/4 skeleton-bone rounded" />
        <div className="h-3 w-1/2 skeleton-bone rounded" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div className="h-16 rounded-xl skeleton-bone" />
          <div className="h-16 rounded-xl skeleton-bone" />
          <div className="h-16 rounded-xl skeleton-bone" />
        </div>
      </div>
    </div>
  )
}

export function ErrorBlock({
  error,
  onRetry,
  title = 'Market data could not be loaded',
  className,
}) {
  return (
    <div
      className={cn(
        'flex min-h-[180px] flex-col items-center justify-center gap-3 rounded-2xl border border-coral-200 bg-coral-50/60 px-6 py-10 text-center',
        className,
      )}
      role="alert"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-coral-200 bg-white text-coral-700">
        <AlertTriangle className="h-4 w-4" />
      </span>
      <div className="max-w-md">
        <p className="text-[13px] font-semibold text-ink">{title}</p>
        <p className="mt-1 text-[12px] leading-relaxed text-ink-mute">{readableError(error)}</p>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary h-9 px-3 text-[12px]">
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  )
}

export function EmptyBlock({
  title = 'No data for this selection',
  description = 'Try another category, locality, or catchment radius.',
  icon: Icon = SearchX,
  className,
}) {
  return (
    <div
      className={cn(
        'flex min-h-[150px] flex-col items-center justify-center gap-2 rounded-xl border border-line bg-[#FBFCFE] px-6 py-8 text-center',
        className,
      )}
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white text-ink-faint">
        <Icon className="h-4 w-4" />
      </span>
      <p className="text-[13px] font-semibold text-ink">{title}</p>
      <p className="max-w-md text-[12px] leading-relaxed text-ink-mute">{description}</p>
    </div>
  )
}

export function InlineError({ error, onRetry, className }) {
  if (!error) return null
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-2 rounded-lg border border-coral-200 bg-coral-50/70 px-3 py-2 text-[11.5px] font-medium text-coral-800',
        className,
      )}
      role="alert"
    >
      <span>{readableError(error)}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="font-semibold underline underline-offset-2">
          Retry
        </button>
      )}
    </div>
  )
}

export function SourceNote({ children, className }) {
  const text = typeof children === 'string' ? humanizeMarketText(children) : children
  return (
    <p className={cn('text-[11px] font-medium leading-relaxed text-ink-faint', className)}>
      {text}
    </p>
  )
}
