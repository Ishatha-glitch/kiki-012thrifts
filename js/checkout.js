
"use strict";

/*
  KIKI 012THRIFTS
  Checkout preview using real Supabase products.

  Customers can select which bag items to include.
  Unselected items remain in the shopping bag.
  This version does not submit orders or process payments.
*/

document.addEventListener("DOMContentLoaded", async function () {
  const BAG_STORAGE_KEY = "kiki012_bag_v2";
  const client = window.supabaseClient;

  const form = document.getElementById("checkoutForm");
  const itemsContainer = document.getElementById("checkoutItems");
  const itemCountElement = document.getElementById("checkoutItemCount");
  const subtotalElement = document.getElementById("checkoutSubtotal");
  const totalElement = document.getElementById("checkoutTotal");
  const bagCountElement = document.getElementById("bagCount");
  const feedback = document.getElementById("checkoutFeedback");
  const currentYear = document.getElementById("currentYear");

  const deliveryFields = document.getElementById("deliveryFields");
  const pickupFields = document.getElementById("pickupFields");

  const deliveryCounty = document.getElementById("deliveryCounty");
  const deliveryTown = document.getElementById("deliveryTown");
  const deliveryAddress = document.getElementById("deliveryAddress");
  const pickupArea = document.getElementById("pickupArea");

  let bagIds = [];
  let products = [];
  let selectedIds = new Set();

  function formatPrice(amount) {
    return "KSh " + Number(amount).toLocaleString("en-KE");
  }

  function loadBag() {
    try {
      const saved = JSON.parse(
        localStorage.getItem(BAG_STORAGE_KEY) || "[]"
      );

      if (!Array.isArray(saved)) {
        return [];
      }

      return [...new Set(saved.filter(
        id => typeof id === "string"
      ))];

    } catch (error) {
      console.error("Could not read shopping bag:", error);
      return [];
    }
  }

  function getImageUrl(product) {
    if (!product.image_path || !client) {
      return "";
    }

    const result = client.storage
      .from("product-images")
      .getPublicUrl(product.image_path);

    return result.data?.publicUrl || "";
  }

  function updateTotals() {
    const selectedProducts = products.filter(
      product => selectedIds.has(product.id)
    );

    const subtotal = selectedProducts.reduce(
      (sum, product) => sum + Number(product.selling_price || 0),
      0
    );

    itemCountElement.textContent = String(selectedProducts.length);
    subtotalElement.textContent = formatPrice(subtotal);
    totalElement.textContent = formatPrice(subtotal);

    if (bagCountElement) {
      bagCountElement.textContent = String(bagIds.length);
    }

    return {
      count: selectedProducts.length,
      subtotal,
      products: selectedProducts
    };
  }

  function renderProducts() {
    itemsContainer.replaceChildren();

    products.forEach(function (product) {
      const item = document.createElement("div");
      item.className = "summary-product";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = selectedIds.has(product.id);
      checkbox.setAttribute(
        "aria-label",
        "Include " + product.name + " in this order"
      );
      checkbox.style.width = "17px";
      checkbox.style.height = "17px";
      checkbox.style.minHeight = "17px";
      checkbox.style.cursor = "pointer";

      const image = document.createElement("img");
      image.src = getImageUrl(product);
      image.alt = product.name;
      image.loading = "lazy";

      const information = document.createElement("div");

      const name = document.createElement("h3");
      name.textContent = product.name;

      const details = document.createElement("p");
      details.textContent =
        (product.category || "Clothing") +
        (product.size ? " · Size " + product.size : "");

      const price = document.createElement("strong");
      price.textContent = formatPrice(product.selling_price);

      information.appendChild(name);
      information.appendChild(details);

      item.style.gridTemplateColumns = "20px 65px 1fr auto";

      item.appendChild(checkbox);
      item.appendChild(image);
      item.appendChild(information);
      item.appendChild(price);

      checkbox.addEventListener("change", function () {
        if (checkbox.checked) {
          selectedIds.add(product.id);
        } else {
          selectedIds.delete(product.id);
        }

        updateTotals();
      });

      itemsContainer.appendChild(item);
    });

    updateTotals();
  }

  function showMessage(headingText, messageText) {
    itemsContainer.replaceChildren();

    const wrapper = document.createElement("div");
    wrapper.className = "checkout-notice";

    const heading = document.createElement("h3");
    heading.textContent = headingText;

    const paragraph = document.createElement("p");
    paragraph.textContent = messageText;

    wrapper.appendChild(heading);
    wrapper.appendChild(paragraph);
    itemsContainer.appendChild(wrapper);

    form.hidden = true;
  }

  async function loadProducts() {
    bagIds = loadBag();

    if (bagCountElement) {
      bagCountElement.textContent = String(bagIds.length);
    }

    if (bagIds.length === 0) {
      showMessage(
        "Your bag is empty.",
        "Add products to your bag before checking out."
      );
      return;
    }

    if (!client) {
      showMessage(
        "Connection unavailable.",
        "We could not connect to the shop. Please refresh and try again."
      );
      return;
    }

    const { data, error } = await client
      .from("products")
      .select(
        "id, name, category, size, selling_price, image_path, status, quantity_available"
      )
      .in("id", bagIds)
      .eq("status", "published")
      .gt("quantity_available", 0);

    if (error) {
      console.error("Checkout product loading error:", error);

      showMessage(
        "Could not load your products.",
        "Please refresh the page or return to your shopping bag."
      );
      return;
    }

    products = data || [];

    if (products.length === 0) {
      showMessage(
        "No available products found.",
        "The products in your bag may have sold out. Please return to your bag."
      );
      return;
    }

    selectedIds = new Set(products.map(product => product.id));

    if (products.length < bagIds.length) {
      const notice = document.createElement("p");
      notice.className = "checkout-notice";
      notice.textContent =
        "Some items in your bag are no longer available and have been excluded from checkout.";

      itemsContainer.before(notice);
    }

    renderProducts();
  }

  function updateFulfilmentFields() {
    const selected = document.querySelector(
      'input[name="fulfilment"]:checked'
    );

    const method = selected ? selected.value : "";

    const isDelivery = method === "delivery";
    const isPickup = method === "pickup";

    deliveryFields.hidden = !isDelivery;
    pickupFields.hidden = !isPickup;

    deliveryCounty.required = isDelivery;
    deliveryTown.required = isDelivery;
    deliveryAddress.required = isDelivery;
    pickupArea.required = isPickup;
  }

  document
    .querySelectorAll('input[name="fulfilment"]')
    .forEach(function (option) {
      option.addEventListener("change", updateFulfilmentFields);
    });

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const order = updateTotals();

    if (order.count === 0) {
      alert("Please select at least one product for this order.");
      return;
    }

    const fulfilment = document.querySelector(
      'input[name="fulfilment"]:checked'
    );

    const payment = document.querySelector(
      'input[name="paymentMethod"]:checked'
    );

    const customerName = document
      .getElementById("customerName")
      .value.trim();

    const heading = document.createElement("h3");
    heading.textContent = "Checkout preview complete";

    const message = document.createElement("p");
    message.textContent =
      "Thank you, " + customerName +
      ". You selected " + order.count +
      " item(s), with an item total of " +
      formatPrice(order.subtotal) + ".";

    const details = document.createElement("p");
    details.textContent =
      "Fulfilment: " +
      (fulfilment.value === "delivery" ? "Delivery" : "Pickup") +
      ". Payment preference: " +
      (payment.value === "mpesa" ? "M-Pesa" : "Card") + ".";

    const notice = document.createElement("p");
    notice.textContent =
      "This is only a preview. No order has been submitted and no payment has been made. Your unselected products remain in your shopping bag.";

    feedback.replaceChildren(
      heading,
      message,
      details,
      notice
    );

    feedback.hidden = false;

    feedback.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  });

  if (currentYear) {
    currentYear.textContent = String(new Date().getFullYear());
  }

  updateFulfilmentFields();

  await loadProducts();
});
