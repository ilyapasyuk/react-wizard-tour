import type { ReactNode, RefObject } from 'react'

/**
 * Where a step points.
 * - string: CSS selector, resolved with `document.querySelector`.
 * - ref: React ref to the element.
 */
export type WizardTarget = string | RefObject<Element | null>

export type WizardPlacement = 'top' | 'right' | 'bottom' | 'left'

export interface WizardStep {
  target: WizardTarget
  title: ReactNode
  description?: ReactNode
  /** Preferred side. The card flips to the opposite side when it does not fit. Default: `right`. */
  placement?: WizardPlacement
}

/** Why the tour closed. */
export type WizardCloseReason = 'close' | 'escape' | 'finish'

/** Timing information passed to `onStepView`. */
export interface WizardStepViewInfo {
  /** Milliseconds spent on the previous step, or `0` for the first step shown after opening. */
  msOnPrevious: number
}

export interface WizardLabels {
  prev?: ReactNode
  next?: ReactNode
  finish?: ReactNode
  close?: ReactNode
  /** Step counter, e.g. `(1, 5) => '1 of 5'`. */
  counter?: (step: number, total: number) => ReactNode
}

export interface WizardProps {
  steps: readonly WizardStep[]

  /** Controlled visibility. Pair with `onOpenChange`. */
  open?: boolean
  /** Initial visibility when uncontrolled. Default: `true`. */
  defaultOpen?: boolean
  onOpenChange?: (open: boolean, reason: WizardCloseReason) => void

  /** Controlled zero-based step index. Pair with `onStepChange`. */
  step?: number
  /** Initial step when uncontrolled. Default: `0`. */
  defaultStep?: number
  onStepChange?: (step: number) => void
  /** Called when a step becomes visible, with time spent on the previous step. */
  onStepView?: (step: number, info: WizardStepViewInfo) => void

  labels?: WizardLabels
  /** Dim the page and outline the target. Clicks still reach the page. Default: `true`. */
  spotlight?: boolean
  /** Scroll the target into view on each step. Default: `true`. */
  scrollToTarget?: boolean
  className?: string
}
