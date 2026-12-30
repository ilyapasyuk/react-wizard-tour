import { useState, useSyncExternalStore } from 'react'

import { Card } from './Card.js'
import { clampStep } from './steps.js'
import type { WizardCloseReason, WizardProps } from './types.js'

// React reads the server snapshot on the server and during hydration,
// then switches to the client snapshot once the page is mounted.
const subscribe = () => () => undefined
const getClientSnapshot = () => true
const getServerSnapshot = () => false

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
  className,
}: WizardProps) {
  const [openState, setOpenState] = useState(defaultOpen)
  const [stepState, setStepState] = useState(defaultStep)
  const open = openProp ?? openState
  const index = clampStep(stepProp ?? stepState, steps.length)
  const step = steps[index]
  const mounted = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot)

  if (!mounted || !open || !step) {
    return null
  }

  const close = (reason: WizardCloseReason) => {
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
