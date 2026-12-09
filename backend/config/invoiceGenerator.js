const PDFDocument = require("pdfkit");

const formatMoney = (value) =>
  `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;

const formatDate = (value) => {
  if (!value) return "N/A";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

/**
 * Generates and streams a formatted PDF invoice for an order response.
 */
const streamOrderInvoicePdf = (order, res) => {
  const safeOrderCode = String(order.orderId || order._id || "order").replace(
    /[^A-Za-z0-9_-]/g,
    ""
  );

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="invoice-${safeOrderCode}.pdf"`
  );

  const doc = new PDFDocument({ size: "A4", margin: 45 });
  doc.pipe(res);

  // Store Header
  doc
    .fontSize(22)
    .font("Helvetica-Bold")
    .fillColor("#ff5145")
    .text("RHYTHM", 45, 45);

  doc
    .fontSize(9)
    .font("Helvetica")
    .fillColor("#666666")
    .text("YOUR SOUND. YOUR STYLE. | Musical Instruments Store", 45, 72);

  doc
    .fontSize(18)
    .font("Helvetica-Bold")
    .fillColor("#111111")
    .text("TAX INVOICE", 360, 45, { align: "right", width: 190 });

  doc
    .fontSize(9.5)
    .font("Helvetica")
    .fillColor("#444444")
    .text(`Invoice #: INV-${safeOrderCode}`, 360, 68, {
      align: "right",
      width: 190,
    })
    .text(`Date: ${formatDate(order.createdAt)}`, 360, 82, {
      align: "right",
      width: 190,
    });

  doc
    .moveTo(45, 105)
    .lineTo(550, 105)
    .strokeColor("#dddddd")
    .lineWidth(1)
    .stroke();

  // Order & Billing Info Columns
  let y = 122;
  doc
    .fontSize(10)
    .font("Helvetica-Bold")
    .fillColor("#111111")
    .text("BILLED / SHIPPED TO", 45, y);

  doc
    .font("Helvetica-Bold")
    .text("ORDER & PAYMENT DETAILS", 310, y);

  y += 16;
  const addr = order.shippingAddress || {};
  doc
    .font("Helvetica")
    .fontSize(9.5)
    .fillColor("#333333")
    .text(addr.name || order.user?.name || "Customer", 45, y)
    .text(addr.address || "", 45, y + 14, { width: 230 })
    .text(
      `${addr.city || ""}${addr.state ? `, ${addr.state}` : ""}${
        addr.pincode ? ` - ${addr.pincode}` : ""
      }`,
      45,
      y + 42
    )
    .text(`Phone: ${addr.phone || "N/A"}`, 45, y + 56);

  const paymentMethodLabel =
    order.paymentMethod === "Razorpay" ? "Razorpay (Online)" : "Cash on Delivery";

  doc
    .text(`Order ID: ${order.orderId || order._id}`, 310, y)
    .text(`Order Status: ${order.orderStatus || "Pending"}`, 310, y + 14)
    .text(`Payment Method: ${paymentMethodLabel}`, 310, y + 28)
    .text(`Payment Status: ${order.paymentStatus || "Pending"}`, 310, y + 42);

  if (order.razorpayPaymentId) {
    doc.text(`Transaction ID: ${order.razorpayPaymentId}`, 310, y + 56);
  }
  if (order.couponCode) {
    doc.text(
      `Coupon Applied: ${order.couponCode}`,
      310,
      order.razorpayPaymentId ? y + 70 : y + 56
    );
  }

  // Items Table Header
  y = 225;
  doc.rect(45, y, 505, 24).fill("#18181b");
  doc
    .font("Helvetica-Bold")
    .fontSize(9.5)
    .fillColor("#ffffff")
    .text("#", 53, y + 7, { width: 22 })
    .text("Product", 78, y + 7, { width: 235 })
    .text("Unit Price", 320, y + 7, { width: 75, align: "right" })
    .text("Qty", 405, y + 7, { width: 40, align: "right" })
    .text("Total", 455, y + 7, { width: 88, align: "right" });

  y += 28;
  doc.font("Helvetica").fontSize(9.5).fillColor("#222222");

  const items = Array.isArray(order.items) ? order.items : [];
  items.forEach((item, idx) => {
    if (y > 700) {
      doc.addPage();
      y = 50;
    }

    const rowHeight = 24;
    if (idx % 2 === 1) {
      doc.rect(45, y - 4, 505, rowHeight).fill("#f8f8fa");
      doc.fillColor("#222222");
    }

    doc
      .text(String(idx + 1), 53, y + 2, { width: 22 })
      .text(item.name || "Product", 78, y + 2, { width: 235, ellipsis: true })
      .text(formatMoney(item.price), 320, y + 2, { width: 75, align: "right" })
      .text(String(item.quantity || 1), 405, y + 2, {
        width: 40,
        align: "right",
      })
      .text(
        formatMoney(
          item.itemTotal ?? Number(item.price || 0) * Number(item.quantity || 1)
        ),
        455,
        y + 2,
        { width: 88, align: "right" }
      );

    y += rowHeight;
  });

  // Totals Summary Box
  y += 14;
  if (y > 680) {
    doc.addPage();
    y = 50;
  }

  doc
    .moveTo(310, y)
    .lineTo(550, y)
    .strokeColor("#dddddd")
    .lineWidth(1)
    .stroke();

  y += 12;
  const drawTotalRow = (label, value, bold = false, color = "#222222") => {
    doc
      .font(bold ? "Helvetica-Bold" : "Helvetica")
      .fontSize(bold ? 11 : 9.5)
      .fillColor(color)
      .text(label, 310, y, { width: 130 })
      .text(value, 445, y, { width: 100, align: "right" });
    y += bold ? 20 : 16;
  };

  drawTotalRow("Subtotal:", formatMoney(order.subtotal));
  if (Number(order.discount || 0) > 0) {
    drawTotalRow(
      `Coupon Discount${order.couponCode ? ` (${order.couponCode})` : ""}:`,
      `- ${formatMoney(order.discount)}`,
      false,
      "#15803d"
    );
  }
  drawTotalRow(
    "Shipping Charges:",
    Number(order.shippingCharge || 0) === 0
      ? "FREE"
      : formatMoney(order.shippingCharge)
  );
  if (Number(order.tax || 0) > 0) {
    drawTotalRow("Tax:", formatMoney(order.tax));
  }

  doc
    .moveTo(310, y)
    .lineTo(550, y)
    .strokeColor("#cccccc")
    .stroke();
  y += 8;

  drawTotalRow("Grand Total:", formatMoney(order.totalAmount), true, "#111111");

  // Footer
  doc
    .font("Helvetica")
    .fontSize(8.5)
    .fillColor("#777777")
    .text(
      "This is a computer-generated invoice for your RhyThm order. Thank you for shopping with us.",
      45,
      770,
      { align: "center", width: 505 }
    );

  doc.end();
};

module.exports = {
  streamOrderInvoicePdf,
};
