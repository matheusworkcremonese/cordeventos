import { useSyncExternalStore } from 'react'
import { getState, sessaoAtual, subscribe } from '../services/store'

export function useAppState() {
  return useSyncExternalStore(subscribe, getState, getState)
}

export function useSessao() {
  useAppState()
  return sessaoAtual()
}
