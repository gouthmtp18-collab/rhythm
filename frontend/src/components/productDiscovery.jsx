
import React from "react";

function ProductDiscovery({
  maxPrice,
  setMaxPrice,
  sortOrder,
  setSortOrder,
  productCount,
}) {
  return (
    <section className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#29292e] bg-[#141418] p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-6">
        {/* Maximum price filter */}
        <div className="flex flex-col gap-2 min-w-[210px]">
          <label className="text-xs font-semibold text-zinc-300">
            Maximum price: ₹{Number(maxPrice).toLocaleString("en-IN")}
          </label>

          <input
            type="range"
            min="0"
            max="100000"
            step="500"
            value={maxPrice}
            onChange={(event) =>
              setMaxPrice(Number(event.target.value))
            }
            className="w-full accent-[#ff5145] cursor-pointer"
          />
        </div>

        {/* Sorting */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="rhythm-product-sort"
            className="text-xs font-semibold text-zinc-300"
          >
            Sort by
          </label>

          <select
            id="rhythm-product-sort"
            value={sortOrder}
            onChange={(event) =>
              setSortOrder(event.target.value)
            }
            className="rounded-lg border border-[#34343c] bg-[#0d0d0f] px-3 py-2 text-xs text-white outline-none focus:border-[#ff5145] cursor-pointer"
          >
            <option value="default">Default sorting</option>
            <option value="low-to-high">
              Price: Low to High
            </option>
            <option value="high-to-low">
              Price: High to Low
            </option>
          </select>
        </div>
      </div>

      <p className="text-xs font-medium text-zinc-400">
        {productCount} products found
      </p>
    </section>
  );
}

export default ProductDiscovery;
