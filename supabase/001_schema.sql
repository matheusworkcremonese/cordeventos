-- CordEventos v2 — esquema Supabase
-- Idempotente. RLS em todas as tabelas. Autorização via perfis.papel, nunca user_metadata.
-- Não usa auth.role(). Views com security_invoker = true.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN
  CREATE TYPE papel_app AS ENUM (
    'coordenador', 'produtor', 'responsavel_escala', 'gestao_academica', 'tecnico', 'solicitante'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE status_fluxo AS ENUM (
    'solicitado', 'em_triagem', 'aguardando_gestao_academica', 'aguardando_produtor',
    'produtor_definido', 'confirmado', 'concluido', 'devolvido', 'adiado', 'cancelado'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE aprovacao_tipo AS ENUM ('gestao_academica', 'solicitante');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE nivel_atencao AS ENUM ('normal', 'moderada', 'alta');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE tipo_dia_escala AS ENUM (
    'turno', 'folga', 'ferias', 'folga_obrigatoria', 'banco_horas', 'atestado', 'licenca'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS tipos_evento (
  id text PRIMARY KEY,
  nome text NOT NULL UNIQUE,
  aprovacao aprovacao_tipo NOT NULL,
  nivel_atencao_padrao nivel_atencao NOT NULL DEFAULT 'normal',
  janela_antes_padrao integer NOT NULL DEFAULT 1,
  janela_depois_padrao integer NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS locais (
  id text PRIMARY KEY,
  nome text NOT NULL,
  campus text NOT NULL,
  capacidade integer NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true,
  ignora_conflito boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS cursos (
  id text PRIMARY KEY,
  nome text NOT NULL UNIQUE,
  ativo boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS feriados (
  data date PRIMARY KEY,
  nome text NOT NULL,
  abrangencia text NOT NULL
);

CREATE TABLE IF NOT EXISTS perfis (
  id text PRIMARY KEY,
  auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  nome text NOT NULL,
  apelido text NOT NULL,
  email text NOT NULL UNIQUE,
  papel papel_app NOT NULL,
  campus text NOT NULL DEFAULT 'Ambos',
  ativo boolean NOT NULL DEFAULT true,
  pode_criar boolean NOT NULL DEFAULT false,
  pode_editar boolean NOT NULL DEFAULT false,
  pode_definir_produtor boolean NOT NULL DEFAULT false,
  pode_gerir_escala boolean NOT NULL DEFAULT false,
  jornada_padrao text NOT NULL DEFAULT '8h' CHECK (jornada_padrao IN ('8h', '6h')),
  carga_diaria_min integer NOT NULL DEFAULT 480,
  intervalo_padrao_min integer NOT NULL DEFAULT 60,
  banco_horas_inicial_min integer NOT NULL DEFAULT 0,
  criado_em timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE perfis ADD COLUMN IF NOT EXISTS jornada_padrao text NOT NULL DEFAULT '8h';
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS carga_diaria_min integer NOT NULL DEFAULT 480;
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS intervalo_padrao_min integer NOT NULL DEFAULT 60;
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS banco_horas_inicial_min integer NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS horario_padrao_dia (
  pessoa_id text NOT NULL REFERENCES perfis(id) ON DELETE CASCADE,
  dia_semana smallint NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),
  trabalha boolean NOT NULL DEFAULT true,
  entrada time NOT NULL DEFAULT '08:00',
  saida time NOT NULL DEFAULT '17:00',
  PRIMARY KEY (pessoa_id, dia_semana)
);

CREATE TABLE IF NOT EXISTS solicitacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  protocolo text NOT NULL UNIQUE,
  status status_fluxo NOT NULL DEFAULT 'solicitado',
  tipo text NOT NULL REFERENCES tipos_evento(nome),
  nome_evento text NOT NULL,
  campus text NOT NULL,
  data date NOT NULL,
  hora_inicio time NOT NULL,
  hora_fim time NOT NULL,
  montagem_inicio time,
  desmontagem time,
  local_id text REFERENCES locais(id),
  local_nome text NOT NULL,
  publico_estimado integer NOT NULL DEFAULT 0,
  formato text NOT NULL,
  solicitante_id text REFERENCES perfis(id),
  solicitante_nome text NOT NULL,
  solicitante_email text NOT NULL,
  unidade text,
  curso_area text,
  centro_custo text,
  aprovador_custo_nome text,
  aprovador_custo_setor text,
  aprovador_custo_email text,
  nivel_atencao nivel_atencao NOT NULL DEFAULT 'normal',
  janela_antes integer NOT NULL DEFAULT 1,
  janela_depois integer NOT NULL DEFAULT 0,
  produtor_responsavel_id text REFERENCES perfis(id),
  tecnico_responsavel_id text REFERENCES perfis(id),
  motivo_devolucao text,
  respostas jsonb NOT NULL DEFAULT '{}'::jsonb,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS evento_execucao (
  solicitacao_id uuid NOT NULL REFERENCES solicitacoes(id) ON DELETE CASCADE,
  pessoa_id text NOT NULL REFERENCES perfis(id),
  confirmado_por text REFERENCES perfis(id),
  confirmado_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (solicitacao_id, pessoa_id)
);

CREATE TABLE IF NOT EXISTS escala (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pessoa_id text NOT NULL REFERENCES perfis(id),
  data date NOT NULL,
  tipo tipo_dia_escala NOT NULL DEFAULT 'turno',
  status text NOT NULL DEFAULT 'trabalho' CHECK (status IN ('trabalho', 'folga', 'compensacao', 'ausencia')),
  turno_inicio time,
  turno_fim time,
  intervalo_min integer,
  intervalo_manual boolean NOT NULL DEFAULT false,
  UNIQUE (pessoa_id, data)
);

ALTER TABLE escala ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'trabalho';
ALTER TABLE escala ADD COLUMN IF NOT EXISTS intervalo_min integer;
ALTER TABLE escala ADD COLUMN IF NOT EXISTS intervalo_manual boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS historico (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  solicitacao_id uuid NOT NULL REFERENCES solicitacoes(id) ON DELETE CASCADE,
  quando timestamptz NOT NULL DEFAULT now(),
  quem_id text REFERENCES perfis(id),
  acao text NOT NULL,
  detalhe text
);

CREATE TABLE IF NOT EXISTS rascunhos_solicitacao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  respostas jsonb NOT NULL DEFAULT '{}'::jsonb,
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE (auth_user_id)
);

CREATE TABLE IF NOT EXISTS parametros (
  chave text PRIMARY KEY,
  valor text NOT NULL
);

INSERT INTO parametros (chave, valor) VALUES
  ('buffer_montagem_min', '15'),
  ('buffer_desmontagem_min', '15')
ON CONFLICT (chave) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_solicitacoes_status_data ON solicitacoes (status, data);
CREATE INDEX IF NOT EXISTS idx_solicitacoes_campus_data ON solicitacoes (campus, data);
CREATE INDEX IF NOT EXISTS idx_solicitacoes_local_data ON solicitacoes (local_id, data);
CREATE INDEX IF NOT EXISTS idx_solicitacoes_produtor ON solicitacoes (produtor_responsavel_id, data);
CREATE INDEX IF NOT EXISTS idx_solicitacoes_solicitante ON solicitacoes (solicitante_id, criado_em DESC);
CREATE INDEX IF NOT EXISTS idx_escala_data ON escala (data, pessoa_id);
CREATE INDEX IF NOT EXISTS idx_historico_sol ON historico (solicitacao_id, quando DESC);
CREATE INDEX IF NOT EXISTS idx_perfis_auth ON perfis (auth_user_id);
CREATE INDEX IF NOT EXISTS idx_perfis_papel ON perfis (papel, ativo);

CREATE OR REPLACE FUNCTION public.perfil_atual()
RETURNS perfis
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT * FROM perfis WHERE auth_user_id = auth.uid() AND ativo = true LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.papel_atual()
RETURNS papel_app
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT papel FROM perfis WHERE auth_user_id = auth.uid() AND ativo = true LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.perfil_id_atual()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM perfis WHERE auth_user_id = auth.uid() AND ativo = true LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.perfil_atual() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.papel_atual() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.perfil_id_atual() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.perfil_atual() TO authenticated;
GRANT EXECUTE ON FUNCTION public.papel_atual() TO authenticated;
GRANT EXECUTE ON FUNCTION public.perfil_id_atual() TO authenticated;

ALTER TABLE tipos_evento ENABLE ROW LEVEL SECURITY;
ALTER TABLE locais ENABLE ROW LEVEL SECURITY;
ALTER TABLE cursos ENABLE ROW LEVEL SECURITY;
ALTER TABLE feriados ENABLE ROW LEVEL SECURITY;
ALTER TABLE perfis ENABLE ROW LEVEL SECURITY;
ALTER TABLE solicitacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE evento_execucao ENABLE ROW LEVEL SECURITY;
ALTER TABLE escala ENABLE ROW LEVEL SECURITY;
ALTER TABLE historico ENABLE ROW LEVEL SECURITY;
ALTER TABLE rascunhos_solicitacao ENABLE ROW LEVEL SECURITY;
ALTER TABLE parametros ENABLE ROW LEVEL SECURITY;
ALTER TABLE horario_padrao_dia ENABLE ROW LEVEL SECURITY;

-- Catálogos: leitura autenticada
DROP POLICY IF EXISTS tipos_select ON tipos_evento;
CREATE POLICY tipos_select ON tipos_evento FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS locais_select ON locais;
CREATE POLICY locais_select ON locais FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS cursos_select ON cursos;
CREATE POLICY cursos_select ON cursos FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS feriados_select ON feriados;
CREATE POLICY feriados_select ON feriados FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS parametros_select ON parametros;
CREATE POLICY parametros_select ON parametros FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS tipos_write ON tipos_evento;
CREATE POLICY tipos_write ON tipos_evento FOR ALL TO authenticated
  USING (public.papel_atual() = 'coordenador')
  WITH CHECK (public.papel_atual() = 'coordenador');
DROP POLICY IF EXISTS locais_write ON locais;
CREATE POLICY locais_write ON locais FOR ALL TO authenticated
  USING (public.papel_atual() = 'coordenador')
  WITH CHECK (public.papel_atual() = 'coordenador');
DROP POLICY IF EXISTS cursos_write ON cursos;
CREATE POLICY cursos_write ON cursos FOR ALL TO authenticated
  USING (public.papel_atual() = 'coordenador')
  WITH CHECK (public.papel_atual() = 'coordenador');
DROP POLICY IF EXISTS feriados_write ON feriados;
CREATE POLICY feriados_write ON feriados FOR ALL TO authenticated
  USING (public.papel_atual() = 'coordenador')
  WITH CHECK (public.papel_atual() = 'coordenador');
DROP POLICY IF EXISTS parametros_write ON parametros;
CREATE POLICY parametros_write ON parametros FOR ALL TO authenticated
  USING (public.papel_atual() = 'coordenador')
  WITH CHECK (public.papel_atual() = 'coordenador');

-- Perfis
DROP POLICY IF EXISTS perfis_select ON perfis;
CREATE POLICY perfis_select ON perfis FOR SELECT TO authenticated
  USING (
    public.papel_atual() IN ('coordenador', 'produtor', 'responsavel_escala', 'gestao_academica', 'tecnico')
    OR id = public.perfil_id_atual()
  );
DROP POLICY IF EXISTS perfis_update_coord ON perfis;
CREATE POLICY perfis_update_coord ON perfis FOR UPDATE TO authenticated
  USING (public.papel_atual() = 'coordenador')
  WITH CHECK (public.papel_atual() = 'coordenador');

-- Solicitações
DROP POLICY IF EXISTS sol_select ON solicitacoes;
CREATE POLICY sol_select ON solicitacoes FOR SELECT TO authenticated
  USING (
    public.papel_atual() IN ('coordenador', 'produtor', 'responsavel_escala')
    OR (public.papel_atual() = 'gestao_academica' AND status IN ('aguardando_gestao_academica', 'devolvido', 'aguardando_produtor', 'produtor_definido', 'confirmado'))
    OR (public.papel_atual() = 'tecnico' AND status IN ('confirmado', 'produtor_definido', 'concluido', 'adiado'))
    OR solicitante_id = public.perfil_id_atual()
  );

DROP POLICY IF EXISTS sol_insert ON solicitacoes;
CREATE POLICY sol_insert ON solicitacoes FOR INSERT TO authenticated
  WITH CHECK (
    public.papel_atual() IN ('coordenador', 'produtor', 'responsavel_escala', 'solicitante')
    AND (
      public.papel_atual() <> 'solicitante'
      OR solicitante_id = public.perfil_id_atual()
    )
  );

DROP POLICY IF EXISTS sol_update ON solicitacoes;
CREATE POLICY sol_update ON solicitacoes FOR UPDATE TO authenticated
  USING (
    public.papel_atual() IN ('coordenador', 'produtor', 'responsavel_escala', 'gestao_academica')
    OR (solicitante_id = public.perfil_id_atual() AND status IN ('solicitado', 'devolvido'))
  )
  WITH CHECK (
    public.papel_atual() IN ('coordenador', 'produtor', 'responsavel_escala', 'gestao_academica')
    OR (solicitante_id = public.perfil_id_atual() AND status IN ('solicitado', 'devolvido'))
  );

-- Execução do dia: só quem gere escala (ou coordenador) grava
DROP POLICY IF EXISTS exec_select ON evento_execucao;
CREATE POLICY exec_select ON evento_execucao FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS exec_write ON evento_execucao;
CREATE POLICY exec_write ON evento_execucao FOR ALL TO authenticated
  USING (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.pode_gerir_escala)
  )
  WITH CHECK (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.pode_gerir_escala)
  );

-- Escala
DROP POLICY IF EXISTS horario_select ON horario_padrao_dia;
CREATE POLICY horario_select ON horario_padrao_dia FOR SELECT TO authenticated
  USING (public.papel_atual() <> 'solicitante');
DROP POLICY IF EXISTS horario_write ON horario_padrao_dia;
CREATE POLICY horario_write ON horario_padrao_dia FOR ALL TO authenticated
  USING (public.papel_atual() = 'coordenador')
  WITH CHECK (public.papel_atual() = 'coordenador');

DROP POLICY IF EXISTS escala_select ON escala;
CREATE POLICY escala_select ON escala FOR SELECT TO authenticated
  USING (public.papel_atual() <> 'solicitante');
DROP POLICY IF EXISTS escala_write ON escala;
CREATE POLICY escala_write ON escala FOR ALL TO authenticated
  USING (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.pode_gerir_escala)
  )
  WITH CHECK (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.pode_gerir_escala)
  );

-- Histórico
DROP POLICY IF EXISTS hist_select ON historico;
CREATE POLICY hist_select ON historico FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM solicitacoes s
      WHERE s.id = historico.solicitacao_id
        AND (
          public.papel_atual() IN ('coordenador', 'produtor', 'responsavel_escala', 'gestao_academica')
          OR s.solicitante_id = public.perfil_id_atual()
        )
    )
  );
