
import React from "react";

function ProductDiscovery({
  maxPrice,
  setMaxPrice,
  sortOrder,
  setSortOrder,
  productCount,
}) {
  return (
    <section className="rhythm-discovery-section">
      <div className="rhythm-discovery-options">
        {/* Maximum price filter */}
        <div className="rhythm-discovery-price">
          <label>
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
          />
        </div>

        {/* Sorting */}
        <div className="rhythm-discovery-sort">
          <label htmlFor="rhythm-product-sort">
            Sort by
          </label>

          <select
            id="rhythm-product-sort"
            value={sortOrder}
            onChange={(event) =>
              setSortOrder(event.target.value)
            }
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

      <p className="rhythm-discovery-count">
        {productCount} products found
      </p>
    </section>
  );
}

export default ProductDiscovery;
