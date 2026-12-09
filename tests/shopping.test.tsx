// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import {
  Providers,
  actions,
  useShopDispatch,
  useShopping,
} from "@/components/providers";

function BagCounter() {
  const { bag } = useShopping();
  const dispatch = useShopDispatch();
  return (
    <>
      <p>{bag[0]?.quantity ?? 0} items</p>
      <button
        onClick={() =>
          dispatch(
            actions.add({
              variantId: "ak-001-7",
              productId: "ak-001",
              slug: "velocity",
              name: "Velocity",
              image: "/assets/pair.webp",
              size: "7",
              price: 345000,
              quantity: 1,
            }),
          )
        }
      >
        Add
      </button>
    </>
  );
}
it("combines repeated sizes and restores browser state", () => {
  vi.stubGlobal("fetch", vi.fn());
  const view = render(
    <Providers>
      <BagCounter />
    </Providers>,
  );
  fireEvent.click(screen.getByText("Add"));
  fireEvent.click(screen.getByText("Add"));
  expect(screen.getByText("2 items")).toBeTruthy();
  view.unmount();
  render(
    <Providers>
      <BagCounter />
    </Providers>,
  );
  expect(screen.getByText("2 items")).toBeTruthy();
  vi.unstubAllGlobals();
});