DROP POLICY IF EXISTS hist_insert ON historico;
CREATE POLICY hist_insert ON historico FOR INSERT TO authenticated
  WITH CHECK (public.papel_atual() IS NOT NULL);

-- Rascunhos: dono apenas
DROP POLICY IF EXISTS rasc_all ON rascunhos_solicitacao;
CREATE POLICY rasc_all ON rascunhos_solicitacao FOR ALL TO authenticated
  USING (auth_user_id = auth.uid())
  WITH CHECK (auth_user_id = auth.uid());

CREATE OR REPLACE VIEW agenda_publica
WITH (security_invoker = true) AS
SELECT
  s.id,
  s.data,
  s.hora_inicio,
  s.hora_fim,
  s.campus,
  s.local_nome,
  CASE WHEN s.status = 'cancelado' THEN 'cancelado' ELSE 'ocupado' END AS ocupacao
FROM solicitacoes s
WHERE s.status NOT IN ('solicitado', 'em_triagem', 'devolvido');

GRANT SELECT ON agenda_publica TO authenticated;

-- Acesso por e-mail institucional (Intranet / SSO Unisinos)
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS guias_liberadas text[] NOT NULL DEFAULT ARRAY['solicitar']::text[];
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS gerencia_acessos boolean NOT NULL DEFAULT false;
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS pode_triar boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS acessos_equipe (
  email text PRIMARY KEY,
  perfil_id text REFERENCES perfis(id) ON DELETE SET NULL,
  perfil papel_app NOT NULL DEFAULT 'solicitante',
  guias_liberadas text[] NOT NULL DEFAULT ARRAY['solicitar']::text[],
  gerencia_acessos boolean NOT NULL DEFAULT false,
  pode_definir_produtor boolean NOT NULL DEFAULT false,
  pode_triar boolean NOT NULL DEFAULT false,
  ativo boolean NOT NULL DEFAULT true,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_acessos_equipe_perfil ON acessos_equipe (perfil_id);

ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS precisa_limpeza boolean NOT NULL DEFAULT false;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS limpeza_solicitada boolean NOT NULL DEFAULT false;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS limpeza_solicitada_em timestamptz;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS limpeza_obs text;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS precisa_mobiliario boolean NOT NULL DEFAULT false;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS mobiliario_solicitado boolean NOT NULL DEFAULT false;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS mobiliario_solicitado_em timestamptz;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS mobiliario_obs text;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS triagem_data_local_ok boolean NOT NULL DEFAULT false;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS triagem_custos_ok boolean NOT NULL DEFAULT false;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS triagem_emails_obs text;

CREATE TABLE IF NOT EXISTS modelos_informativo (
  id text PRIMARY KEY,
  nome text NOT NULL,
  assunto text NOT NULL,
  corpo text NOT NULL,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS historico_informativos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  solicitacao_id uuid NOT NULL REFERENCES solicitacoes(id) ON DELETE CASCADE,
  modelo_id text REFERENCES modelos_informativo(id) ON DELETE SET NULL,
  assunto text NOT NULL,
  corpo text NOT NULL,
  enviado_em timestamptz NOT NULL DEFAULT now(),
  enviado_por text REFERENCES perfis(id),
  marcado_como_enviado boolean NOT NULL DEFAULT true
);

CREATE INDEX IF NOT EXISTS idx_historico_informativos_sol ON historico_informativos (solicitacao_id, enviado_em DESC);

ALTER TABLE acessos_equipe ENABLE ROW LEVEL SECURITY;
ALTER TABLE modelos_informativo ENABLE ROW LEVEL SECURITY;
ALTER TABLE historico_informativos ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.gerencia_acessos_atual()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((SELECT gerencia_acessos OR papel = 'coordenador' FROM perfis WHERE auth_user_id = auth.uid() AND ativo = true LIMIT 1), false);
$$;

REVOKE ALL ON FUNCTION public.gerencia_acessos_atual() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gerencia_acessos_atual() TO authenticated;

DROP POLICY IF EXISTS acessos_select ON acessos_equipe;
CREATE POLICY acessos_select ON acessos_equipe FOR SELECT TO authenticated
  USING (
    public.gerencia_acessos_atual()
    OR email = (SELECT email FROM perfis WHERE id = public.perfil_id_atual())
  );
DROP POLICY IF EXISTS acessos_write ON acessos_equipe;
CREATE POLICY acessos_write ON acessos_equipe FOR ALL TO authenticated
  USING (public.gerencia_acessos_atual())
  WITH CHECK (public.gerencia_acessos_atual());

DROP POLICY IF EXISTS modelos_select ON modelos_informativo;
CREATE POLICY modelos_select ON modelos_informativo FOR SELECT TO authenticated
  USING (public.papel_atual() IS NOT NULL AND public.papel_atual() <> 'solicitante');
DROP POLICY IF EXISTS modelos_write ON modelos_informativo;
CREATE POLICY modelos_write ON modelos_informativo FOR ALL TO authenticated
  USING (public.papel_atual() = 'coordenador' OR public.gerencia_acessos_atual())
  WITH CHECK (public.papel_atual() = 'coordenador' OR public.gerencia_acessos_atual());

DROP POLICY IF EXISTS hist_info_select ON historico_informativos;
CREATE POLICY hist_info_select ON historico_informativos FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM solicitacoes s
      WHERE s.id = historico_informativos.solicitacao_id
        AND (
          public.papel_atual() IN ('coordenador', 'produtor', 'responsavel_escala', 'gestao_academica')
          OR s.solicitante_id = public.perfil_id_atual()
        )
    )
  );
