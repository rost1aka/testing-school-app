import { PrismaService } from "@src/prisma/prisma.service";
import { getService } from "@test/api/setup/app";

// Fallbacks that go straight to the database (through the Prisma client, not a
// service): only for behaviour no native method supports. Each one names the
// missing method.

// native: no service deletes a user account. Refresh and reset tokens,
// addresses, the user's cart and their reports cascade with it.
export async function deleteUser(id: string): Promise<void> {
  await getService(PrismaService).user.deleteMany({ where: { id } });
}
