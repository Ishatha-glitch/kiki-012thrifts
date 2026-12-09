
"use strict";

/*
  KIKI 012THRIFTS
  ADMIN DASHBOARD

  Product records created here are local browser drafts.
  They are NOT yet published to the customer website.
*/

document.addEventListener("DOMContentLoaded", () => {

  // ========================================
  // 1. DASHBOARD NAVIGATION
  // ========================================

  const navLinks = document.querySelectorAll(".admin-nav a");

  const sections = document.querySelectorAll(
    ".admin-main .admin-section[id]"
  );

  function setActiveLink(sectionId) {
    navLinks.forEach((link) => {
      const isActive =
        link.getAttribute("href") === `#${sectionId}`;

      link.classList.toggle("active", isActive);

      if (isActive) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const sectionId = link.getAttribute("href").replace("#", "");
      setActiveLink(sectionId);
    });
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visibleSections = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) =>
              b.intersectionRatio - a.intersectionRatio
          );

        if (visibleSections.length > 0) {
          setActiveLink(visibleSections[0].target.id);
        }
      },
      {
        root: null,
        rootMargin: "-15% 0px -65% 0px",
        threshold: [0, 0.1, 0.25, 0.5, 0.75, 1],
      }
    );

    sections.forEach((section) => observer.observe(section));
  }

  function activateHashSection() {
    const sectionId = window.location.hash.replace("#", "");

    if (sectionId && document.getElementById(sectionId)) {
      setActiveLink(sectionId);
    } else {
      setActiveLink("overview");
    }
  }

  activateHashSection();

  window.addEventListener("hashchange", activateHashSection);


  // ========================================
  // 2. PRODUCT DRAFT STORAGE
  // ========================================

  const DRAFT_STORAGE_KEY = "kiki012_admin_product_drafts_v1";

  function loadDrafts() {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);

      if (!saved) {
        return [];
      }

      const parsed = JSON.parse(saved);

      return Array.isArray(parsed) ? parsed : [];

    } catch (error) {
      console.warn("Could not load product drafts.", error);
      return [];
    }
  }

  let productDrafts = loadDrafts();

  function saveDrafts() {
    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify(productDrafts)
      );

      return true;

    } catch (error) {
      console.error("Could not save product drafts.", error);
      return false;
    }
  }


  // ========================================
  // 3. FIND THE PRODUCT MANAGEMENT SECTION
  // ========================================

  const productsSection = document.getElementById("products");

  if (!productsSection) {
    console.warn("Product management section was not found.");
    return;
  }

  const productPanel = productsSection.querySelector(".admin-panel");

  if (!productPanel) {
    console.warn("Product management panel was not found.");
    return;
  }

  // Replace the original placeholder with the product form.
  productPanel.innerHTML = `
    <div class="panel-heading">
      <h3>Add a product</h3>
      <span>Local draft mode</span>
    </div>

    <div style="padding: 22px;">

      <div class="admin-notice" style="margin-top: 0; margin-bottom: 22px;">
        <strong>Draft mode — not published</strong>
        <p>
          Products created here are saved only in this browser.
          They will not appear in the customer shop until we connect
          the shared database and publishing system.
        </p>
      </div>

      <form id="productDraftForm">

        <div class="product-form-grid">

          <div class="product-field">
            <label for="draftName">Product name *</label>
            <input
              type="text"
              id="draftName"
              name="name"
              placeholder="e.g. Vintage Denim Jacket"
              maxlength="100"
              required
            >
          </div>

          <div class="product-field">
            <label for="draftCategory">Category *</label>
            <select id="draftCategory" name="category" required>
              <option value="">Choose category</option>
              <option value="tops">Tops</option>
              <option value="bottoms">Bottoms</option>
              <option value="outerwear">Outerwear</option>
              <option value="accessories">Accessories</option>
              <option value="shoes">Shoes</option>
              <option value="dresses">Dresses</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div class="product-field">
            <label for="draftPrice">Selling price (KSh) *</label>
            <input
              type="number"
              id="draftPrice"
              name="price"
              min="1"
              step="1"
              placeholder="1500"
              required
            >
          </div>

          <div class="product-field">
            <label for="draftCost">Purchase cost (KSh)</label>
            <input
              type="number"
              id="draftCost"
              name="cost"
              min="0"
              step="1"
              placeholder="800"
            >
          </div>

          <div class="product-field">
            <label for="draftSize">Size *</label>
            <input
              type="text"
              id="draftSize"
              name="size"
              maxlength="40"
              placeholder="e.g. M, XL, Waist 32, Free Size"
              required
            >
          </div>

          <div class="product-field">
            <label for="draftCondition">Condition *</label>
            <select id="draftCondition" name="condition" required>
              <option value="">Choose condition</option>
              <option value="New with tags">New with tags</option>
              <option value="New without tags">New without tags</option>
              <option value="Excellent">Excellent</option>
              <option value="Very good">Very good</option>
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
            </select>
          </div>

          <div class="product-field">
            <label for="draftQuantity">Quantity received *</label>
            <input
              type="number"
              id="draftQuantity"
              name="quantity"
              min="1"
              step="1"
              value="1"
              required
            >
          </div>

          <div class="product-field">
            <label for="draftImage">Product image URL *</label>
            <input
              type="url"
              id="draftImage"
              name="image"
              placeholder="https://example.com/image.jpg"
              required
            >
            <small>For now, use an image URL. Image uploads come later.</small>
          </div>

          <div class="product-field product-field-full">
            <label for="draftDescription">Product description *</label>
            <textarea
              id="draftDescription"
              name="description"
              rows="4"
              maxlength="1000"
              placeholder="Describe the item, fit, style and any visible details..."
              required
            ></textarea>
          </div>

        </div>

        <button type="submit" class="product-save-button">
          Save product draft
        </button>

        <p
          id="productFormFeedback"
          role="status"
          aria-live="polite"
          style="margin-top: 12px;"
        ></p>

      </form>

    </div>

    <div class="panel-heading">
      <h3>Saved product drafts</h3>
      <span id="draftCount">0 drafts</span>
    </div>

    <div id="productDraftList" style="padding: 20px;">
      <p>No product drafts saved yet.</p>
    </div>
  `;


  // ========================================
  // 4. PRODUCT FORM STYLING
  // ========================================

  const productStyle = document.createElement("style");

  productStyle.textContent = `
    .product-form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 18px;
    }

    .product-field {
      display: flex;
      flex-direction: column;
      gap: 7px;
      min-width: 0;
    }

    .product-field-full {
      grid-column: 1 / -1;
    }

    .product-field label {
      font-size: 11px;
      font-weight: 700;
    }

    .product-field input,
    .product-field select,
    .product-field textarea {
      width: 100%;
      padding: 12px;
      border: 1px solid #dedbd1;
      border-radius: 3px;
      background: #fffefa;
      color: #20231f;
      font-size: 12px;
    }

    .product-field input:focus,
    .product-field select:focus,
    .product-field textarea:focus {
      outline: 2px solid #82952e;
      outline-offset: 1px;
    }

    .product-field small {
      color: #77796f;
      font-size: 9px;
    }

    .product-save-button {
      margin-top: 22px;
      padding: 13px 22px;
      border: none;
      background: #20231f;
      color: #fffefa;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }

    .product-save-button:hover {
      background: #82952e;
    }

    .draft-product {
      display: grid;
      grid-template-columns: 85px minmax(0, 1fr) auto;
      gap: 15px;
      align-items: center;
      padding: 15px 0;
      border-bottom: 1px solid #dedbd1;
    }

    .draft-product:last-child {
      border-bottom: none;
    }

    .draft-product img {
      width: 85px;
      height: 95px;
      object-fit: cover;
      background: #f5f2eb;
    }

    .draft-product h4 {
      margin-bottom: 5px;
      font-size: 12px;
    }

    .draft-product p {
      margin: 3px 0;
      color: #77796f;
      font-size: 10px;
    }

    .draft-delete-button {
      padding: 8px 11px;
      border: 1px solid #b84b40;
      background: transparent;
      color: #b84b40;
      font-size: 9px;
      cursor: pointer;
    }

    .draft-delete-button:hover {
      background: #f5e1dd;
    }

    @media (max-width: 600px) {
      .product-form-grid {
        grid-template-columns: 1fr;
      }

      .product-field-full {
        grid-column: auto;
      }

      .draft-product {
        grid-template-columns: 65px minmax(0, 1fr);
      }

      .draft-product img {
        width: 65px;
        height: 80px;
      }

      .draft-delete-button {
        grid-column: 2;
        width: fit-content;
      }
    }
  `;

  document.head.appendChild(productStyle);


  // ========================================
  // 5. CONNECT FORM ELEMENTS
  // ========================================

  const productForm = document.getElementById("productDraftForm");
  const productDraftList = document.getElementById("productDraftList");
  const draftCount = document.getElementById("draftCount");
  const feedback = document.getElementById("productFormFeedback");


  // ========================================
  // 6. DISPLAY SAVED DRAFTS
  // ========================================

  function renderDrafts() {

    productDraftList.innerHTML = "";

    draftCount.textContent =
      `${productDrafts.length} draft${productDrafts.length === 1 ? "" : "s"}`;

    if (productDrafts.length === 0) {

      const emptyMessage = document.createElement("p");

      emptyMessage.textContent =
        "No product drafts saved yet. Use the form above to create your first draft.";

      emptyMessage.style.color = "#77796f";
      emptyMessage.style.fontSize = "11px";

      productDraftList.appendChild(emptyMessage);

      return;
    }

    productDrafts.forEach((product) => {

      const card = document.createElement("article");
      card.className = "draft-product";

      const image = document.createElement("img");
      image.src = product.image;
      image.alt = product.name;
      image.loading = "lazy";

      image.addEventListener("error", () => {
        image.removeAttribute("src");
        image.alt = "Image could not be loaded";
      });

      const details = document.createElement("div");

      const name = document.createElement("h4");
      name.textContent = product.name;

      const category = document.createElement("p");
      category.textContent =
        `Category: ${product.category}`;

      const price = document.createElement("p");
      price.textContent =
        `Selling price: KSh ${Number(product.price).toLocaleString("en-KE")}`;

      const stock = document.createElement("p");
      stock.textContent =
        `Quantity received: ${product.quantity}`;

      const status = document.createElement("p");
      status.textContent = "Status: Local draft — not published";

      details.append(name, category, price, stock, status);

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "draft-delete-button";
      deleteButton.textContent = "Delete draft";

      deleteButton.addEventListener("click", () => {
        deleteDraft(product.id);
      });

      card.append(image, details, deleteButton);

      productDraftList.appendChild(card);

    });
  }


  // ========================================
  // 7. SAVE A NEW PRODUCT DRAFT
  // ========================================

  productForm.addEventListener("submit", (event) => {

    event.preventDefault();

    if (!productForm.checkValidity()) {
      productForm.reportValidity();
      return;
    }

    const formData = new FormData(productForm);

    const imageUrl = String(formData.get("image")).trim();

    // Only accept secure web image URLs.
    try {
      const parsedUrl = new URL(imageUrl);

      if (parsedUrl.protocol !== "https:") {
        feedback.textContent =
          "Please use an image URL beginning with https://";

        feedback.style.color = "#b84b40";
        return;
      }

    } catch (error) {

      feedback.textContent = "Please enter a valid image URL.";
      feedback.style.color = "#b84b40";
      return;

    }

    const quantity = Number(formData.get("quantity"));
    const price = Number(formData.get("price"));
    const cost = Number(formData.get("cost") || 0);

    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      !Number.isFinite(price) ||
      price < 1 ||
      !Number.isFinite(cost) ||
      cost < 0
    ) {
      feedback.textContent =
        "Check the price, purchase cost and quantity values.";

      feedback.style.color = "#b84b40";
      return;
    }

    const newProduct = {
      id: `draft-${Date.now()}`,
      name: String(formData.get("name")).trim(),
      category: String(formData.get("category")),
      price,
      cost,
      size: String(formData.get("size")).trim(),
      condition: String(formData.get("condition")),
      quantity,
      description: String(formData.get("description")).trim(),
      image: imageUrl,
      status: "draft",
      createdAt: new Date().toISOString()
    };

    productDrafts.unshift(newProduct);

    if (!saveDrafts()) {

      productDrafts.shift();

      feedback.textContent =
        "Could not save this draft. Check your browser storage.";

      feedback.style.color = "#b84b40";
      return;
    }

    productForm.reset();

    renderDrafts();

    feedback.textContent =
      "Product draft saved successfully in this browser. It has not been published.";

    feedback.style.color = "#557b38";

  });


  // ========================================
  // 8. DELETE A PRODUCT DRAFT
  // ========================================

  function deleteDraft(productId) {

    const originalDrafts = [...productDrafts];

    productDrafts = productDrafts.filter(
      (product) => product.id !== productId
    );

    if (!saveDrafts()) {

      productDrafts = originalDrafts;

      alert("The draft could not be deleted. Please try again.");

      return;
    }

    renderDrafts();
  }


  // ========================================
  // 9. INITIALISE PRODUCT MANAGEMENT
  // ========================================

  renderDrafts();

  console.log(
    "KIKI 012THRIFTS Admin Dashboard loaded. Product drafts are stored locally."
  );

});