DROP POLICY IF EXISTS hist_info_insert ON historico_informativos;
CREATE POLICY hist_info_insert ON historico_informativos FOR INSERT TO authenticated
  WITH CHECK (public.papel_atual() IN ('coordenador', 'produtor', 'responsavel_escala'));

GRANT SELECT, INSERT, UPDATE, DELETE ON acessos_equipe TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON modelos_informativo TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON historico_informativos TO authenticated;

-- Fase 1 Unisinos: Agenda 2026, Escala e Fluxo_Processo
DO $$ BEGIN
  ALTER TYPE status_fluxo ADD VALUE 'transferido';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

UPDATE feriados SET abrangencia = 'POA' WHERE abrangencia ILIKE '%POA%' OR nome ILIKE '%Porto Alegre%';
UPDATE feriados SET abrangencia = 'SL' WHERE abrangencia ILIKE '%SL%' OR nome ILIKE '%São Leopoldo%' OR nome ILIKE '%Sao Leopoldo%';
UPDATE feriados SET abrangencia = 'todos' WHERE abrangencia NOT IN ('todos', 'SL', 'POA');
ALTER TABLE feriados DROP CONSTRAINT IF EXISTS feriados_abrangencia_chk;
ALTER TABLE feriados ADD CONSTRAINT feriados_abrangencia_chk CHECK (abrangencia IN ('todos', 'SL', 'POA'));

