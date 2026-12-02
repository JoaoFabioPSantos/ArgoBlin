# 🛡️ ArGoblin — Arquitetura Enxuta e Entregáveis (Reestruturação Limpa)

**Autor:** João Fabio Pereira dos Santos (Turma: 0106N)

**Status:** Reestruturação do Zero (Foco em API + Governança/Permissões + Argo + Homebrewery + Landing)

## 1. Visão Geral da Nova Estrutura

O **ArGoblin** está sendo reescrito do zero com uma arquitetura **desacoplada, leve e direta ao ponto**. O núcleo complexo de gestão de campanhas/sessões ficará reservado como estrutura base (*stand-by*) para etapas futuras, permitindo foco total agora nos módulos operacionais, no sistema global de cargos e permissões e nos entregáveis acadêmicos obrigatórios.

### Decisões Arquiteturais

* **API Independente em Go:** O backend (`api/`) funciona como um serviço REST autônomo, leve e sem containers pesados (Go puro com `net/http` + **SQLite**), respondendo continuamente às consultas do frontend.

* **Migrations Versionadas (Requisito Obrigatório):** Toda evolução do banco de dados passa estritamente por arquivos `.sql` versionados e executados automaticamente via `goose`.

* **Sistema Global de Cargos e Permissões Fixas:** Um módulo transversal ao sistema inteiro onde cargos (ex: Mestre, Jogador) possuem conjuntos fixos de permissões anexadas. Ao receber um cargo, o usuário já herda automaticamente as permissões daquele cargo em todos os módulos.

* **Core de Campanhas em Espera (*Stand-by*):** A estrutura de campanhas existe no mapeamento para manter a integridade futura dos dados, mas não será o foco de desenvolvimento nesta etapa.

* **Armazenamento Plugável:** Arquivos locais (`api/storage/`) agora, com interface preparada para **MinIO** ou **Cloudflare R2** futuramente.

## 2. Estrutura de Pastas (Clean Slate)

```
ArGoblin/
├── landing/                     # [Web Estática] Página de demonstração e apresentação do projeto
│
├── api/                         # [Backend REST em Go] Serviço separado e consultado via HTTP
│   ├── migrations/              # Scripts SQL versionados (obrigatório)
│   │   ├── 001_init_core_placeholder.sql         # Tabela mínima de contexto/campanha (stand-by)
│   │   ├── 002_roles_fixed_permissions.sql       # Cargos globais, permissões fixas anexadas e vínculo usuário-cargo
│   │   ├── 003_argo_inventory_currencies.sql     # Inventário, moedas e trocas entre jogadores
│   │   └── 004_homebrewery_rules.sql             # Sistemas, regras, drafts/validação e PDFs
│   ├── storage/                 # Armazenamento local de PDFs e anexos (interface S3-ready)
│   ├── internal/
│   │   ├── database/            # Conexão SQLite e executor de migrations
│   │   ├── permissions/         # Módulo global de cargos, permissões fixas e checagem por módulo
│   │   ├── argo/                # Endpoints de Inventário, Moedas e Trocas (Mestre + Jogador)
│   │   └── homebrewery/         # Endpoints de Regras Multi-Sistema, Validação e PDFs
│   └── main.go                  # Ponto de entrada da API REST
│
└── web/                         # [Frontend Integrado] React + Vite consumindo a API
    └── src/
        ├── services/            # Cliente HTTP centralizado para consultar a API Go
        └── modules/
            ├── permissions/     # Módulo global de gerenciamento de cargos, permissões fixas e aprovações
            ├── argo/            # Interface de Inventário, Moedas e Trocas (Mestre + Espelho Jogador)
            └── homebrewery/     # Biblioteca de Regras por Sistema, Construção Conjunta e PDFs

```

## 3. Detalhamento dos Pilares Ativos

### 🌐 1. Landing Page Estática (`/landing`)

* Projeto web estático independente (HTML/CSS/JS ou build estático) focado em apresentar o que é o ArGoblin, sua proposta, arquitetura e demonstração visual.

### ⚙️ 2. Backend REST Estruturado (`/api`)

* Servidor **Go** totalmente desacoplado do frontend, exposto na rede local para ser consultado constantemente via JSON.

