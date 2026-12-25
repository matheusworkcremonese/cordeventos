import { useSyncExternalStore } from 'react'
import { checklistSnapshot, subscribeChecklist } from '../lib/checklistEvento'

export function useChecklist() {
  return useSyncExternalStore(subscribeChecklist, checklistSnapshot, checklistSnapshot)
}

export function notificarChecklist() {
  checklistSnapshot()
}
