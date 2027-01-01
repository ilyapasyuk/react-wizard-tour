import { useEffect, useRef, useState } from 'react'

import { Card } from './Card.js'
import { clampStep } from './steps.js'
import type { WizardCloseReason, WizardProps } from './types.js'

export function Wizard({
  steps,
  open: openProp,
  defaultOpen = true,
  onOpenChange,
  step: stepProp,
  defaultStep = 0,
  onStepChange,
  onStepView,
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
  const visible = open && step !== undefined

  const onStepViewRef = useRef(onStepView)
  onStepViewRef.current = onStepView
  const enteredAtRef = useRef<number | null>(null)

  useEffect(() => {
    if (!visible) {
      enteredAtRef.current = null
      return
    }
    const now = performance.now()
    const msOnPrevious =
      enteredAtRef.current === null ? 0 : Math.max(0, Math.round(now - enteredAtRef.current))
    enteredAtRef.current = now
    onStepViewRef.current?.(index, { msOnPrevious })
  }, [visible, index])

  if (!visible) {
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
