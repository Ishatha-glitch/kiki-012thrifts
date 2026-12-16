
"use strict";

/*
  KIKI 012THRIFTS
  ADMIN OVERVIEW MODULE

  Reads live product and inventory figures.
  Financial and order figures remain unavailable
  until their respective systems are implemented.
*/

document.addEventListener("DOMContentLoaded", async () => {
  const client = window.supabaseClient;

  if (!client) {
    console.error("Admin overview: Supabase unavailable.");
    return;
  }

  const setValue = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  };

  const formatNumber = value =>
    Number(value || 0).toLocaleString("en-KE");

  const formatMoney = value =>
    `KSh ${Number(value || 0).toLocaleString("en-KE")}`;

  // Financial and operational systems not yet implemented.
  [
    "totalRevenue",
    "totalOrders",
    "pendingPayments",
    "pendingDeliveries",
    "stockSold",
    "reservedStock",
    "newOrders",
    "awaitingDispatch",
    "inTransit",
    "completedOrders",
    "siteVisits",
    "totalVisits",
    "uniqueVisitors",
    "productViews",
    "checkoutStarts"
  ].forEach(id => setValue(id, "Not available yet"));

  try {
    const { data: products, error } = await client
      .from("products")
      .select(
        "selling_price, purchase_cost, quantity_received, quantity_available, status"
      );

    if (error) throw error;

    const records = products || [];

    const totalAvailable = records.reduce(
      (sum, product) =>
        sum + Number(product.quantity_available || 0),
      0
    );

    const totalReceived = records.reduce(
      (sum, product) =>
        sum + Number(product.quantity_received || 0),
      0
    );

    const availableStockValue = records.reduce(
      (sum, product) =>
        sum +
        Number(product.purchase_cost || 0) *
        Number(product.quantity_available || 0),
      0
    );

    const publishedProducts = records.filter(
      product => product.status === "published"
    ).length;

    setValue("availableStock", formatNumber(totalAvailable));
    setValue("stockReceived", formatNumber(totalReceived));
    setValue("stockValue", formatMoney(availableStockValue));

    // Show a real product count in the dashboard browser title area
    const overviewHeading = document.querySelector(
      "#overview .section-intro p"
    );

    if (overviewHeading) {
      overviewHeading.textContent =
        `${formatNumber(publishedProducts)} published products · ` +
        `${formatNumber(records.length)} total product records`;
    }

    console.log("Admin overview loaded:", {
      totalProducts: records.length,
      publishedProducts,
      totalAvailable,
      totalReceived,
      availableStockValue
    });

  } catch (error) {
    console.error("Admin overview failed:", error);

    [
      "availableStock",
      "stockReceived",
      "stockValue"
    ].forEach(id => setValue(id, "Unable to load"));
  }
});
