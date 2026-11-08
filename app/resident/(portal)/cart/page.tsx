import { getResidentSession } from "@/lib/auth/resident-session";
import { getResidentById } from "@/lib/api/resident-portal";
import { getCart } from "@/lib/api/cart";
import CartClient from "./cart-client";

export default async function CartPage() {
  const session = await getResidentSession();
  const [profile, lines] = await Promise.all([
    session ? getResidentById(session.id) : Promise.resolve(null),
    session ? getCart(session.id) : Promise.resolve([]),
  ]);

  return (
    <CartClient lines={lines} balance={profile?.total_points ?? 0} />
  );
}