* **Migrations obrigatórias** controlando a criação e alteração das tabelas de cargos/permissões, inventário, moedas, trocas, sistemas e regras.

* **Core em Stand-by:** Mantém apenas o vínculo mínimo necessário (ex: um ID de contexto/campanha padrão) para que inventário, moedas e regras já nasçam organizados sem exigir telas complexas de criação de mesa agora.

### 🔐 3. Módulo Global de Cargos e Permissões Fixas (`/api/internal/permissions` e `/web/src/modules/permissions`)

* Módulo transversal a **todo o sistema** (não restrito ao Homebrewery), cobrindo Argo, Homebrewery e demais áreas que surgirem.

* Baseado em **cargos com permissões fixas anexadas**: por exemplo, o cargo de **Mestre** já carrega o conjunto fixo de permissões administrativas e de validação; qualquer usuário que assumir o cargo de Mestre passa a ter essas permissões anexadas automaticamente.

* Em vez de configurar manualmente permissão por permissão para cada usuário individual, o sistema associa permissões fixas aos cargos e atribui/valida o cargo do usuário nas ações de cada módulo (incluindo pedidos de autorização e permissões de remoção quando aplicável).

### 🎒 4. Argo — Inventário, Moedas e Trocas (`/web/src/modules/argo`)

* **Visão do Mestre (Administração + Orientação + Espelho):**

  * Exerce as capacidades anexadas ao cargo de Mestre: administra completamente o painel, cria e configura moedas do mundo, gerencia itens, orienta os jogadores e ajusta saldos/inventários.

  * Possui **espelho da visão do jogador** para acompanhar e visualizar exatamente o que o jogador está vendo na interface dele.

* **Visão do Jogador (Acompanhamento + Ações de Mesa):**

  * Exerce as capacidades do cargo de Jogador: acessa sua própria mochila e saldos nas moedas do mundo, acompanha as orientações/atualizações e pode realizar ações permitidas como **trocas entre outros jogadores**, sem ter o nível administrativo completo do Mestre.

### 📖 5. Homebrewery — Regras, Construção Conjunta e PDFs (`/web/src/modules/homebrewery`)

* **Prioridade Inicial de Detalhamento:** Será o primeiro módulo aprofundado antes do núcleo completo do **Argo**.

* **Publicação e Criação Abertas:** Qualquer pessoa que acessar pode publicar novos PDFs e criar novas regras.

* **Edição, Setores e Validação:** Jogadores podem abrir setores ou propor/construir regras junto com o Mestre, solicitar autorização ou aguardar a validação do Mestre (via permissões do cargo) para confirmar se a regra está correta/oficializada.

* **Remoção Controlada:** A retirada de coisas/conteúdos fica restrita ao cargo de **Mestre** (ou a quem possuir permissão explícita/cargo habilitado para remover).

## 4. Tabela de Entregáveis (Escopo Fechado)

| \# | Entregável | O que deve estar pronto e funcional | 
| ----- | ----- | ----- | 
| **1** | **Backend API + Migrations** | Servidor Go rodando separado, banco SQLite e sistema de migrations versionadas operando a cada alteração de schema. | 
| **2** | **Módulo Global de Cargos e Permissões** | Estrutura dedicada (backend + frontend) com cargos contendo permissões fixas anexadas para todo o sistema, validação de ações e pedidos de autorização. | 
| **3** | **Landing Page Estática** | Página de apresentação explicando o projeto ArGoblin e suas funcionalidades. | 
| **4** | **Módulo Homebrewery (Foco Inicial)** | Acesso aberto para publicar PDFs e criar regras, fluxo de construção conjunta/validação pelo Mestre e remoção restrita ao Mestre ou a quem tiver permissão. | 
| **5** | **Módulo Argo (Inventário, Moedas e Trocas)** | Painel administrativo do Mestre (com espelho da visão do Jogador) e visão do Jogador com acompanhamento e trocas entre jogadores. | 

## 5. O que fica para depois (Fora do Escopo Atual)

* Fluxo completo de criação/convite de campanhas, autenticação multi-usuário e painel complexo de sessão ao vivo (o *core* de campanhas fica apenas estruturado como base).

* Integração externa com buckets **MinIO** / **Cloudflare R2** (a camada de armazenamento nasce pronta para plugar depois).