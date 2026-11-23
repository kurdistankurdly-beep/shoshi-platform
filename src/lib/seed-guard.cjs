// Exits 0 when the database has no users yet (safe to load demo data), 1 otherwise.
const { PrismaClient } = require("@prisma/client");
const db = new PrismaClient();
db.user.count().then((n) => { process.exitCode = n === 0 ? 0 : 1; }).catch(() => { process.exitCode = 1; }).finally(() => db.$disconnect());
