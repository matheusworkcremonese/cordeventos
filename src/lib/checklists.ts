export const CHECKLIST_INSCRICAO: { id: string; label: string }[] = [
  { id: 'projeto', label: 'Projeto recebido' },
  { id: 'revisao', label: 'Revisão Eventos' },
  { id: 'grc', label: 'Abertura GRC' },
  { id: 'registros', label: 'Cadastro Registros' },
  { id: 'oferta', label: 'Oferta / EventMaster ou Even3' },
  { id: 'orcamento', label: 'Orçamentação (3 cotações acima de R$ 1.000 / RM Suprimentos)' },
  { id: 'link', label: 'Link online / Teams palestrantes' },
  { id: 'ata', label: 'Ata de presença' },
  { id: 'pos', label: 'Pós-evento (relatórios, matrícula posterior, RAF, certificação)' },
]

export const CHECKLIST_FORMATURA: { id: string; label: string }[] = [
  { id: 'pre_reserva', label: 'Pré-reserva Pe. Werner / Teatro Unisinos' },
  { id: 'uagrad', label: 'Aprovação UAGRAD' },
  { id: 'orcamentos', label: 'Orçamentos / ECAD' },
  { id: 'reuniao', label: 'Reunião Geral e Comissões' },
  { id: 'formularios', label: 'Formulários (comissão, informações, ordem de chamada, sonorização)' },
  { id: 'ensaio', label: 'Ensaio / Missa' },
  { id: 'montagem', label: 'Montagem / Checklist / Nominata / Roteiro' },
  { id: 'solenidade', label: 'Solenidade' },
  { id: 'pos', label: 'Pós-formatura' },
]

export function progressoChecklist(itens: { id: string }[], marcados?: Record<string, boolean>): string {
  const feitos = itens.filter((i) => marcados?.[i.id]).length
  return `${feitos}/${itens.length}`
}
