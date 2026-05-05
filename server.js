import Fastify from "fastify";
import { PrismaClient, Prisma } from "@prisma/client";
import path from "path";
import { fileURLToPath } from "url";
import fastifyStatic from "@fastify/static";
import cors from "@fastify/cors";
import "dotenv/config";
import bcrypt from "bcrypt";
// --- Schemas de Validação ---
const createUserSchema = {
    body: {
        type: "object",
        required: ["usuario", "nome", "senha"],
        properties: {
            usuario: { type: "string", minLength: 3 },
            nome: { type: "string", minLength: 3 },
            senha: { type: "string", minLength: 3 },
        },
    },
};
const updateUserSchema = {
    body: {
        type: "object",
        properties: {
            nome: { type: "string", minLength: 3 },
            senha: { type: "string", minLength: 3 },
            usuario: { type: "string", minLength: 3 },
        },
        additionalProperties: false,
    },
};
const loginSchema = {
    body: {
        type: "object",
        required: ["usuario", "senha"],
        properties: {
            usuario: { type: "string" },
            senha: { type: "string" },
        },
    },
};
const updateProductSchema = {
    body: {
        type: "object",
        required: ["categoria", "preco", "estoqueCheio", "estoqueVazio"],
        properties: {
            categoria: { type: "string" },
            preco: { type: "string" },
            estoqueCheio: { type: "string" },
            estoqueVazio: { type: "string" },
        },
    },
};
const sellProductSchema = {
    body: {
        type: "object",
        required: ["produtoId", "usuarioId", "quantidade", "total"],
        properties: {
            produtoId: { type: "string" },
            usuarioId: { type: "string" },
            quantidade: { type: "string" },
            total: { type: "string" },
        },
    },
};
const produtosResponseSchema = {
    response: {
        200: {
            type: "array",
            items: {
                type: "object",
                properties: {
                    id: { type: "string" },
                    categoria: { type: "string" },
                    preco: { type: "number" },
                    estoqueCheio: { type: "number" },
                    estoqueVazio: { type: "number" },
                },
            },
        },
    },
};
const relatorioVendasResponseSchema = {
    response: {
        200: {
            type: "object",
            properties: {
                totalGeral: { type: "number" },
                porVendedor: {
                    type: "object",
                    additionalProperties: {
                        type: "object",
                        properties: {
                            total: { type: "number" },
                            vendas: {
                                type: "array",
                                items: {
                                    type: "object",
                                    properties: {
                                        id: { type: "string" },
                                        quantidade: { type: "number" },
                                        total: { type: "number" },
                                        data: { type: "string", format: "date-time" },
                                        produto: {
                                            type: "object",
                                            properties: {
                                                nome: { type: "string" },
                                                categoria: { type: "string" }
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            },
        },
    },
};
const successResponseSchema = {
    response: {
        200: {
            type: "object",
            properties: { success: { type: "boolean" } },
        },
    },
};
const idParamSchema = {
    params: {
        type: "object",
        required: ["id"],
        properties: {
            id: { type: "string" },
        },
    },
};
const vendasVendedorResponseSchema = {
    response: {
        200: {
            type: "array",
            items: {
                type: "object",
                properties: {
                    id: { type: "string" },
                    quantidade: { type: "number" },
                    total: { type: "number" },
                    data: { type: "string", format: "date-time" },
                    produto: {
                        type: "object",
                        properties: {
                            nome: { type: "string" },
                            categoria: { type: "string" }
                        },
                    },
                },
            },
        },
    },
};
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicPath = path.join(__dirname, "public");
const fastify = Fastify({ logger: true });
const prisma = new PrismaClient();
const port = process.env.PORT || 3333;
const start = async () => {
    try {
        await fastify.register(cors, { origin: "*" });
        await fastify.register(fastifyStatic, {
            root: publicPath,
            prefix: "/",
        });
        // --- TRATAMENTO GLOBAL DE ERROS ---
        fastify.setErrorHandler((error, request, reply) => {
            if (error.validation) {
                return reply
                    .status(400)
                    .send({ error: "Dados inválidos", details: error.validation });
            }
            if (error instanceof Prisma.PrismaClientKnownRequestError) {
                if (error.code === "P2002") {
                    return reply
                        .status(409)
                        .send({ error: "Este usuário já está cadastrado." });
                }
                if (error.code === "P2003") {
                    return reply
                        .status(400)
                        .send({ error: "Não é possível excluir: o usuário possui vendas registradas." });
                }
            }
            request.log.error(error);
            reply.status(500).send({ error: "Erro interno no servidor" });
        });
        // --- ROTAS DE BUSCA ---
        fastify.get("/produtos", { schema: produtosResponseSchema }, async () => {
            return await prisma.produto.findMany();
        });
        // Lista apenas ativos para o Select de vendas
        fastify.get("/vendedores-lista", async () => {
            return await prisma.usuario.findMany({
                where: { ativo: true },
                select: { id: true, usuario: true, nome: true, senha: false },
                orderBy: { nome: "asc" },
            });
        });
        // Lista todos para o Painel Administrativo
        fastify.get("/adm/vendedores", async () => {
            return await prisma.usuario.findMany({
                select: { id: true, usuario: true, nome: true, ativo: true },
                orderBy: { nome: "asc" },
            });
        });
        // --- CADASTRAR VENDEDOR ---
        fastify.post("/vendedores", { schema: createUserSchema }, async (request, reply) => {
            const { usuario, nome, senha } = request.body;
            const hashedPassword = await bcrypt.hash(senha, 10);
            return await prisma.usuario.create({
                data: { usuario, nome, senha: hashedPassword },
            });
        });
        // --- LOGIN ---
        fastify.post("/login", { schema: loginSchema }, async (request, reply) => {
            const { usuario, senha } = request.body;
            const user = await prisma.usuario.findUnique({
                where: { usuario },
            });
            console.log(`Tentativa de login para: ${usuario}. Encontrado: ${!!user}`);
            if (!user || !user.ativo) {
                return reply
                    .status(401)
                    .send({ error: "Usuário não encontrado ou desativado." });
            }
            const senhaValida = user.senha.startsWith("$")
                ? await bcrypt.compare(senha, user.senha)
                : user.senha === senha;
            if (!senhaValida) {
                return reply
                    .status(401)
                    .send({ error: "Usuário ou senha inválidos." });
            }
            const cargo = user.usuario === "admin" ? "ADMIN" : "VENDEDOR";
            return { id: user.id, nome: user.nome, cargo };
        });
        // --- ROTAS ADMINISTRATIVAS DE USUÁRIOS ---
        // Editar Vendedor (Nome, Login ou Senha)
        fastify.put("/adm/vendedores/:id", { schema: { params: idParamSchema.params, body: updateUserSchema.body, ...successResponseSchema } }, async (request, reply) => {
            const { id } = request.params;
            const { nome, senha, usuario } = request.body;
            const user = await prisma.usuario.findUnique({ where: { id } });
            // Proteção: Não permite mudar o login 'admin' para outro nome
            if (user?.usuario === "admin" && usuario && usuario !== "admin") {
                return reply.status(400).send({ error: "O login do administrador principal não pode ser alterado." });
            }
            const data = {};
            if (nome)
                data.nome = nome;
            if (usuario)
                data.usuario = usuario;
            if (senha)
                data.senha = await bcrypt.hash(senha, 10);
            await prisma.usuario.update({
                where: { id },
                data,
            });
            return { success: true };
        });
        // Bloquear Vendedor (Desativar)
        fastify.delete("/adm/vendedores/:id", { schema: { ...idParamSchema, ...successResponseSchema } }, async (request, reply) => {
            const { id } = request.params;
            const user = await prisma.usuario.findUnique({ where: { id } });
            if (user?.usuario === "admin") {
                return reply
                    .status(400)
                    .send({ error: "O usuário administrador não pode ser desativado." });
            }
            await prisma.usuario.update({
                where: { id },
                data: { ativo: false },
            });
            return { success: true };
        });
        // Reativar Vendedor
        fastify.patch("/adm/vendedores/:id/ativar", { schema: { ...idParamSchema, ...successResponseSchema } }, async (request, reply) => {
            const { id } = request.params;
            await prisma.usuario.update({
                where: { id },
                data: { ativo: true },
            });
            return { success: true };
        });
        // --- ROTAS ADMINISTRATIVAS DE PRODUTOS ---
        // Editar Produto por ID (Preço e Estoque)
        fastify.put("/adm/produtos/:id", { schema: { params: idParamSchema.params, ...successResponseSchema } }, async (request, reply) => {
            const { id } = request.params;
            const { preco, estoqueCheio, estoqueVazio } = request.body;
            await prisma.produto.update({
                where: { id },
                data: {
                    preco,
                    estoqueCheio,
                    estoqueVazio
                },
            });
            return { success: true };
        });
        // --- ATUALIZAR ESTOQUE/PREÇO ---
        fastify.post("/adm/atualizar-produto", async (request, reply) => {
            const { categoria, preco, estoqueCheio, estoqueVazio } = request.body;
            try {
                await prisma.produto.updateMany({
                    where: { categoria },
                    data: {
                        preco: parseFloat(preco),
                        estoqueCheio: parseInt(estoqueCheio),
                        estoqueVazio: parseInt(estoqueVazio),
                    },
                });
                return { success: true };
            }
            catch (err) {
                throw err;
            }
        });
        // --- REGISTRAR VENDA ---
        fastify.post("/vender", { schema: sellProductSchema }, async (request, reply) => {
            const { produtoId, usuarioId, quantidade, total } = request.body;
            return await prisma.$transaction(async (tx) => {
                const produto = await tx.produto.findUnique({
                    where: { id: produtoId },
                });
                if (!produto || produto.estoqueCheio < parseInt(quantidade))
                    throw new Error("Sem estoque!");
                const venda = await tx.venda.create({
                    data: {
                        produtoId,
                        usuarioId,
                        quantidade: parseInt(quantidade),
                        total: parseFloat(total),
                    },
                });
                await tx.produto.update({
                    where: { id: produtoId },
                    data: {
                        estoqueCheio: { decrement: parseInt(quantidade) },
                        estoqueVazio: { increment: parseInt(quantidade) },
                    },
                });
                return venda;
            });
        });
        // --- RELATÓRIO AGRUPADO POR VENDEDOR ---
        fastify.get("/relatorio-vendas", {
            schema: {
                querystring: {
                    type: "object",
                    properties: {
                        nome: { type: "string" },
                    },
                },
                ...relatorioVendasResponseSchema,
            },
        }, async (request) => {
            const { nome } = request.query;
            const vendas = await prisma.venda.findMany({
                where: nome
                    ? {
                        usuario: {
                            nome: { contains: nome },
                        },
                    }
                    : {},
                include: { produto: true, usuario: true },
                orderBy: { data: "desc" },
            });
            const porVendedor = vendas.reduce((acc, v) => {
                const nome = v.usuario.nome;
                if (!acc[nome])
                    acc[nome] = { total: 0, vendas: [] };
                acc[nome].vendas.push(v);
                acc[nome].total += v.total;
                return acc;
            }, {});
            return {
                totalGeral: vendas.reduce((acc, v) => acc + v.total, 0),
                porVendedor,
            };
        });
        // --- VENDAS DO DIA DE UM VENDEDOR ESPECÍFICO ---
        fastify.get("/vendas-vendedor-hoje/:id", { schema: { ...idParamSchema, ...vendasVendedorResponseSchema } }, async (request, reply) => {
            const { id } = request.params;
            const hoje = new Date();
            hoje.setHours(0, 0, 0, 0);
            return await prisma.venda.findMany({
                where: {
                    usuarioId: id,
                    data: { gte: hoje },
                },
                include: { produto: true },
                orderBy: { data: "desc" },
            });
        });
        // --- EXCLUIR VENDA (ESTORNO) ---
        fastify.delete("/vendas/:id", { schema: { ...idParamSchema, ...successResponseSchema } }, async (request, reply) => {
            const { id } = request.params; // Já é number devido à validação de schema
            return await prisma.$transaction(async (tx) => {
                // 1. Localiza a venda para saber qual produto e quantidade devolver
                const venda = await tx.venda.findUnique({
                    where: { id: id },
                });
                if (!venda) {
                    reply.status(404);
                    return { error: "Venda não encontrada!" };
                }
                // 2. Deleta a venda
                await tx.venda.delete({
                    where: { id: id },
                });
                // 3. Devolve ao estoque (incrementa cheio, decrementa vazio)
                await tx.produto.update({
                    where: { id: venda.produtoId },
                    data: {
                        estoqueCheio: { increment: venda.quantidade },
                        estoqueVazio: { decrement: venda.quantidade },
                    },
                });
                return { success: true };
            });
        });
        await fastify.listen({ port: parseInt(port), host: "0.0.0.0" });
        console.log(`🚀 Servidor em http://localhost:${port}`);
    }
    catch (err) {
        fastify.log.error(err); // Loga o erro antes de sair
        process.exit(1);
    }
    finally {
        await prisma.$disconnect(); // Garante que o cliente Prisma seja desconectado
    }
};
start();
//# sourceMappingURL=server.js.map