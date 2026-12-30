import {
  arrow,
  autoUpdate,
  flip,
  offset,
  type Side,
  shift,
  useFloating,
} from '@floating-ui/react-dom'
import { type KeyboardEvent, type ReactNode, useId, useLayoutEffect, useRef, useState } from 'react'

import { Spotlight } from './Spotlight.js'
import { resolveTarget } from './steps.js'
import type { WizardCloseReason, WizardLabels, WizardStep } from './types.js'

/** Distance between the target and the card; the connector fills it. */
const GAP = 24
/** How long the card and the spotlight glide to a new target. Matches `--_move` in CSS. */
export const MOVE_MS = 320

const DEFAULT_LABELS: Required<WizardLabels> = {
  prev: 'Back',
  next: 'Next',
  finish: 'Finish',
  close: 'Close',
  counter: (step, total) => `${step} of ${total}`,
}

interface CardProps {
  step: WizardStep
  index: number
  total: number
  labels: WizardLabels | undefined
  spotlight: boolean
  scrollToTarget: boolean
  className: string | undefined
  onNavigate: (step: number) => void
  onClose: (reason: WizardCloseReason) => void
}

export function Card({
  step,
  index,
  total,
  labels,
  spotlight,
  scrollToTarget,
  className,
  onNavigate,
  onClose,
}: CardProps) {
  const titleId = useId()
  const descriptionId = useId()
  const isFirst = index === 0
  const isLast = index === total - 1
  const {
    prev = DEFAULT_LABELS.prev,
    next = DEFAULT_LABELS.next,
    finish = DEFAULT_LABELS.finish,
    close = DEFAULT_LABELS.close,
    counter = DEFAULT_LABELS.counter,
  } = labels ?? {}
  const primary = isLast
    ? { label: finish, run: () => onClose('finish') }
    : { label: next, run: () => onNavigate(index + 1) }

  const target = useTarget(step, scrollToTarget)
  const moving = useMoving(index)
  const { refs, style, side, connector } = usePosition(step, target, index)

  const advance = primary.run
  useLayoutEffect(() => {
    if (!target || step.advanceOn !== 'click') return
    const onClick = (event: Event) => {
      // A target such as document.body can contain the card itself.
      if (event.target instanceof Node && refs.floating.current?.contains(event.target)) return
      advance()
    }
    target.addEventListener('click', onClick)
    return () => target.removeEventListener('click', onClick)
  }, [target, step.advanceOn, advance, refs.floating])

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') onClose('escape')
    else if (event.key === 'ArrowRight' && !isLast) onNavigate(index + 1)
    else if (event.key === 'ArrowLeft' && !isFirst) onNavigate(index - 1)
  }

  return (
    <>
      {/* Rendered first so it opens below the card in the top layer. */}
      {spotlight && <Spotlight target={target} moving={moving} />}
      <div
        ref={refs.setFloating}
        popover="manual"
        role="dialog"
        aria-labelledby={titleId}
        aria-describedby={step.description == null ? undefined : descriptionId}
        tabIndex={-1}
        className={className ? `Wizard ${className}` : 'Wizard'}
        data-side={side}
        data-moving={moving || undefined}
        style={style}
        onKeyDown={onKeyDown}
      >
        <div className="Wizard__Progress" aria-hidden="true">
          <div className="Wizard__ProgressFill" style={{ scale: `${(index + 1) / total} 1` }} />
        </div>
        <div className="Wizard__Header">
          <span className="Wizard__Counter">{counter(index + 1, total)}</span>
          <CloseButton label={close} onClick={() => onClose('close')} />
        </div>
        {/* A new key per step replays the content transition; the footer keeps focus. */}
        <div key={`body-${index}`} className="Wizard__Body">
          <div id={titleId} className="Wizard__Title">
            {step.title}
          </div>
          {step.description != null && (
            <div id={descriptionId} className="Wizard__Description">
              {step.description}
            </div>
          )}
        </div>
        <div className="Wizard__Footer">
          {!isFirst && (
            <button type="button" className="Wizard__Button" onClick={() => onNavigate(index - 1)}>
              {prev}
            </button>
          )}
          <button
            type="button"
            className="Wizard__Button Wizard__Button_primary"
            onClick={primary.run}
          >
            {primary.label}
          </button>
        </div>
        {connector}
      </div>
    </>
  )
}

/** A string label becomes the accessible name of a cross icon; any other node is shown as is. */
function CloseButton({ label, onClick }: { label: ReactNode; onClick: () => void }) {
  const iconOnly = typeof label === 'string'
  return (
    <button
      type="button"
      className="Wizard__Close"
      aria-label={iconOnly ? label : undefined}
      onClick={onClick}
    >
      {iconOnly ? (
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path
            d="M3 3l8 8M11 3l-8 8"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        label
      )}
    </button>
  )
}

/** Finds the step's element after commit and scrolls it into view. */
function useTarget(step: WizardStep, scrollToTarget: boolean): Element | null {
  const [target, setTarget] = useState<Element | null>(null)

  useLayoutEffect(() => {
    const element = resolveTarget(step.target)
    setTarget(element)
    if (element && scrollToTarget) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      element.scrollIntoView({
        block: 'center',
        inline: 'nearest',
        behavior: reduce ? 'auto' : 'smooth',
      })
    }
  }, [step.target, scrollToTarget])

  return target
}

/**
 * `true` for `MOVE_MS` after the step changes. CSS animates position only then,
 * so the card glides between targets but tracks scrolling without lag.
 */
function useMoving(index: number): boolean {
  const [moving, setMoving] = useState(false)
  const shown = useRef(index)

  useLayoutEffect(() => {
    if (shown.current === index) return
    shown.current = index
    setMoving(true)
    const timer = setTimeout(() => setMoving(false), MOVE_MS)
    return () => clearTimeout(timer)
  }, [index])

  return moving
}

/**
 * Positions the card next to the target, opens it in the top layer,
 * and moves focus into it for the lifetime of the card.
 * Without a target the card sits in the centre of the viewport.
 */
function usePosition(step: WizardStep, target: Element | null, index: number) {
  const connectorRef = useRef<HTMLDivElement>(null)
  const { refs, floatingStyles, placement, middlewareData } = useFloating({
    strategy: 'fixed',
    placement: step.placement ?? 'right',
    elements: { reference: target },
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(GAP),
      flip({ fallbackAxisSideDirection: 'end', padding: 8 }),
      shift({ padding: 8 }),
      arrow({ element: connectorRef }),
    ],
  })

  useLayoutEffect(() => {
    const dialog = refs.floating.current
    if (!dialog) return
    if (typeof dialog.showPopover === 'function') dialog.showPopover()
    const previous = document.activeElement
    dialog.focus({ preventScroll: true })
    return () => {
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true })
    }
  }, [refs.floating])

  if (!target) {
    return { refs, style: undefined, side: 'center' as const, connector: null }
  }

  const side = placement.split('-')[0] as Side
  const { x, y } = middlewareData.arrow ?? {}
  const connector = (
    <div
      key={`connector-${index}`}
      ref={connectorRef}
      className="Wizard__Connector"
      style={side === 'left' || side === 'right' ? { top: y } : { left: x }}
    />
  )
  return { refs, style: floatingStyles, side, connector }
}
