import { PrismaService } from "@src/prisma/prisma.service";
import { getService } from "@test/api/setup/app";

// native: CartService never deletes a signed-out visitor's cart (only claimGuestCart
// merges one away), and a guest cart has no user whose removal would cascade to it.
export async function deleteGuestCart(token: string): Promise<void> {
  await getService(PrismaService).cart.deleteMany({ where: { token } });
}
