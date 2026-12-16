
"use strict";

// KIKI 012THRIFTS — Delivery Management

document.addEventListener("DOMContentLoaded", async () => {
  const client = window.supabaseClient;

  const centresList = document.getElementById("dispatchCentresList");
  const zonesList = document.getElementById("deliveryZonesList");
  const centreForm = document.getElementById("dispatchCentreForm");
  const zoneForm = document.getElementById("deliveryZoneForm");
  const centreSelect = document.getElementById("deliveryCentreSelect");
  const message = document.getElementById("deliveryManagementMessage");

  // Do nothing on pages without this section.
  if (!centresList || !zonesList || !centreForm || !zoneForm) return;

  if (!client) {
    message.textContent = "Database connection unavailable. Refresh the page.";
    return;
  }

  let centres = [];
  let zones = [];

  function showMessage(text, isError = false) {
  const friendlyMessages = {
    "An active delivery zone must belong to an active dispatch centre.":
      "This dispatch centre is inactive. Activate it before assigning an active delivery zone.",

    "Deactivate or reassign this centre's active delivery zones before deactivating the centre.":
      "This centre still has active delivery zones. Deactivate or reassign those zones first."
  };

  message.textContent = friendlyMessages[text] || text;
  message.style.color = isError ? "#b84b40" : "#557b38";
}

  function makeButton(label, action, id, className = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.dataset.action = action;
    button.dataset.id = id;
    button.className = className;
    return button;
  }

  function makeText(tag, text, className = "") {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function formatFee(value) {
    return `KSh ${Number(value).toLocaleString("en-KE")}`;
  }

  // Verify that the current session belongs to an administrator.
  async function verifyAdmin() {
    const { data: sessionData, error: sessionError } =
      await client.auth.getSession();

    if (sessionError || !sessionData.session) {
      throw new Error("Your session has expired. Please sign in again.");
    }

    const user = sessionData.session.user;

    const { data, error } = await client
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !data) {
      throw new Error("Administrator permission could not be verified.");
    }
  }

  // Load dispatch centres and delivery zones.
  async function loadDeliverySettings() {
    centresList.textContent = "Loading dispatch centres...";
    zonesList.textContent = "Loading delivery zones...";

    const [centreResult, zoneResult] = await Promise.all([
      client
        .from("dispatch_centres")
        .select("*")
        .order("created_at", { ascending: true }),

      client
        .from("delivery_zones")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true })
    ]);

    if (centreResult.error) throw centreResult.error;
    if (zoneResult.error) throw zoneResult.error;

    centres = centreResult.data || [];
    zones = zoneResult.data || [];

    renderCentres();
    renderZones();
    renderCentreOptions();
  }

  // Display dispatch centres.
  function renderCentres() {
    centresList.replaceChildren();

    if (!centres.length) {
      centresList.appendChild(
        makeText("p", "No dispatch centres have been added yet.")
      );
      return;
    }

    centres.forEach(centre => {
      const card = document.createElement("article");
      card.className = "delivery-management-card";

      const details = document.createElement("div");
      details.append(
        makeText("h4", centre.name),
        makeText("p", `Area: ${centre.area}`),
        makeText("p", `Location: ${centre.city}, ${centre.country}`),
        makeText(
          "span",
          centre.is_active ? "ACTIVE" : "INACTIVE",
          centre.is_active ? "product-status published" : "product-status archived"
        )
      );

      const actions = document.createElement("div");
      actions.className = "delivery-management-actions";

      actions.append(
        makeButton("Edit centre", "edit-centre", centre.id, "draft-edit-button"),
        makeButton(
          centre.is_active ? "Deactivate" : "Activate",
          "toggle-centre",
          centre.id,
          "draft-edit-button"
        )
      );

      card.append(details, actions);
      centresList.appendChild(card);
    });
  }

  // Display delivery zones.
  function renderZones() {
    zonesList.replaceChildren();

    if (!zones.length) {
      zonesList.appendChild(
        makeText("p", "No delivery zones have been added yet.")
      );
      return;
    }

    zones.forEach(zone => {
      const centre = centres.find(
        item => item.id === zone.dispatch_centre_id
      );

      const card = document.createElement("article");
      card.className = "delivery-management-card";

      const details = document.createElement("div");

      details.append(
        makeText("h4", zone.name),
        makeText("p", `Areas: ${(zone.areas || []).join(", ")}`),
        makeText("p", `Delivery fee: ${formatFee(zone.delivery_fee)}`),
        makeText(
          "p",
          `Dispatch centre: ${centre ? centre.name : "Centre unavailable"}`
        ),
        makeText(
          "span",
          zone.is_active ? "ACTIVE" : "INACTIVE",
          zone.is_active ? "product-status published" : "product-status archived"
        )
      );

      const actions = document.createElement("div");
      actions.className = "delivery-management-actions";

      actions.append(
        makeButton("Edit zone", "edit-zone", zone.id, "draft-edit-button"),
        makeButton(
          zone.is_active ? "Deactivate" : "Activate",
          "toggle-zone",
          zone.id,
          "draft-edit-button"
        )
      );

      card.append(details, actions);
      zonesList.appendChild(card);
    });
  }

  // Populate the dispatch-centre selector.
  function renderCentreOptions() {
    centreSelect.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Choose a dispatch centre";
    centreSelect.appendChild(placeholder);

    centres
      .filter(centre => centre.is_active)
      .forEach(centre => {
        const option = document.createElement("option");
        option.value = centre.id;
        option.textContent = `${centre.name} — ${centre.area}`;
        centreSelect.appendChild(option);
      });
  }

  // Add a dispatch centre.
  centreForm.addEventListener("submit", async event => {
    event.preventDefault();

    const data = new FormData(centreForm);
    const name = String(data.get("name") || "").trim();
    const area = String(data.get("area") || "").trim();

    if (!name || !area) {
      showMessage("Enter the centre name and area.", true);
      return;
    }

    const button = centreForm.querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = "Adding centre...";

    try {
      const { error } = await client
        .from("dispatch_centres")
        .insert({
          name,
          area,
          city: "Nairobi",
          country: "Kenya"
        });

      if (error) throw error;

      centreForm.reset();
      await loadDeliverySettings();
      showMessage(`${name} has been added successfully.`);

    } catch (error) {
      console.error("Dispatch centre creation failed:", error);
      showMessage(error.message || "Could not add the dispatch centre.", true);

    } finally {
      button.disabled = false;
      button.textContent = "Add dispatch centre";
    }
  });

  // Add a delivery zone.
  zoneForm.addEventListener("submit", async event => {
    event.preventDefault();

    const data = new FormData(zoneForm);
    const name = String(data.get("name") || "").trim();
    const areas = String(data.get("areas") || "")
      .split(",")
      .map(area => area.trim())
      .filter(Boolean);

    const fee = Number(data.get("delivery_fee"));
    const centreId = String(data.get("dispatch_centre_id") || "");

    if (!name || !areas.length || !centreId) {
      showMessage("Complete all delivery zone fields.", true);
      return;
    }

    if (!Number.isFinite(fee) || fee < 0) {
      showMessage("Enter a valid delivery fee.", true);
      return;
    }

    const button = zoneForm.querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = "Adding zone...";

    try {
      const { error } = await client
        .from("delivery_zones")
        .insert({
          name,
          description: areas.join(", "),
          areas,
          delivery_fee: fee,
          currency: "KES",
          dispatch_centre_id: centreId,
          is_active: true,
          sort_order: zones.length + 1
        });

      if (error) throw error;

      zoneForm.reset();
      await loadDeliverySettings();
      showMessage(`${name} has been added successfully.`);

    } catch (error) {
      console.error("Delivery zone creation failed:", error);
      showMessage(error.message || "Could not add the delivery zone.", true);

    } finally {
      button.disabled = false;
      button.textContent = "Add delivery zone";
    }
  });

  // Handle edit and activation buttons.
  document.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const { action, id } = button.dataset;

    try {
      button.disabled = true;

      if (action === "edit-centre") {
        const centre = centres.find(item => item.id === id);
        if (!centre) return;

        const name = prompt("Dispatch centre name:", centre.name);
        if (name === null) return;

        const area = prompt("Centre area:", centre.area);
        if (area === null) return;

        if (!name.trim() || !area.trim()) {
          showMessage("Centre name and area cannot be empty.", true);
          return;
        }

        const { error } = await client
          .from("dispatch_centres")
          .update({
            name: name.trim(),
            area: area.trim(),
            updated_at: new Date().toISOString()
          })
          .eq("id", id);

        if (error) throw error;

        await loadDeliverySettings();
        showMessage("Dispatch centre updated successfully.");
      }

      if (action === "toggle-centre") {
        const centre = centres.find(item => item.id === id);
        if (!centre) return;

        const nextStatus = !centre.is_active;

        if (!confirm(
          `${nextStatus ? "Activate" : "Deactivate"} ${centre.name}?`
        )) return;

        const { error } = await client
          .from("dispatch_centres")
          .update({
            is_active: nextStatus,
            updated_at: new Date().toISOString()
          })
          .eq("id", id);

        if (error) throw error;

        await loadDeliverySettings();
        showMessage(
          nextStatus ? "Dispatch centre activated." : "Dispatch centre deactivated."
        );
      }

      if (action === "edit-zone") {
        const zone = zones.find(item => item.id === id);
        if (!zone) return;

        const name = prompt("Delivery zone name:", zone.name);
        if (name === null) return;

        const areas = prompt(
          "Areas covered (separate with commas):",
          (zone.areas || []).join(", ")
        );
        if (areas === null) return;

        const feeInput = prompt(
          "Delivery fee in KES:",
          String(zone.delivery_fee)
        );
        if (feeInput === null) return;

        const fee = Number(feeInput);
        const areaList = areas
          .split(",")
          .map(area => area.trim())
          .filter(Boolean);

        if (
          !name.trim() ||
          !areaList.length ||
          !Number.isFinite(fee) ||
          fee < 0
        ) {
          showMessage("Check the zone name, areas and delivery fee.", true);
          return;
        }

        const { error } = await client
          .from("delivery_zones")
          .update({
            name: name.trim(),
            description: areaList.join(", "),
            areas: areaList,
            delivery_fee: fee,
            updated_at: new Date().toISOString()
          })
          .eq("id", id);

        if (error) throw error;

        await loadDeliverySettings();
        showMessage("Delivery zone updated successfully.");
      }

      if (action === "toggle-zone") {
        const zone = zones.find(item => item.id === id);
        if (!zone) return;

        const nextStatus = !zone.is_active;

        if (!confirm(
          `${nextStatus ? "Activate" : "Deactivate"} ${zone.name}?`
        )) return;

        const { error } = await client
          .from("delivery_zones")
          .update({
            is_active: nextStatus,
            updated_at: new Date().toISOString()
          })
          .eq("id", id);

        if (error) throw error;

        await loadDeliverySettings();
        showMessage(
          nextStatus ? "Delivery zone activated." : "Delivery zone deactivated."
        );
      }

    } catch (error) {
      console.error("Delivery management action failed:", error);
      showMessage(error.message || "That change could not be saved.", true);

    } finally {
      button.disabled = false;
    }
  });

  // Start only after confirming administrator access.
  try {
    await verifyAdmin();
    await loadDeliverySettings();

    console.log("KIKI delivery management loaded.");

  } catch (error) {
    console.error("Delivery management initialization failed:", error);
    showMessage(error.message, true);
  }
});
