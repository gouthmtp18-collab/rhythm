
import React from "react";

function ProductDiscovery({
  maxPrice,
  setMaxPrice,
  sortOrder,
  setSortOrder,
  productCount,
}) {
  return (
    <section className="mt-[22px] mb-[28px] text-[#ffffff]">
      <div className="flex max-[600px]:flex-col justify-between items-center max-[600px]:items-stretch gap-[24px] flex-wrap p-[20px] bg-[#141416] border border-[#29292e] rounded-[10px]">
        {/* Maximum price filter */}
        <div className="flex flex-col gap-[12px] flex-1 min-w-[220px] max-[600px]:min-w-full">
          <label className="text-[#e8e8e8] text-[13px] font-semibold">
            Maximum price: ₹
            {Number(maxPrice).toLocaleString("en-IN")}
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
        <div className="flex flex-col gap-[10px] min-w-[220px] max-[600px]:min-w-full">
          <label
            htmlFor="rhythm-product-sort"
            className="text-[#e8e8e8] text-[13px] font-semibold"
          >
            Sort by
          </label>

          <select
            id="rhythm-product-sort"
            value={sortOrder}
            onChange={(event) =>
              setSortOrder(event.target.value)
            }
            className="w-full py-[12px] px-[14px] bg-[#1c1c20] border border-[#333338] rounded-[8px] text-[#ffffff] outline-none cursor-pointer focus:border-[#ff5145]"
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

      <p className="mt-[14px] mb-0 text-[#9b9ba3] text-[13px]">
        {productCount} products found
      </p>
    </section>
  );
}

export default ProductDiscovery;
