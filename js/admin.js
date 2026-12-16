
"use strict";

/*
  KIKI 012THRIFTS — Admin Dashboard

  Products are saved directly to Supabase.
  Administrators can:
  - Save products as drafts.
  - Publish products immediately.
  - Edit existing products.
  - Change product publication status.
  - Delete products.
  - Upload product photos.
*/

document.addEventListener("DOMContentLoaded", async () => {

  // ========================================
  // 1. SUPABASE CONNECTION AND ADMIN SESSION
  // ========================================

  const client = window.supabaseClient;

  if (!client) {
    alert("Database connection unavailable. Please refresh.");
    return;
  }

  const { data: sessionData, error: sessionError } =
    await client.auth.getSession();

  if (sessionError || !sessionData.session) {
    alert("Your administrator session has expired. Please log in again.");
    window.location.href = "admin.html";
    return;
  }

  const adminUser = sessionData.session.user;

  // ========================================
  // 2. DASHBOARD NAVIGATION
  // ========================================

  const navLinks = document.querySelectorAll(".admin-nav a");
  
  // ========================================
  // MOBILE ADMIN NAVIGATION DRAWER
  // ========================================

  const adminLayout = document.querySelector(".admin-layout");
  const adminSidebar = document.getElementById("adminSidebar");
  const adminMenuToggle = document.getElementById("adminMenuToggle");

  function closeAdminMenu() {
    if (!adminLayout || !adminMenuToggle) return;

    adminLayout.classList.remove("nav-open");
    adminMenuToggle.setAttribute("aria-expanded", "false");
    adminMenuToggle.setAttribute("aria-label", "Open admin navigation");
    document.body.style.overflow = "";
  }

  function toggleAdminMenu() {
    if (!adminLayout || !adminMenuToggle || !adminSidebar) return;

    const isOpen = adminLayout.classList.toggle("nav-open");

    adminMenuToggle.setAttribute("aria-expanded", String(isOpen));
    adminMenuToggle.setAttribute(
      "aria-label",
      isOpen ? "Close admin navigation" : "Open admin navigation"
    );

    document.body.style.overflow = isOpen ? "hidden" : "";
  }

  if (adminMenuToggle && adminLayout && adminSidebar) {
    adminMenuToggle.addEventListener("click", toggleAdminMenu);

    navLinks.forEach(link => {
      link.addEventListener("click", closeAdminMenu);
    });

    adminLayout.addEventListener("click", event => {
      if (
        event.target === adminLayout &&
        adminLayout.classList.contains("nav-open")
      ) {
        closeAdminMenu();
      }
    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        closeAdminMenu();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 700) {
        closeAdminMenu();
      }
    });
  }

  const sections = document.querySelectorAll(
    ".admin-main .admin-section[id]"
  );

  function setActiveLink(id) {
    navLinks.forEach(link => {
      const active = link.getAttribute("href") === `#${id}`;

      link.classList.toggle("active", active);

      if (active) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  navLinks.forEach(link => {
    link.addEventListener("click", () => {
      setActiveLink(link.getAttribute("href").replace("#", ""));
    });
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

      if (visible.length) {
        setActiveLink(visible[0].target.id);
      }
    }, {
      rootMargin: "-15% 0px -65% 0px",
      threshold: [0, 0.1, 0.25, 0.5, 0.75, 1]
    });

    sections.forEach(section => observer.observe(section));
  }

  function activateHashSection() {
    const id = location.hash.replace("#", "");

    setActiveLink(
      id && document.getElementById(id) ? id : "overview"
    );
  }

  activateHashSection();
  window.addEventListener("hashchange", activateHashSection);

  // ========================================
  // 3. FIND PRODUCT MANAGEMENT SECTION
  // ========================================

  const productsSection = document.getElementById("products");

  if (!productsSection) {
    console.error("Products section was not found.");
    return;
  }

  const productPanel = productsSection.querySelector(".admin-panel");

  if (!productPanel) {
    console.error("Product management panel was not found.");
    return;
  }

  // ========================================
  // 4. PRODUCT MANAGEMENT INTERFACE
  // ========================================

  productPanel.innerHTML = `
    <div class="panel-heading">
      <h3 id="productFormHeading">Add a product</h3>
      <span>Live database management</span>
    </div>

    <div class="product-form-content">

      <div class="admin-notice product-notice">
        <strong>Choose how to save your product</strong>
        <p>
          Save as a private draft to publish later, or publish now
          to make the product available on the customer website
          once the storefront connection is complete.
        </p>
      </div>

      <form id="productForm">

        <div class="product-form-grid">

          <div class="product-field">
            <label for="draftName">Product name *</label>
            <input type="text" id="draftName" name="name"
              maxlength="160" required
              placeholder="e.g. Vintage Denim Jacket">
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
            <input type="number" id="draftPrice" name="price"
              min="0" step="1" required placeholder="1500">
          </div>

          <div class="product-field">
            <label for="draftCost">Purchase cost (KSh)</label>
            <input type="number" id="draftCost" name="cost"
              min="0" step="1" value="0">
          </div>

          <div class="product-field">
            <label for="draftSize">Size *</label>
            <input type="text" id="draftSize" name="size"
              maxlength="40" required
              placeholder="M, XL, Waist 32, Free Size">
          </div>

          <div class="product-field">
            <label for="draftCondition">Condition *</label>
            <select id="draftCondition" name="condition" required>
              <option value="">Choose condition</option>
              <option value="New">New</option>
              <option value="Second-hand">Second-hand</option>
            </select>
          </div>

          <div class="product-field">
            <label for="draftQuantity">Quantity received *</label>
            <input type="number" id="draftQuantity" name="quantity"
              min="1" step="1" value="1" required>
          </div>

          <div class="product-field">
            <label for="draftStatus">Publishing choice *</label>
            <select id="draftStatus" name="status" required>
              <option value="draft">Save as draft</option>
              <option value="published">Publish now</option>
            </select>
          </div>

          <div class="product-field product-field-full">

            <label for="draftImage">Product photo *</label>

            <div class="photo-upload-options">

              <label for="draftImage" class="photo-option-button">
                🖼️ Choose from device
              </label>

              <input type="file" id="draftImage"
                accept="image/*" hidden>

              <button type="button" id="takeProductPhoto"
                class="photo-option-button">
                📸 Take a photo
              </button>

              <input type="file" id="draftCamera"
                accept="image/*" capture="environment" hidden>

            </div>

            <small>
              Maximum original size: 8 MB.
              When editing, you can keep the existing photo.
            </small>

            <div id="imagePreviewArea"
              class="image-preview-area" hidden>

              <img id="imagePreview" alt="Product photo preview">

              <div class="image-preview-actions">
                <span id="imageFileName"></span>
                <button type="button" id="removeImageButton">
                  Remove selected photo
                </button>
              </div>

            </div>

          </div>

          <div class="product-field product-field-full">
            <label for="draftDescription">Product description *</label>
            <textarea id="draftDescription" name="description"
              rows="4" maxlength="1000" required
              placeholder="Describe the item, fit, style and visible details..."></textarea>
          </div>

        </div>

        <div class="product-form-actions">

          <button type="submit" id="saveProductButton"
            class="product-save-button">
            Save product
          </button>

          <button type="button" id="cancelEditButton"
            class="product-cancel-button" hidden>
            Cancel editing
          </button>

        </div>

        <p id="productFormFeedback"
          role="status" aria-live="polite"
          class="product-feedback"></p>

      </form>
    </div>

    <div class="panel-heading">
      <h3>Products in database</h3>
      <span id="productCount">Loading...</span>
    </div>

    <div id="productList" class="product-draft-list">
      <p>Loading products...</p>
    </div>
  `;

  // ========================================
  // 5. PRODUCT FORM STYLES
  // ========================================

  const style = document.createElement("style");

  style.textContent = `
    .product-form-content {
      padding: 22px;
    }

    .product-notice {
      margin: 0 0 22px;
    }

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

    .product-field small {
      color: #77796f;
      font-size: 10px;
    }

    .photo-upload-options {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 8px;
    }

    .photo-option-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 13px 18px;
      border: 1px solid #82952e;
      background: #20231f;
      color: white;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }

    .photo-option-button:hover {
      background: #82952e;
    }

    .image-preview-area {
      margin-top: 12px;
      padding: 12px;
      border: 1px solid #dedbd1;
      background: #f5f2eb;
    }

    .image-preview-area[hidden] {
      display: none;
    }

    .image-preview-area img {
      display: block;
      width: 180px;
      height: 190px;
      max-width: 100%;
      object-fit: cover;
    }

    .image-preview-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 10px;
      margin-top: 10px;
    }

    .image-preview-actions span {
      font-size: 10px;
      overflow-wrap: anywhere;
    }

    #removeImageButton {
      padding: 7px 10px;
      border: 1px solid #b84b40;
      background: transparent;
      color: #b84b40;
      font-size: 10px;
      cursor: pointer;
    }

    .product-form-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 22px;
    }

    .product-save-button,
    .product-cancel-button {
      padding: 13px 22px;
      border: none;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }

    .product-save-button {
      background: #20231f;
      color: #fffefa;
    }

    .product-save-button:hover {
      background: #82952e;
    }

    .product-save-button:disabled {
      opacity: .6;
      cursor: wait;
    }

    .product-cancel-button {
      background: #e8e4d9;
      color: #20231f;
    }

    .product-feedback {
      min-height: 18px;
      margin-top: 12px;
      font-size: 11px;
    }

    .product-draft-list {
      padding: 20px;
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

    .draft-product img,
    .draft-image-placeholder {
      width: 85px;
      height: 95px;
      object-fit: cover;
      background: #f5f2eb;
    }

    .draft-image-placeholder {
      display: grid;
      place-items: center;
      color: #77796f;
      font-size: 9px;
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

    .draft-product-actions {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .draft-edit-button,
    .draft-delete-button {
      padding: 8px 11px;
      background: transparent;
      font-size: 9px;
      cursor: pointer;
    }

    .draft-edit-button {
      border: 1px solid #82952e;
      color: #52651c;
    }

    .draft-delete-button {
      border: 1px solid #b84b40;
      color: #b84b40;
    }

    .draft-edit-button:hover {
      background: #eef1df;
    }

    .draft-delete-button:hover {
      background: #f5e1dd;
    }

    .product-status {
      display: inline-block;
      margin-top: 5px;
      padding: 4px 8px;
      background: #e8e4d9;
      font-size: 9px;
      font-weight: 700;
    }

    .product-status.published {
      background: #e4edda;
      color: #557b38;
    }

    .product-status.archived {
      background: #f5e1dd;
      color: #b84b40;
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

      .draft-product img,
      .draft-image-placeholder {
        width: 65px;
        height: 80px;
      }

      .draft-product-actions {
        grid-column: 2;
        flex-direction: row;
        flex-wrap: wrap;
      }
    }
  `;

  document.head.appendChild(style);

  // ========================================
  // 6. FORM ELEMENTS AND STATE
  // ========================================

  const form = document.getElementById("productForm");
  const list = document.getElementById("productList");
  const count = document.getElementById("productCount");
  const feedback = document.getElementById("productFormFeedback");

  const imageInput = document.getElementById("draftImage");
  const cameraInput = document.getElementById("draftCamera");
  const cameraButton = document.getElementById("takeProductPhoto");

  const previewArea = document.getElementById("imagePreviewArea");
  const previewImage = document.getElementById("imagePreview");
  const imageFileName = document.getElementById("imageFileName");
  const removeImageButton = document.getElementById("removeImageButton");

  const saveButton = document.getElementById("saveProductButton");
  const cancelButton = document.getElementById("cancelEditButton");
  const formHeading = document.getElementById("productFormHeading");

  let products = [];
  let editingProductId = null;
  let selectedImageBlob = null;
  let selectedImageName = "";
  let previewObjectUrl = null;

  cameraButton.addEventListener("click", () => {
    cameraInput.click();
  });

  function showFeedback(message, error = false) {
    feedback.textContent = message;
    feedback.style.color = error ? "#b84b40" : "#557b38";
  }

  // ========================================
  // 7. PHOTO PREVIEW AND COMPRESSION
  // ========================================

  function clearPreview() {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }

    selectedImageBlob = null;
    selectedImageName = "";

    imageInput.value = "";
    cameraInput.value = "";

    previewImage.removeAttribute("src");
    previewArea.hidden = true;
    imageFileName.textContent = "";
  }

  function displayPreview(blob, name) {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
    }

    previewObjectUrl = URL.createObjectURL(blob);
    previewImage.src = previewObjectUrl;
    imageFileName.textContent = name;
    previewArea.hidden = false;
  }

  function compressImage(file) {
    return new Promise((resolve, reject) => {
      const temporaryUrl = URL.createObjectURL(file);
      const image = new Image();

      image.onload = () => {
        URL.revokeObjectURL(temporaryUrl);

        const maxDimension = 1200;

        const scale = Math.min(
          1,
          maxDimension / Math.max(image.width, image.height)
        );

        const canvas = document.createElement("canvas");

        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));

        const context = canvas.getContext("2d");

        if (!context) {
          reject(new Error("Could not process this photo."));
          return;
        }

        context.drawImage(
          image,
          0,
          0,
          canvas.width,
          canvas.height
        );

        canvas.toBlob(blob => {
          if (!blob) {
            reject(new Error("Photo compression failed."));
            return;
          }

          resolve(blob);
        }, "image/jpeg", 0.78);
      };

      image.onerror = () => {
        URL.revokeObjectURL(temporaryUrl);
        reject(new Error("This image could not be opened."));
      };

      image.src = temporaryUrl;
    });
  }

  async function handlePhotoSelection(event) {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      event.target.value = "";
      showFeedback("Please select a valid image.", true);
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      event.target.value = "";
      showFeedback("Choose a photo smaller than 8 MB.", true);
      return;
    }

    try {
      selectedImageBlob = await compressImage(file);
      selectedImageName = file.name || "Camera photo";

      displayPreview(selectedImageBlob, selectedImageName);
      showFeedback("Photo selected successfully.");

    } catch (error) {
      event.target.value = "";
      selectedImageBlob = null;

      showFeedback(error.message, true);
    }
  }

  imageInput.addEventListener("change", handlePhotoSelection);
  cameraInput.addEventListener("change", handlePhotoSelection);

  removeImageButton.addEventListener("click", () => {
    clearPreview();
    showFeedback("Selected photo removed.");
  });

  // ========================================
  // 8. RESET FORM
  // ========================================

  function resetProductForm() {
    form.reset();
    clearPreview();

    editingProductId = null;

    formHeading.textContent = "Add a product";
    saveButton.textContent = "Save product";
    cancelButton.hidden = true;
  }

  cancelButton.addEventListener("click", () => {
    resetProductForm();
    showFeedback("Editing cancelled.");
  });

  // ========================================
  // 9. DATABASE PHOTO HELPERS
  // ========================================

  function getPublicImageUrl(path) {
    if (!path) return "";

    const { data } = client.storage
      .from("product-images")
      .getPublicUrl(path);

    return data.publicUrl;
  }

  async function uploadProductImage(productId, blob) {
    const imagePath =
      `${productId}/${Date.now()}-product.jpg`;

    const { error } = await client.storage
      .from("product-images")
      .upload(imagePath, blob, {
        contentType: "image/jpeg",
        upsert: false
      });

    if (error) throw error;

    return imagePath;
  }

  async function removeStoredImage(path) {
    if (!path) return;

    const { error } = await client.storage
      .from("product-images")
      .remove([path]);

    if (error) {
      console.warn("Could not remove old product photo:", error);
    }
  }

  // ========================================
  // 10. LOAD PRODUCTS FROM SUPABASE
  // ========================================

  async function loadProducts() {
    list.innerHTML = "<p>Loading products...</p>";

    const { data, error } = await client
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Could not load products:", error);

      list.innerHTML =
        "<p>Products could not be loaded. Please refresh.</p>";

      count.textContent = "Unavailable";
      showFeedback(error.message, true);
      return;
    }

    products = data || [];

    await renderProducts();
  }

  // ========================================
  // 11. DISPLAY DATABASE PRODUCTS
  // ========================================

  async function renderProducts() {
    list.innerHTML = "";

    count.textContent =
      `${products.length} product${products.length === 1 ? "" : "s"}`;

    if (!products.length) {
      const empty = document.createElement("p");
      empty.textContent = "No products in the database yet.";
      empty.style.color = "#77796f";
      list.appendChild(empty);
      return;
    }

    for (const product of products) {
      const card = document.createElement("article");
      card.className = "draft-product";

      const imageContainer = document.createElement("div");

      if (product.image_path) {
        const image = document.createElement("img");

        image.src = getPublicImageUrl(product.image_path);
        image.alt = product.name;
        image.loading = "lazy";

        image.addEventListener("error", () => {
          image.replaceWith(makePlaceholder());
        });

        imageContainer.appendChild(image);
      } else {
        imageContainer.appendChild(makePlaceholder());
      }

      function makePlaceholder() {
        const placeholder = document.createElement("div");
        placeholder.className = "draft-image-placeholder";
        placeholder.textContent = "No photo";
        return placeholder;
      }

      const details = document.createElement("div");

      const name = document.createElement("h4");
      name.textContent = product.name;

      const category = document.createElement("p");
      category.textContent = `Category: ${product.category}`;

      const price = document.createElement("p");
      price.textContent =
        `Selling price: KSh ${Number(product.selling_price).toLocaleString("en-KE")}`;

      const stock = document.createElement("p");
      stock.textContent =
        `Available quantity: ${product.quantity_available}`;

      const status = document.createElement("span");
      status.className = `product-status ${product.status}`;
      status.textContent = product.status.toUpperCase();

      details.append(name, category, price, stock, status);

      const actions = document.createElement("div");
      actions.className = "draft-product-actions";

      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.className = "draft-edit-button";
      editButton.textContent = "Edit product";

      editButton.addEventListener("click", () => {
        editProduct(product.id);
      });

      const statusButton = document.createElement("button");
      statusButton.type = "button";
      statusButton.className = "draft-edit-button";

      if (product.status === "published") {
        statusButton.textContent = "Unpublish";
      } else {
        statusButton.textContent = "Publish";
      }

      statusButton.disabled = product.status === "archived";

      statusButton.addEventListener("click", () => {
        changeProductStatus(
          product.id,
          product.status === "published" ? "draft" : "published"
        );
      });

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "draft-delete-button";
      deleteButton.textContent = "Delete product";

      deleteButton.addEventListener("click", () => {
        deleteProduct(product.id);
      });

      actions.append(editButton, statusButton, deleteButton);

      card.append(imageContainer, details, actions);
      list.appendChild(card);
    }
  }

  // ========================================
  // 12. EDIT DATABASE PRODUCT
  // ========================================

  async function editProduct(productId) {
    const product = products.find(item => item.id === productId);

    if (!product) {
      showFeedback("Product could not be found.", true);
      return;
    }

    resetProductForm();

    editingProductId = productId;

    form.elements.name.value = product.name || "";
    form.elements.category.value = product.category || "";
    form.elements.price.value = product.selling_price ?? "";
    form.elements.cost.value = product.purchase_cost ?? 0;
    form.elements.size.value = product.size || "";
    form.elements.condition.value = product.item_condition || "";
    form.elements.quantity.value = product.quantity_received ?? 1;
    form.elements.status.value = product.status || "draft";
    form.elements.description.value = product.description || "";

    formHeading.textContent = "Edit product";
    saveButton.textContent = "Save changes";
    cancelButton.hidden = false;

    if (product.image_path) {
      previewImage.src = getPublicImageUrl(product.image_path);
      imageFileName.textContent = "Existing product photo";
      previewArea.hidden = false;
    }

    showFeedback(`Editing "${product.name}".`);
    productPanel.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  // ========================================
  // 13. SAVE OR UPDATE DATABASE PRODUCT
  // ========================================

  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const isEditing = Boolean(editingProductId);

    const existingProduct = isEditing
      ? products.find(item => item.id === editingProductId)
      : null;

    if (isEditing && !existingProduct) {
      showFeedback("The product could not be found.", true);
      return;
    }

    if (!isEditing && !selectedImageBlob) {
      showFeedback("Please choose a product photo first.", true);
      return;
    }

    const data = new FormData(form);

    const price = Number(data.get("price"));
    const cost = Number(data.get("cost") || 0);
    const quantity = Number(data.get("quantity"));

    if (
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isFinite(cost) ||
      cost < 0 ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      showFeedback("Check the price, cost and quantity values.", true);
      return;
    }

    const productData = {
      name: String(data.get("name")).trim(),
      category: String(data.get("category")),
      selling_price: price,
      purchase_cost: cost,
      size: String(data.get("size")).trim(),
      item_condition: String(data.get("condition")),
      quantity_received: quantity,
      quantity_available: quantity,
      description: String(data.get("description")).trim(),
      status: String(data.get("status"))
    };

    saveButton.disabled = true;
    saveButton.textContent = isEditing ? "Updating..." : "Saving...";

    let insertedId = null;
    let uploadedPath = null;

    try {
      if (isEditing) {
        // Update the existing database product.
        const { error } = await client
          .from("products")
          .update(productData)
          .eq("id", editingProductId);

        if (error) throw error;

        // Upload a replacement photo only if selected.
        if (selectedImageBlob) {
          uploadedPath = await uploadProductImage(
            editingProductId,
            selectedImageBlob
          );

          const oldPath = existingProduct.image_path;

          const { error: imageUpdateError } = await client
            .from("products")
            .update({ image_path: uploadedPath })
            .eq("id", editingProductId);

          if (imageUpdateError) {
            await removeStoredImage(uploadedPath);
            uploadedPath = null;
            throw imageUpdateError;
          }

          await removeStoredImage(oldPath);
        }

        showFeedback(
          `"${productData.name}" updated successfully in the database.`
        );

      } else {
        // Insert a new database product.
        const { data: newProduct, error } = await client
          .from("products")
          .insert({
            ...productData,
            created_by: adminUser.id
          })
          .select("id")
          .single();

        if (error) throw error;

        insertedId = newProduct.id;

        // Upload the product photo.
        uploadedPath = await uploadProductImage(
          insertedId,
          selectedImageBlob
        );

        // Link the uploaded photo to the product.
        const { error: imageUpdateError } = await client
          .from("products")
          .update({ image_path: uploadedPath })
          .eq("id", insertedId);

        if (imageUpdateError) throw imageUpdateError;

        showFeedback(
          productData.status === "published"
            ? `"${productData.name}" saved and marked as published.`
            : `"${productData.name}" saved successfully as a database draft.`
        );
      }

      resetProductForm();
      await loadProducts();

    } catch (error) {
      console.error("Product save failed:", error);

      // Clean up a newly created incomplete record.
      if (!isEditing && insertedId) {
        if (uploadedPath) {
          await removeStoredImage(uploadedPath);
        }

        await client
          .from("products")
          .delete()
          .eq("id", insertedId);
      }

      showFeedback(
        error.message || "The product could not be saved.",
        true
      );

    } finally {
      saveButton.disabled = false;
      saveButton.textContent = editingProductId
        ? "Save changes"
        : "Save product";
    }
  });

  // ========================================
  // 14. PUBLISH OR UNPUBLISH PRODUCT
  // ========================================

  async function changeProductStatus(productId, newStatus) {
    const product = products.find(item => item.id === productId);

    if (!product) return;

    const action = newStatus === "published"
      ? "publish"
      : "unpublish";

    if (!confirm(`${action.toUpperCase()} "${product.name}"?`)) {
      return;
    }

    const { error } = await client
      .from("products")
      .update({ status: newStatus })
      .eq("id", productId);

    if (error) {
      console.error("Status update failed:", error);
      showFeedback(error.message, true);
      return;
    }

    showFeedback(
      newStatus === "published"
        ? `"${product.name}" is now published.`
        : `"${product.name}" has been moved back to drafts.`
    );

    await loadProducts();
  }

  // ========================================
  // 15. DELETE DATABASE PRODUCT
  // ========================================

  async function deleteProduct(productId) {
    const product = products.find(item => item.id === productId);

    if (!product) return;

    if (!confirm(
      `Permanently delete "${product.name}" and its database record?`
    )) {
      return;
    }

    const { error } = await client
      .from("products")
      .delete()
      .eq("id", productId);

    if (error) {
      console.error("Product deletion failed:", error);
      showFeedback(error.message, true);
      return;
    }

    await removeStoredImage(product.image_path);

    if (editingProductId === productId) {
      resetProductForm();
    }

    showFeedback(`"${product.name}" deleted from the database.`);
    await loadProducts();
  }

  // ========================================
  // 16. START DASHBOARD
  // ========================================

  await loadProducts();

  console.log(
    "KIKI 012THRIFTS Admin Dashboard loaded. Database product management is enabled."
  );

});
