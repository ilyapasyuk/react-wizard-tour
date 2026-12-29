import { useState } from 'react'

import { Card } from './Card.js'
import { clampStep } from './steps.js'
import { isTourCompleted, markTourCompleted } from './storage.js'
import type { WizardCloseReason, WizardProps } from './types.js'

export function Wizard({
  steps,
  open: openProp,
  defaultOpen = true,
  onOpenChange,
  step: stepProp,
  defaultStep = 0,
  onStepChange,
  labels,
  spotlight = true,
  scrollToTarget = true,
  storageKey,
  className,
}: WizardProps) {
  const [openState, setOpenState] = useState(() => defaultOpen && !isTourCompleted(storageKey))
  const [stepState, setStepState] = useState(defaultStep)
  const open = openProp ?? openState
  const index = clampStep(stepProp ?? stepState, steps.length)
  const step = steps[index]

  if (!open || !step) {
    return null
  }

  const close = (reason: WizardCloseReason) => {
    markTourCompleted(storageKey, reason)
    setOpenState(false)
    onOpenChange?.(false, reason)
  }

  const goTo = (next: number) => {
    setStepState(next)
    onStepChange?.(next)
  }

  return (
    <Card
      step={step}
      index={index}
      total={steps.length}
      labels={labels}
      spotlight={spotlight}
      scrollToTarget={scrollToTarget}
      className={className}
      onNavigate={goTo}
      onClose={close}
    />
  )
}
