import { describe, expect, it } from 'vitest'
import {
  exigeGestaoAcademica,
  exigeGestaoAcademicaEvento,
  proximoStatusAposTriagem,
  solicitanteInformaCentroCusto,
  validarCentroCustoSolicitante,
} from '../src/lib/workflow'

describe('roteamento de triagem e centro de custo', () => {
  it('tipos acadêmicos seguem para a Gestão Acadêmica', () => {
    expect(exigeGestaoAcademica('Acadêmico')).toBe(true)
    expect(exigeGestaoAcademicaEvento({ tipo: 'Institucional', ehFormatura: true })).toBe(true)
    expect(exigeGestaoAcademica('Atividade de Aula')).toBe(true)
    expect(proximoStatusAposTriagem('Acadêmico')).toBe('aguardando_gestao_academica')
    expect(proximoStatusAposTriagem('Institucional', true)).toBe('aguardando_gestao_academica')
  })

  it('demais tipos exigem CC e aprovador do solicitante e pulam a Gestão Acadêmica', () => {
    expect(solicitanteInformaCentroCusto('Institucional')).toBe(true)
    expect(solicitanteInformaCentroCusto('Cedência')).toBe(true)
    expect(proximoStatusAposTriagem('Institucional')).toBe('aguardando_produtor')
    expect(validarCentroCustoSolicitante({
      tipo: 'Institucional',
      centroCusto: '',
      aprovadorCustoNome: '',
      aprovadorCustoEmail: '',
    })).toMatch(/Centro de Custo/)
    expect(validarCentroCustoSolicitante({
      tipo: 'Institucional',
      centroCusto: 'CC-1',
      aprovadorCustoNome: 'Marina',
      aprovadorCustoEmail: 'marina@unisinos.br',
    })).toBeNull()
  })
})
