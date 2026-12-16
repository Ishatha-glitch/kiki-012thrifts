
"use strict";

/*
  KIKI 012THRIFTS
  Database-connected product details page.
*/

document.addEventListener("DOMContentLoaded", async () => {
  const client = window.supabaseClient;

  const BAG_STORAGE_KEY = "kiki012_bag_v2";

  const elements = {
    image: document.getElementById("detailImage"),
    category: document.getElementById("detailCategory"),
    name: document.getElementById("detailName"),
    price: document.getElementById("detailPrice"),
    condition: document.getElementById("detailCondition"),
    description: document.getElementById("detailDescription"),
    size: document.getElementById("detailSize"),
    categoryName: document.getElementById("detailCategoryName"),
    availability: document.getElementById("detailAvailability"),
    breadcrumb: document.getElementById("breadcrumbName"),
    addButton: document.getElementById("detailAddButton"),
    bagCount: document.getElementById("bagCount"),
    year: document.getElementById("currentYear"),
    message: document.getElementById("productPageMessage"),
    details: document.getElementById("productDetails")
  };

  const productId = new URLSearchParams(window.location.search).get("id");

  let selectedProduct = null;

  function loadBag() {
    try {
      const saved = JSON.parse(
        localStorage.getItem(BAG_STORAGE_KEY) || "[]"
      );

      return Array.isArray(saved) ? saved : [];
    } catch (error) {
      console.warn("Could not read shopping bag:", error);
      return [];
    }
  }

  function saveBag(bag) {
    localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bag));
  }

  function updateBagCount() {
    if (elements.bagCount) {
      elements.bagCount.textContent = String(loadBag().length);
    }
  }

  function formatPrice(amount) {
    return "KSh " + Number(amount).toLocaleString("en-KE");
  }

  function showError(message) {
    elements.name.textContent = "Product unavailable";

    if (elements.message) {
      elements.message.textContent = message;
    }

    if (elements.addButton) {
      elements.addButton.textContent = "Unavailable";
      elements.addButton.disabled = true;
    }

    if (elements.image) {
      elements.image.hidden = true;
    }

    if (elements.availability) {
      elements.availability.textContent = "Unavailable";
    }
  }

  function updateAddButton() {
    const bag = loadBag();
    const alreadyAdded = bag.includes(selectedProduct.id);

    if (alreadyAdded) {
      elements.addButton.textContent = "In your bag ✓";
      elements.addButton.disabled = true;
      elements.availability.textContent = "In your bag";
    } else {
      elements.addButton.textContent = "Add to bag";
      elements.addButton.disabled = false;

      const quantity = Number(selectedProduct.quantity_available);

      elements.availability.textContent =
        quantity === 1 ? "Last one available" : quantity + " available";
    }
  }

  function displayProduct(product) {
    const { data: imageData } = client.storage
      .from("product-images")
      .getPublicUrl(product.image_path || "");

    const imageUrl = product.image_path
      ? imageData.publicUrl
      : "https://placehold.co/600x750/f5f2eb/20231f?text=KIKI+012";

    elements.image.src = imageUrl;
    elements.image.alt = product.name;

    elements.image.onerror = () => {
      elements.image.src =
        "https://placehold.co/600x750/f5f2eb/20231f?text=KIKI+012";
    };

    elements.category.textContent =
      String(product.category || "Fashion").toUpperCase();

    elements.name.textContent = product.name;
    elements.price.textContent = formatPrice(product.selling_price);

    elements.condition.textContent =
      "Condition: " + (product.item_condition || "Not specified");

    elements.description.textContent =
      product.description || "No description has been added yet.";

    elements.size.textContent = product.size || "Not specified";

    elements.categoryName.textContent =
      product.category || "Fashion";

    elements.breadcrumb.textContent = product.name;

    document.title = product.name + " | KIKI 012THRIFTS";

    updateAddButton();
  }

  async function loadProduct() {
    if (!client) {
      showError("The shop could not connect. Please refresh the page.");
      return;
    }

    if (!productId) {
      showError("No product was selected. Please return to the shop.");
      return;
    }

    const { data, error } = await client
      .from("products")
      .select(
        "id, name, description, category, size, item_condition, selling_price, quantity_available, image_path, status"
      )
      .eq("id", productId)
      .eq("status", "published")
      .gt("quantity_available", 0)
      .maybeSingle();

    if (error) {
      console.error("Product loading error:", error);
      showError("We couldn't load this product. Please try again.");
      return;
    }

    if (!data) {
      showError("This product is no longer available.");
      return;
    }

    selectedProduct = data;
    displayProduct(data);
  }

  elements.addButton.addEventListener("click", () => {
    if (!selectedProduct) return;

    const bag = loadBag();

    if (bag.includes(selectedProduct.id)) {
      updateAddButton();
      return;
    }

    bag.push(selectedProduct.id);

    try {
      saveBag(bag);
      updateBagCount();
      updateAddButton();
      elements.addButton.textContent = "Added to bag ✓";
    } catch (error) {
      console.error("Could not save shopping bag:", error);
      alert("We couldn't update your bag. Please try again.");
    }
  });

  if (elements.year) {
    elements.year.textContent = String(new Date().getFullYear());
  }

  updateBagCount();
  await loadProduct();
});