ALTER TABLE perfis ADD COLUMN IF NOT EXISTS observacao_funcional text;
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS bh_liberado_sabado boolean NOT NULL DEFAULT false;
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS dias_aula jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS eh_formatura boolean NOT NULL DEFAULT false;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS tem_inscricao boolean NOT NULL DEFAULT false;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS controle_numero text;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS reserva_id text;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS reserva_tramitacao_id text REFERENCES perfis(id);
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS nivel_acompanhamento text;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS abertura_portas time;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS horario_observacao text;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS checklist_inscricao jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS checklist_formatura jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Formulário oficial de reserva (páginas 1 a 9). O modo demo continua em respostas JSON.
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS promocao text;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS unidade_responsavel text;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS participantes_externos integer;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS criar_site boolean NOT NULL DEFAULT false;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS formulario_oficial jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS programacao_evento jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS corpo_docente jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS fornecedores jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Portas de entrada e controle de acesso da equipe
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS status_acesso text NOT NULL DEFAULT 'ativo';
ALTER TABLE perfis DROP CONSTRAINT IF EXISTS perfis_status_acesso_chk;
ALTER TABLE perfis ADD CONSTRAINT perfis_status_acesso_chk CHECK (status_acesso IN ('ativo', 'ferias', 'desligado'));
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS ferias_inicio date;
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS ferias_fim date;
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS delegado_para_id text REFERENCES perfis(id);
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS acesso_antes_ferias jsonb;
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS home_layout jsonb;
ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS origem text NOT NULL DEFAULT 'interno';
ALTER TABLE solicitacoes DROP CONSTRAINT IF EXISTS solicitacoes_origem_chk;
ALTER TABLE solicitacoes ADD CONSTRAINT solicitacoes_origem_chk CHECK (origem IN ('interno', 'externo', 'direto'));
CREATE INDEX IF NOT EXISTS idx_perfis_delegado_para ON perfis (delegado_para_id);
CREATE INDEX IF NOT EXISTS idx_solicitacoes_origem ON solicitacoes (origem);

