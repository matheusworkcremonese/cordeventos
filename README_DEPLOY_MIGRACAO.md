# Implantação, Supabase e migração de domínio

## 1. Modo demonstração (padrão)

Não é necessário configurar nada. O app grava rascunhos e o estado da demo no `localStorage`. Use o seletor **Ver como** para alternar papéis.

## 2. Ligar o Supabase

1. Crie um projeto no Supabase (plano gratuito serve).
2. No SQL Editor, execute nesta ordem:
   - `supabase/001_schema.sql`
   - `supabase/002_seed_catalogs.sql`
3. Em Authentication, habilite e-mail institucional / SSO da Intranet e cadastre os usuários. Quem autenticar sem linha em `acessos_equipe` deve ver somente Solicitar.
4. Vincule cada login ao perfil:

```sql
UPDATE perfis
SET auth_user_id = '<uuid do auth.users>'
WHERE email = 'matheuscremonese@unisinos.br';
```

5. Copie `.env.example` para `.env.local`:

```
VITE_SUPABASE_URL=https://<projeto>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<chave publishable>
VITE_SUPABASE_ANON_KEY=<chave anon, fallback>
VITE_APP_URL=https://seu-dominio
```

A chave pública do cliente deve ser a **publishable key**. `VITE_SUPABASE_ANON_KEY` existe só como fallback.

6. Em Authentication → URL Configuration, cadastre:
   - Site URL: o valor de `VITE_APP_URL` ou a origem atual
   - Redirect URLs: `https://seu-dominio/**` e `http://localhost:5173/**`

O código **não** fixa domínio: rotas são relativas e callbacks usam `VITE_APP_URL` ou `window.location.origin`.

## 3. Trocar o Excel da Gestão Acadêmica pelo modelo oficial

O arquivo gerado hoje já sai formatado para anexar no e-mail. Quando o `.xlsx` institucional estiver disponível:

1. Salve o modelo em `public/templates/gestao-academica.xlsx`.
2. Abra `src/services/excelExport.ts`.
3. Implemente `preencherModeloOficial`: carregue o modelo com ExcelJS (`workbook.xlsx.load`) e escreva as respostas nas células combinadas, **sem** recriar estilos.
4. Faça `baixarPlanilhaGestaoAcademica` usar o modelo quando o arquivo existir; o layout atual permanece como fallback.

Não altere o questionário para isso: as perguntas ficam em `src/config/intakeSchema.ts`.

## 4. GitHub Pages e domínio próprio da Unisinos

O build usa `base: process.env.VITE_BASE_PATH || './'`. As rotas usam `HashRouter`, então recarregar `https://matheusworkcremonese.github.io/cordeventos/#/agenda` não gera 404.

1. Publique o repositório em `matheusworkcremonese/cordeventos`.
2. Em Settings → Pages, escolha **GitHub Actions**.
3. O workflow `.github/workflows/deploy-pages.yml` faz o build com `VITE_BASE_PATH=/cordeventos/` e publica a pasta `dist`.
4. O endereço fica `https://matheusworkcremonese.github.io/cordeventos/`.

Para o domínio próprio da Unisinos:

1. Publique com `VITE_BASE_PATH=/` ou deixe `VITE_BASE_PATH` vazio (`./`).
2. Aponte o DNS do domínio institucional para a hospedagem.
3. Atualize `VITE_APP_URL` e as Redirect URLs do Supabase.
4. Não há URL absoluta no código da interface.

## 5. Papéis

| Papel | O que faz |
|---|---|
| Coordenador/Admin | Tudo, inclusive delegar `pode_definir_produtor` |
| Produtor | Cria/edita; se delegado, define o Produtor Responsável |
| Responsável pela Escala | Define quem toca o evento no dia |
| Gestão Acadêmica | Aprova, registra CC, baixa o Excel padrão |
| Técnico | Não cria eventos; vê agenda, escala e notas |
| Solicitante | Abre pedido e acompanha protocolo |

## 6. Regras de Centro de Custo

- Tipos com aprovação da Gestão Acadêmica (Acadêmico, Atividade de Aula) e eventos marcados como Formatura: o CC é registrado na aprovação.
- Demais tipos: o solicitante informa CC, nome, setor e e-mail de quem aprova o custo.
