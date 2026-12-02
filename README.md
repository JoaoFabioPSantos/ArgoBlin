# ArgoBlin

Esse roteiro está bem amarrado e respeita a construção em fatias verticais sem atropelar dependências. Ter a identidade local, as preferências por módulo e as permissões fixas bem resolvidas antes do **HomelinBrewer** e do **Argo** evita refazer checagens ou quebrar personalizações dos jogadores depois.

---

### Cronograma e Focos de Execução

#### Etapa 1 — Esqueleto do Monorepo e Identidade/Preferências Locais

* **1.1 Esqueleto e mapa de entregáveis:**
* Estruturar as pastas principais (`landing/`, `api/`, `web/`) com a API em Go + SQLite (`WAL` + `busy_timeout`) + `goose`.
* Registrar todos os módulos planejados e o recorte dos entregáveis da semana que vem (deixando o *core* mais profundo de campanha em espera onde não for necessário).
* Preparar a camada de armazenamento em pasta local (com chaves relativas no banco para futura extensão ao MinIO / Cloudflare R2).


* **1.2 Schema de usuários locais e preferências:**
* Salvar perfis locais (sem senha pesada: ID/chave de acesso local, nome, cadastro básico) para identificar quem acessa do PC ou celular e permitir exportar/importar o contexto depois.
* Criar tabela de preferências vinculada ao usuário (ex.: `user_preferences` com chave/módulo ou JSON por módulo) para os jogadores personalizarem seus painéis no futuro sem alterar o perfil base.



#### Etapa 2 — Módulo Global de Permissões e Cargos Fixos

* Definir os cargos fixos (ex.: Mestre e Jogador) e os pacotes de permissões anexados a cada cargo, valendo para o sistema inteiro.
* Estruturar a base de regras/override quando necessário (ex.: permissão para remover arquivos/regras, validar criações no **HomelinBrewer** ou gerir itens/moedas no **Argo**), para que todos os módulos plugem nas mesmas verificações.

#### Etapa 3 — Módulo HomelinBrewer (Regras Multi-Sistema e Arquivos)

* Implementar o esquema de regras de jogo (suportando múltiplos sistemas/setores, publicação livre, sugestão/construção conjunta e validação pelo Mestre).
* Implementar upload e gestão de arquivos na pasta local (PDFs, imagens e anexos), respeitando as regras de permissão (especialmente remoção) e mantendo referência limpa no SQLite.

#### Etapa 4 — Módulo Argo (Inventário, Moedas e Trocas)

* Implementar inventários de jogadores, itens de jogo e circulação/administração de moedas.
* Estruturar fluxo de trocas (entre jogadores, NPCs e demais entidades do jogo) e a visão dual (Mestre com painel completo e visualização da perspectiva do Jogador; Jogador com sua visão e ações permitidas).

---

