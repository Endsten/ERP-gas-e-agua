import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
const prisma = new PrismaClient();
async function main() {
    // Criar Usuário Admin Padrão
    const adminPassword = await bcrypt.hash("admin123", 10);
    await prisma.usuario.upsert({
        where: { usuario: "admin" },
        update: {},
        create: {
            nome: "Administrador",
            usuario: "admin",
            senha: adminPassword,
            ativo: true,
        },
    });
    // Criar Gás
    await prisma.produto.upsert({
        where: { id: "gas-uuid-1" }, // ID temporário para o upsert
        update: {},
        create: {
            nome: "Gás de Cozinha",
            categoria: "Gás",
            preco: 115.0,
            estoqueCheio: 10,
            estoqueVazio: 5,
        },
    });
    // Criar Água
    await prisma.produto.upsert({
        where: { id: "agua-uuid-2" },
        update: {},
        create: {
            nome: "Água Mineral 20L",
            categoria: "Água",
            preco: 12.0,
            estoqueCheio: 20,
            estoqueVazio: 10,
        },
    });
    console.log("✅ Banco de dados populado com sucesso!");
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map