CREATE TABLE IF NOT EXISTS subatividades_evento (
  id text PRIMARY KEY,
  solicitacao_id uuid NOT NULL REFERENCES solicitacoes(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('montagem', 'desmontagem', 'ensaio')),
  data date NOT NULL,
  hora_inicio time,
  hora_fim time,
  local_nome text,
  observacao text
);
CREATE INDEX IF NOT EXISTS idx_subatividades_data ON subatividades_evento (data, solicitacao_id);

ALTER TABLE escala ADD COLUMN IF NOT EXISTS codigo text NOT NULL DEFAULT 'trabalho';
ALTER TABLE escala ADD COLUMN IF NOT EXISTS turno text CHECK (turno IS NULL OR turno IN ('M/T', 'T/N'));
ALTER TABLE escala ADD COLUMN IF NOT EXISTS entrada_1 time;
ALTER TABLE escala ADD COLUMN IF NOT EXISTS saida_1 time;
ALTER TABLE escala ADD COLUMN IF NOT EXISTS entrada_2 time;
ALTER TABLE escala ADD COLUMN IF NOT EXISTS saida_2 time;
ALTER TABLE escala ADD COLUMN IF NOT EXISTS local_nome text;
ALTER TABLE escala ADD COLUMN IF NOT EXISTS reserva_ids text[] NOT NULL DEFAULT ARRAY[]::text[];
ALTER TABLE escala ADD COLUMN IF NOT EXISTS abrir_local boolean NOT NULL DEFAULT false;
ALTER TABLE escala ADD COLUMN IF NOT EXISTS horario_diferenciado boolean NOT NULL DEFAULT false;
ALTER TABLE escala ADD COLUMN IF NOT EXISTS freelancer boolean NOT NULL DEFAULT false;
ALTER TABLE escala ADD COLUMN IF NOT EXISTS bh_liberado_min integer NOT NULL DEFAULT 0;
ALTER TABLE escala ADD COLUMN IF NOT EXISTS campus text;

