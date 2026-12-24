# CordEventos v2

Gestão de eventos da Unisinos — protótipo novo, separado, rápido e limpo.

## Como rodar

```bash
npm install
npm run dev
```

Sem variáveis de ambiente o app abre em **Modo Demonstração**, com a equipe real de SL e POA, 229 locais, 186 cursos e feriados 2027 por campus, além de pedidos em todas as etapas do fluxo. No seletor **Ver como**, o perfil **Solicitante (Intranet)** vê só a área de Solicitar; a equipe usa as guias liberadas em Cadastros → Acessos da Equipe.

## Scripts

- `npm run dev` — desenvolvimento
- `npm test` — testes de fluxo, conflito, escala, acessos, alertas e Excel
- `npm run build` — build de produção

## Documentação

- `README_DEPLOY_MIGRACAO.md` — Supabase, GitHub Pages, modelo Excel oficial e domínio próprio
- `src/config/intakeSchema.ts` — questionário declarativo
- `src/services/excelExport.ts` — geração `.xlsx` e ponto de extensão do modelo oficial
- `supabase/001_schema.sql` e `supabase/002_seed_catalogs.sql`
