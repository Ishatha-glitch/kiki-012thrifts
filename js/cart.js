
"use strict";

/*
  KIKI 012THRIFTS
  Shopping bag — reads and updates the customer's Supabase bag.
*/

document.addEventListener("DOMContentLoaded", async () => {
  const client = window.supabaseClient;
  const BAG_STORAGE_KEY = "kiki012_bag_v2";

  const elements = {
    items: document.getElementById("cartItems"),
    empty: document.getElementById("emptyCart"),
    summary: document.getElementById("cartSummary"),
    itemCount: document.getElementById("cartItemCount"),
    total: document.getElementById("cartTotal"),
    bagCount: document.getElementById("bagCount"),
    year: document.getElementById("currentYear")
  };

  let user = null;
  let bag = [];
  let products = [];

  function formatPrice(amount) {
    return "KSh " + Number(amount).toLocaleString("en-KE");
  }

  function updateBagCount() {
    if (elements.bagCount) {
      elements.bagCount.textContent = String(bag.length);
    }
  }

  function syncLocalBag() {
    try {
      localStorage.setItem(
        BAG_STORAGE_KEY,
        JSON.stringify(bag)
      );
    } catch (error) {
      console.warn("Could not synchronize browser bag:", error);
    }
  }

  function getProductImage(product) {
    if (!product.image_path) {
      return "https://placehold.co/600x750/f5f2eb/20231f?text=KIKI+012";
    }

    const { data } = client.storage
      .from("product-images")
      .getPublicUrl(product.image_path);

    return data.publicUrl;
  }

  function showMessage(message) {
    elements.items.replaceChildren();

    const notice = document.createElement("p");
    notice.textContent = message;
    notice.setAttribute("role", "status");

    elements.items.appendChild(notice);
    elements.empty.hidden = true;
    elements.summary.hidden = true;
  }

  function createCartItem(product) {
    const item = document.createElement("article");
    item.className = "cart-item";

    const image = document.createElement("img");
    image.src = getProductImage(product);
    image.alt = product.name;
    image.loading = "lazy";

    image.onerror = () => {
      image.src =
        "https://placehold.co/600x750/f5f2eb/20231f?text=KIKI+012";
    };

    const information = document.createElement("div");
    information.className = "cart-item-info";

    const name = document.createElement("h2");
    name.textContent = product.name;

    const category = document.createElement("p");
    category.textContent = product.category || "Fashion";

    const size = document.createElement("p");
    size.textContent = "Size: " + (product.size || "Not specified");

    const condition = document.createElement("p");
    condition.textContent =
      "Condition: " + (product.item_condition || "Not specified");

    const price = document.createElement("p");
    price.className = "cart-item-price";
    price.textContent = formatPrice(product.selling_price);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "remove-item";
    removeButton.textContent = "Remove";

    removeButton.addEventListener("click", () => {
      removeProduct(product.id, removeButton);
    });

    information.append(
      name,
      category,
      size,
      condition,
      price,
      removeButton
    );

    item.append(image, information);

    return item;
  }

  async function removeProduct(productId, button) {
    if (!user) return;

    button.disabled = true;
    button.textContent = "Removing...";

    const { error } = await client
      .from("customer_bag")
      .delete()
      .eq("user_id", user.id)
      .eq("product_id", productId);

    if (error) {
      console.error("Could not remove bag item:", error);
      button.disabled = false;
      button.textContent = "Remove";
      alert("We couldn't remove this item. Please try again.");
      return;
    }

    bag = bag.filter(id => id !== productId);
    products = products.filter(product => product.id !== productId);

    syncLocalBag();
    renderCart();
  }

  function renderCart() {
    elements.items.replaceChildren();
    updateBagCount();

    if (products.length === 0) {
      elements.empty.hidden = false;
      elements.summary.hidden = true;
      return;
    }

    let totalPrice = 0;

    products.forEach(product => {
      elements.items.appendChild(createCartItem(product));
      totalPrice += Number(product.selling_price);
    });

    elements.empty.hidden = true;
    elements.summary.hidden = false;

    elements.itemCount.textContent = String(products.length);
    elements.total.textContent = formatPrice(totalPrice);
  }

  async function loadCart() {
    if (!client) {
      showMessage("We couldn't connect to the shop. Please refresh.");
      return;
    }

    showMessage("Checking your account and loading your bag...");

    const { data: authData, error: authError } =
      await client.auth.getUser();

    if (authError) {
      console.error("Account check failed:", authError);
      showMessage("We couldn't verify your account. Please refresh.");
      return;
    }

    user = authData.user;

    if (!user) {
      bag = [];
      updateBagCount();
      showMessage(
        "Please sign in to view your saved shopping bag. Sign in or create an account."
      );

      const link = document.createElement("a");
      link.href = "account.html#signInForm";
      link.textContent = "Go to your account →";
      link.className = "button";

      elements.items.appendChild(link);
      return;
    }

    // Read this customer's bag from Supabase.
    const { data: bagRows, error: bagError } = await client
      .from("customer_bag")
      .select("product_id, quantity")
      .eq("user_id", user.id);

    if (bagError) {
      console.error("Could not load customer bag:", bagError);
      showMessage("We couldn't load your bag. Please try again.");
      return;
    }

    bag = (bagRows || []).map(row => row.product_id);
    syncLocalBag();
    updateBagCount();

    if (bag.length === 0) {
      products = [];
      renderCart();
      return;
    }

    const { data, error } = await client
      .from("products")
      .select(
        "id, name, category, size, item_condition, selling_price, image_path, status, quantity_available"
      )
      .in("id", bag)
      .eq("status", "published")
      .gt("quantity_available", 0);

    if (error) {
      console.error("Could not load bag products:", error);
      showMessage("We couldn't load your products. Please refresh.");
      return;
    }

    products = data || [];

    // Keep the original bag order.
    products.sort((a, b) => bag.indexOf(a.id) - bag.indexOf(b.id));

    renderCart();
  }

  if (elements.year) {
    elements.year.textContent = String(new Date().getFullYear());
  }

  await loadCart();
});