ALTER TABLE parametros ADD COLUMN IF NOT EXISTS atualizado_em timestamptz NOT NULL DEFAULT now();
INSERT INTO parametros (chave, valor) VALUES
  ('data_fechamento_banco', '2027-04-30'),
  ('dias_bloqueados_banco', '2027-04-28,2027-04-29,2027-04-30')
ON CONFLICT (chave) DO NOTHING;

ALTER TABLE subatividades_evento ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS sub_select ON subatividades_evento;
CREATE POLICY sub_select ON subatividades_evento FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS sub_write ON subatividades_evento;
CREATE POLICY sub_write ON subatividades_evento FOR ALL TO authenticated
  USING (public.papel_atual() IN ('coordenador', 'produtor', 'responsavel_escala'))
  WITH CHECK (public.papel_atual() IN ('coordenador', 'produtor', 'responsavel_escala'));
GRANT SELECT, INSERT, UPDATE, DELETE ON subatividades_evento TO authenticated;

DROP POLICY IF EXISTS sol_select ON solicitacoes;
CREATE POLICY sol_select ON solicitacoes FOR SELECT TO authenticated
  USING (
    public.papel_atual() IN ('coordenador', 'produtor', 'responsavel_escala')
    OR (public.papel_atual() = 'gestao_academica' AND status IN ('aguardando_gestao_academica', 'devolvido', 'aguardando_produtor', 'produtor_definido', 'confirmado'))
    OR (public.papel_atual() = 'tecnico' AND status IN ('confirmado', 'produtor_definido', 'concluido', 'adiado', 'transferido'))
    OR solicitante_id = public.perfil_id_atual()
  );

-- Refinamentos pós-teste: BH, locais técnicos, formaturas e grandes eventos.
-- Não aplicar automaticamente em produção; este arquivo é o esquema de referência.

ALTER TABLE perfis ADD COLUMN IF NOT EXISTS pode_ver_bh boolean NOT NULL DEFAULT false;
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS organiza_escala boolean NOT NULL DEFAULT false;
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS designado_formaturas boolean NOT NULL DEFAULT false;
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS designado_grandes_eventos boolean NOT NULL DEFAULT false;

ALTER TABLE locais ADD COLUMN IF NOT EXISTS descricao text;
ALTER TABLE locais ADD COLUMN IF NOT EXISTS foto_url text;
ALTER TABLE locais ADD COLUMN IF NOT EXISTS recursos text;

