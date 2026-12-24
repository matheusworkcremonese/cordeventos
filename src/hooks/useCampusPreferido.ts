import { useEffect, useState } from 'react'
import { campusPadraoDaPessoa, type FiltroCampus } from '../lib/campusPreferencia'
import { useSessao } from './useStore'

export function useCampusPreferido(): [FiltroCampus, (valor: FiltroCampus) => void] {
  const sessao = useSessao()
  const [campus, setCampus] = useState<FiltroCampus>(() => campusPadraoDaPessoa(sessao))
  useEffect(() => {
    setCampus(campusPadraoDaPessoa(sessao))
  }, [sessao.id, sessao.campus])
  return [campus, setCampus]
}
