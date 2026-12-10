# Elyo

**Passaporte de Oportunidade: pré-qualificação de locais para recarga de veículos elétricos na Região Metropolitana do Recife.**

A Elyo ajuda operadores de recarga (CPO/CaaS) a saber quais locais valem a visita antes de mandar alguém a campo. Cada estabelecimento parceiro faz um diagnóstico gratuito, a Elyo monta o Passaporte de Oportunidade do local e o operador recebe um comparativo anônimo de 3 a 5 locais compatíveis com os seus critérios.

## O que a Elyo faz

- Organiza, por local, dados em 6 dimensões: atratividade territorial, condição técnico-energética, tecnologia e uso, risco operacional, prontidão comercial e aderência ao operador.
- Mostra o status de cada dado (documentado, declarado, estimado ou desconhecido), a fonte e as lacunas, sem resumir o local em um único número.
- Termina cada Passaporte em um próximo passo com motivo: avançar, pedir dado, vistoriar ou descartar.
- Entrega ao operador uma prévia anônima e grátis; o Passaporte completo e o contato do decisor só são liberados quando o operador decide avançar (oportunidade aceita).
- Registra a decisão do operador, o desfecho da negociação e o tempo e custo de cada Passaporte.

## O que a Elyo não faz

- Não opera nem monitora eletropostos.
- Não vende hardware nem faz projeto elétrico.
- Não promete retorno financeiro ao estabelecimento: investimento, instalação e operação ficam com o operador.
- Não substitui vistoria, laudo, ART nem aprovação da distribuidora. O Passaporte é uma triagem preliminar.

## Telas do MVP

| Tela | Para quem | O que faz |
|---|---|---|
| `/` | Todos | Fluxo em 5 passos e acesso para operadores e estabelecimentos |
| `/criterios` | Operador | Ficha de critérios grátis, salva e levada ao comparativo |
| `/comparativo` | Operador | Prévia anônima de 3 a 5 locais sugeridos e decisão por local |
| `/cadastro` | Estabelecimento | Diagnóstico gratuito com fatura, fotos e consentimento LGPD, seguido de devolutiva própria |
| `/passaporte/exemplo` | Todos | Passaporte ilustrativo com dados fictícios |
| `/passaporte/[id]?token=...` | Operador que avançou | Passaporte completo e contato do decisor |
| `/equipe` | Equipe Elyo | Login, lista de locais, Passaporte completo, atualização com histórico, custos e desfechos |

## Variáveis de ambiente

Crie `.env.local` na raiz (o arquivo não vai para o git) com:

| Variável | Descrição |
|---|---|
| `SUPABASE_URL` | URL do projeto Supabase |
| `SUPABASE_SECRET_KEY` | Chave secreta do Supabase. Usada só no servidor; nunca exponha ao navegador |

Na Vercel, cadastre as mesmas variáveis no projeto.

## Banco de dados

O app usa as tabelas `establishments`, `contacts`, `operators`, `decisions`, `outcomes`, `passport_history` e `passport_costs`, todas com RLS ligado e acesso apenas pela chave secreta no servidor, e o bucket privado `establishment-files` no Supabase Storage. As migrações SQL são mantidas fora do repositório e aplicadas no SQL Editor do Supabase.

## Como rodar com Docker

```bash
docker compose up --build -d
```

O app fica em <http://localhost:3000>. Os comandos de desenvolvimento rodam dentro do container:

```bash
docker compose exec app npx tsc --noEmit
docker compose exec app npm test
docker compose exec app npm run lint
docker compose exec app npm run build
```

Se aparecer `vitest: not found`, recrie o container: `docker compose down -v && docker compose up --build -d`.

## Como criar um usuário da equipe

Os usuários da equipe são criados à mão no painel do Supabase:

1. Em **Authentication > Users**, clique em **Add user**, informe e-mail e senha e marque **Auto Confirm User**.
2. Em **Authentication > Sign In / Providers**, desligue **Allow new users to sign up**: todo usuário do Supabase Auth deste projeto é tratado como equipe.
3. Entre em `/equipe/login` com o e-mail e a senha criados. A sessão dura o tempo do token do Supabase (1 hora por padrão).

## Dependência: `pdftotext`

A leitura da tarifa de referência da Neoenergia Pernambuco (`/api/energy-tariff`) usa o comando `pdftotext`, do pacote `poppler-utils`. As imagens Docker de desenvolvimento e produção já instalam o pacote; para rodar fora do Docker, instale-o (`apt install poppler-utils` no Debian/Ubuntu).