ALTER TABLE solicitacoes ADD COLUMN IF NOT EXISTS grande_evento boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS fichas_local (
  local_id text PRIMARY KEY REFERENCES locais(id) ON DELETE CASCADE,
  foto_url text,
  descricao text,
  rider text NOT NULL DEFAULT '',
  estoque jsonb NOT NULL DEFAULT '[]'::jsonb,
  manutencao jsonb NOT NULL DEFAULT '[]'::jsonb,
  mobiliario jsonb NOT NULL DEFAULT '[]'::jsonb,
  relatorios jsonb NOT NULL DEFAULT '[]'::jsonb,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS formatura_controles (
  solicitacao_id text PRIMARY KEY,
  musicas jsonb NOT NULL DEFAULT '{}'::jsonb,
  cerimonial jsonb NOT NULL DEFAULT '{}'::jsonb,
  entrada jsonb NOT NULL DEFAULT '{}'::jsonb,
  homenagem jsonb NOT NULL DEFAULT '{}'::jsonb,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS formatura_formandos (
  id text PRIMARY KEY,
  solicitacao_id text NOT NULL REFERENCES formatura_controles(solicitacao_id) ON DELETE CASCADE,
  nome text NOT NULL,
  status text NOT NULL DEFAULT 'Pendente' CHECK (status IN ('Presente', 'Cancelado', 'Pendente'))
);
CREATE INDEX IF NOT EXISTS idx_formatura_formandos_sol ON formatura_formandos (solicitacao_id);

CREATE TABLE IF NOT EXISTS grande_evento_orcamentos (
  id text PRIMARY KEY,
  solicitacao_id text NOT NULL,
  item text NOT NULL,
  fornecedor text NOT NULL DEFAULT '',
  valor numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Em cotação'
);
CREATE INDEX IF NOT EXISTS idx_grande_orcamentos_sol ON grande_evento_orcamentos (solicitacao_id);

CREATE TABLE IF NOT EXISTS grande_evento_rms (
  id text PRIMARY KEY,
  solicitacao_id text NOT NULL,
  numero_rm text NOT NULL,
  fornecedor text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Aberta'
);
CREATE INDEX IF NOT EXISTS idx_grande_rms_sol ON grande_evento_rms (solicitacao_id);

CREATE TABLE IF NOT EXISTS grande_evento_emails (
  id text PRIMARY KEY,
  solicitacao_id text NOT NULL,
  quando date NOT NULL,
  remetente text NOT NULL DEFAULT '',
  destinatario text NOT NULL DEFAULT '',
  assunto text NOT NULL,
  status text NOT NULL DEFAULT 'Pendente',
  aprovador text NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_grande_emails_sol ON grande_evento_emails (solicitacao_id, quando);

ALTER TABLE fichas_local ENABLE ROW LEVEL SECURITY;
ALTER TABLE formatura_controles ENABLE ROW LEVEL SECURITY;
ALTER TABLE formatura_formandos ENABLE ROW LEVEL SECURITY;
ALTER TABLE grande_evento_orcamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE grande_evento_rms ENABLE ROW LEVEL SECURITY;
ALTER TABLE grande_evento_emails ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS fichas_local_select ON fichas_local;
CREATE POLICY fichas_local_select ON fichas_local FOR SELECT TO authenticated
  USING (public.papel_atual() IN ('coordenador', 'produtor', 'tecnico', 'responsavel_escala'));
DROP POLICY IF EXISTS fichas_local_write ON fichas_local;
CREATE POLICY fichas_local_write ON fichas_local FOR ALL TO authenticated
  USING (public.papel_atual() IN ('coordenador', 'tecnico', 'responsavel_escala', 'produtor'))
  WITH CHECK (public.papel_atual() IN ('coordenador', 'tecnico', 'responsavel_escala', 'produtor'));

DROP POLICY IF EXISTS formatura_select ON formatura_controles;
CREATE POLICY formatura_select ON formatura_controles FOR SELECT TO authenticated
  USING (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.designado_formaturas = true)
  );
DROP POLICY IF EXISTS formatura_write ON formatura_controles;
CREATE POLICY formatura_write ON formatura_controles FOR ALL TO authenticated
  USING (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.designado_formaturas = true)
  )
  WITH CHECK (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.designado_formaturas = true)
  );

DROP POLICY IF EXISTS formandos_select ON formatura_formandos;
CREATE POLICY formandos_select ON formatura_formandos FOR SELECT TO authenticated
  USING (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.designado_formaturas = true)
  );
DROP POLICY IF EXISTS formandos_write ON formatura_formandos;
CREATE POLICY formandos_write ON formatura_formandos FOR ALL TO authenticated
  USING (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.designado_formaturas = true)
  )
  WITH CHECK (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.designado_formaturas = true)
  );

