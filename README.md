# 🔥 Uá Gás & Água 💧 - Sistema de PDV

Sistema completo de Ponto de Venda e Gerenciamento para depósitos de gás de cozinha e água mineral.

## 📋 Funcionalidades

- **PDV Web:** Interface moderna e responsiva para registro rápido de vendas.
- **Controle de Estoque:** Gestão automática de vasilhames (cheios e vazios) após cada venda.
- **Painel Administrativo:** Gerenciamento de vendedores (criar, editar, bloquear) e produtos (preços e estoque).
- **Relatórios:** Visualização de vendas consolidadas e histórico por vendedor.
- **Alertas de Estoque:** Notificação visual automática quando o estoque cai abaixo de 15 unidades.

## 🛠️ Tecnologias Utilizadas

- **Backend:** [Fastify](https://www.fastify.io/) (Node.js + TypeScript)
- **ORM:** [Prisma](https://www.prisma.io/)
- **Banco de Dados:** SQLite
- **Frontend:** Tailwind CSS, SweetAlert2 e Vanilla JavaScript

## 🚀 Como Instalar e Rodar

### 1. Pré-requisitos

Certifique-se de ter o [Node.js](https://nodejs.org/) (v18 ou superior) instalado em sua máquina.

### 2. Instalação

Clone o repositório ou baixe os arquivos e instale as dependências:

```bash
npm install
```

### 3. Configuração do Banco de Dados

O sistema utiliza SQLite, portanto não é necessário instalar um servidor de banco de dados separado. Execute os comandos abaixo para preparar o ambiente:

```bash
# Gera o cliente Prisma para o seu sistema
npx prisma generate

# Cria o arquivo de banco de dados e as tabelas
npx prisma db push

# Alimenta o banco com o usuário administrador e produtos padrão
npm run db:seed
```

### 4. Executando o Sistema

Para iniciar o servidor em modo de desenvolvimento:

```bash
npm run dev
```

O sistema estará disponível no endereço: `http://localhost:3333`

## 🔑 Acesso Inicial (Padrão)

Após executar o comando de _seed_, utilize as credenciais abaixo:

- **Usuário:** `admin`
- **Senha:** `admin123`

> **Segurança:** Recomenda-se alterar a senha do administrador logo no primeiro acesso através do Painel Administrativo.

---

Desenvolvido para otimizar a gestão de depósitos pequenos de Gás de cozinha e Água mineral.
