"use client";
import { Icon } from "@/components/Icon";
import type { Course } from "@/lib/catalogue";
import { useStore } from "@/lib/client";

/** Round add-to-cart icon for course cards. Hidden when there is nothing to buy: owned, free or no lessons yet. */
export function CartButton({ c }: { c: Course }) {
  const { owned, cart, addToCart, setCartOpen } = useStore();
  if (owned.has(c.id) || c.owned || c.isFree || !c.lessonCount) return null;
  const inCart = cart.some((x) => x.id === c.id);
  const label = inCart ? "In your cart. View cart" : `Add ${c.title} to cart`;
  return (
    <button
      type="button"
      className={`cartbtn${inCart ? " cartbtn--in" : ""}`}
      aria-label={label}
      title={inCart ? "View cart" : "Add to cart"}
      onClick={() => {
        if (!inCart) addToCart(c);
        setCartOpen(true);
      }}
    >
      <Icon name={inCart ? "cartDone" : "cartAdd"} size={19} />
    </button>
  );
}