DROP POLICY IF EXISTS grandes_orc_select ON grande_evento_orcamentos;
CREATE POLICY grandes_orc_select ON grande_evento_orcamentos FOR SELECT TO authenticated
  USING (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.designado_grandes_eventos = true)
  );
DROP POLICY IF EXISTS grandes_orc_write ON grande_evento_orcamentos;
CREATE POLICY grandes_orc_write ON grande_evento_orcamentos FOR ALL TO authenticated
  USING (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.designado_grandes_eventos = true)
  )
  WITH CHECK (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.designado_grandes_eventos = true)
  );

DROP POLICY IF EXISTS grandes_rm_select ON grande_evento_rms;
CREATE POLICY grandes_rm_select ON grande_evento_rms FOR SELECT TO authenticated
  USING (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.designado_grandes_eventos = true)
  );
DROP POLICY IF EXISTS grandes_rm_write ON grande_evento_rms;
CREATE POLICY grandes_rm_write ON grande_evento_rms FOR ALL TO authenticated
  USING (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.designado_grandes_eventos = true)
  )
  WITH CHECK (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.designado_grandes_eventos = true)
  );

DROP POLICY IF EXISTS grandes_email_select ON grande_evento_emails;
CREATE POLICY grandes_email_select ON grande_evento_emails FOR SELECT TO authenticated
  USING (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.designado_grandes_eventos = true)
  );
DROP POLICY IF EXISTS grandes_email_write ON grande_evento_emails;
CREATE POLICY grandes_email_write ON grande_evento_emails FOR ALL TO authenticated
  USING (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.designado_grandes_eventos = true)
  )
  WITH CHECK (
    public.papel_atual() = 'coordenador'
    OR EXISTS (SELECT 1 FROM perfis p WHERE p.id = public.perfil_id_atual() AND p.designado_grandes_eventos = true)
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON fichas_local TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON formatura_controles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON formatura_formandos TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON grande_evento_orcamentos TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON grande_evento_rms TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON grande_evento_emails TO authenticated;

-- Checklist e notas vinculados aos eventos. solicitacao_id usa text, como as demais tabelas de evento do app.
CREATE TABLE IF NOT EXISTS evento_checklist_itens (
  id text PRIMARY KEY,
  solicitacao_id text NOT NULL,
  colaborador_id text NOT NULL REFERENCES perfis(id),
  texto text NOT NULL,
  concluido boolean NOT NULL DEFAULT false,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_evento_checklist_sol ON evento_checklist_itens (solicitacao_id);
CREATE INDEX IF NOT EXISTS idx_evento_checklist_colab ON evento_checklist_itens (colaborador_id);

CREATE TABLE IF NOT EXISTS evento_notas (
  id text PRIMARY KEY,
  solicitacao_id text NOT NULL,
  colaborador_id text NOT NULL REFERENCES perfis(id),
  texto text NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_evento_notas_sol ON evento_notas (solicitacao_id);
CREATE INDEX IF NOT EXISTS idx_evento_notas_colab ON evento_notas (colaborador_id);

ALTER TABLE evento_checklist_itens ENABLE ROW LEVEL SECURITY;
ALTER TABLE evento_notas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS evento_checklist_select ON evento_checklist_itens;
CREATE POLICY evento_checklist_select ON evento_checklist_itens FOR SELECT TO authenticated
  USING (public.papel_atual() IN ('coordenador', 'produtor', 'tecnico', 'responsavel_escala', 'gestao_academica'));
DROP POLICY IF EXISTS evento_checklist_write ON evento_checklist_itens;
CREATE POLICY evento_checklist_write ON evento_checklist_itens FOR ALL TO authenticated
  USING (public.papel_atual() IN ('coordenador', 'produtor', 'tecnico', 'responsavel_escala'))
  WITH CHECK (public.papel_atual() IN ('coordenador', 'produtor', 'tecnico', 'responsavel_escala'));

DROP POLICY IF EXISTS evento_notas_select ON evento_notas;
CREATE POLICY evento_notas_select ON evento_notas FOR SELECT TO authenticated
  USING (public.papel_atual() IN ('coordenador', 'produtor', 'tecnico', 'responsavel_escala', 'gestao_academica'));
DROP POLICY IF EXISTS evento_notas_write ON evento_notas;
CREATE POLICY evento_notas_write ON evento_notas FOR ALL TO authenticated
  USING (public.papel_atual() IN ('coordenador', 'produtor', 'tecnico', 'responsavel_escala'))
  WITH CHECK (public.papel_atual() IN ('coordenador', 'produtor', 'tecnico', 'responsavel_escala'));

GRANT SELECT, INSERT, UPDATE, DELETE ON evento_checklist_itens TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON evento_notas TO authenticated;
