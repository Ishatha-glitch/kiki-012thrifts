
"use strict";

/*
  KIKI 012THRIFTS
  ADMIN UNPAID ORDERS MODULE

  Secure, read-only view of unpaid customer orders.
*/

document.addEventListener("DOMContentLoaded", async () => {
  const client = window.supabaseClient;
  const list = document.getElementById("unpaidOrdersList");
  const count = document.getElementById("unpaidOrderCount");

  if (!client || !list || !count) return;

  const formatMoney = value =>
    `KSh ${Number(value || 0).toLocaleString("en-KE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;

  const formatDate = value => {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Date unavailable";
    }

    return date.toLocaleString("en-KE", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  };

  function showMessage(title, message) {
    list.replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent = title;

    const paragraph = document.createElement("p");
    paragraph.textContent = message;

    list.append(heading, paragraph);
  }

  function createText(tag, value, className) {
    const element = document.createElement(tag);
    element.textContent = value;

    if (className) element.className = className;

    return element;
  }

  function renderOrders(orders, items) {
    list.replaceChildren();

    count.textContent = orders.length.toLocaleString("en-KE");

    if (orders.length === 0) {
      list.className = "empty-state";
      showMessage(
        "No unpaid orders yet",
        "New customer orders awaiting payment will appear here."
      );
      return;
    }

    list.className = "unpaid-orders-list";

    const itemsByOrder = {};

    (items || []).forEach(item => {
      if (!itemsByOrder[item.order_id]) {
        itemsByOrder[item.order_id] = [];
      }

      itemsByOrder[item.order_id].push(item);
    });

    orders.forEach(order => {
      const card = document.createElement("article");
      card.className = "unpaid-order-card";
      card.style.cssText =
        "padding:20px;margin-bottom:16px;border:1px solid #e5e1d8;background:#fffefa;";

      const heading = document.createElement("div");
      heading.style.cssText =
        "display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;";

      heading.append(
        createText(
          "h3",
          `Order #${order.order_number}`,
          "unpaid-order-number"
        ),
        createText("span", "UNPAID", "unpaid-order-status")
      );

      const customer = createText(
        "p",
        `Customer: ${order.customer_name}`
      );

      const phone = createText(
        "p",
        `Phone: ${order.customer_phone}`
      );

      const date = createText(
        "p",
        `Placed: ${formatDate(order.created_at)}`
      );

      const method = createText(
        "p",
        `Fulfilment: ${
          order.fulfillment_method === "pickup"
            ? "Customer pickup"
            : "Delivery"
        }`
      );

      card.append(heading, customer, phone, date, method);

      if (
        order.fulfillment_method === "delivery" &&
        order.delivery_address
      ) {
        card.append(
          createText("p", `Delivery address: ${order.delivery_address}`)
        );
      }

      const itemHeading = createText("h4", "Items ordered");
      itemHeading.style.marginTop = "18px";
      card.appendChild(itemHeading);

      const orderItems = itemsByOrder[order.id] || [];

      if (orderItems.length === 0) {
        card.appendChild(
          createText("p", "Order item details are unavailable.")
        );
      } else {
        const itemList = document.createElement("ul");

        orderItems.forEach(item => {
          const description =
            `${item.product_name} × ${item.quantity} — ` +
            formatMoney(item.line_total);

          itemList.appendChild(
            createText("li", description)
          );
        });

        card.appendChild(itemList);
      }

      const total = createText(
        "h3",
        `Order total: ${formatMoney(order.total_amount)}`
      );

      total.style.marginTop = "18px";
      card.appendChild(total);

      list.appendChild(card);
    });
  }

  async function loadUnpaidOrders() {
    count.textContent = "…";
    showMessage("Loading unpaid orders", "Connecting to the store database.");

    try {
      // Confirm an active administrator session.
      const { data: sessionData, error: sessionError } =
        await client.auth.getSession();

      if (sessionError) throw sessionError;

      const user = sessionData.session?.user;

      if (!user) {
        throw new Error("Please sign in as an administrator.");
      }

      // Independently verify administrator authorization.
      const { data: admin, error: adminError } = await client
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (adminError) throw adminError;

      if (!admin) {
        throw new Error("This account is not authorized.");
      }

      // Load unpaid orders only.
      const { data: orders, error: ordersError } = await client
        .from("orders")
        .select(
          "id, order_number, customer_name, customer_phone, fulfillment_method, delivery_address, total_amount, order_status, created_at"
        )
        .eq("order_status", "unpaid")
        .order("created_at", { ascending: false });

      if (ordersError) throw ordersError;

      const records = orders || [];

      if (records.length === 0) {
        renderOrders([], []);
        return;
      }

      // Load the corresponding item details.
      const orderIds = records.map(order => order.id);

      const { data: items, error: itemsError } = await client
        .from("order_items")
        .select(
          "order_id, product_name, quantity, line_total"
        )
        .in("order_id", orderIds);

      if (itemsError) throw itemsError;

      renderOrders(records, items || []);

      console.log("KIKI unpaid orders loaded:", records.length);

    } catch (error) {
      console.error("Unpaid orders failed to load:", error);

      count.textContent = "—";

      showMessage(
        "Unable to load unpaid orders",
        error.message || "Please refresh the page and try again."
      );
    }
  }

  await loadUnpaidOrders();
});
