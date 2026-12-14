import { PrismaService } from "@src/prisma/prisma.service";
import { getService } from "@test/api/setup/app";

// native: no app method reports which database it is connected to.
export async function currentDatabase(): Promise<string> {
  const [row] = await getService(PrismaService).$queryRaw<{ name: string }[]>`SELECT current_database() AS name`;
  return row.name;
}
