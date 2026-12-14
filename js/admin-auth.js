
"use strict";

// KIKI 012THRIFTS — Secure administrator login

document.addEventListener("DOMContentLoaded", async () => {
  const dashboard = document.querySelector(".admin-layout");

  if (!dashboard || !window.supabase || !window.supabaseClient) {
    document.body.textContent =
      "The administrator login could not initialize. Please refresh the page.";
    return;
  }

  dashboard.style.display = "none";

  const login = document.createElement("section");
  login.id = "kikiAdminLogin";

  login.innerHTML = `
    <div class="kiki-login-card">
      <p class="kiki-login-brand">KIKI <span>012</span></p>
      <p class="kiki-login-label">THRIFTS ADMINISTRATION</p>

      <h1>Administrator login</h1>
      <p class="kiki-login-description">
        Sign in with your authorized KIKI administrator account.
      </p>

      <form id="kikiLoginForm">
        <label for="kikiAdminEmail">Email address</label>
        <input
          type="email"
          id="kikiAdminEmail"
          autocomplete="username"
          required
          placeholder="Your administrator email"
        >

        <label for="kikiAdminPassword">Password</label>
        <input
          type="password"
          id="kikiAdminPassword"
          autocomplete="current-password"
          required
          placeholder="Your password"
        >

        <button type="submit" id="kikiLoginButton">
          Sign in
        </button>

        <p id="kikiLoginFeedback" role="status" aria-live="polite"></p>
      </form>

      <a href="index.html">Return to customer website</a>
    </div>
  `;

  document.body.appendChild(login);

  const style = document.createElement("style");

  style.textContent = `
    #kikiAdminLogin {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      background: #f5f2eb;
      color: #20231f;
      font-family: Arial, sans-serif;
    }

    .kiki-login-card {
      width: 100%;
      max-width: 420px;
      padding: 38px;
      background: #fffefa;
      border: 1px solid #e3dfd4;
      box-shadow: 0 15px 45px rgba(32,35,31,.08);
    }

    .kiki-login-brand {
      margin: 0;
      font-size: 25px;
      font-weight: 800;
      letter-spacing: -1px;
    }

    .kiki-login-brand span {
      color: #82952e;
    }

    .kiki-login-label {
      margin: 5px 0 30px;
      color: #82952e;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 2px;
    }

    .kiki-login-card h1 {
      margin-bottom: 9px;
      font-size: 25px;
    }

    .kiki-login-description {
      margin-bottom: 25px;
      color: #77796f;
      font-size: 13px;
      line-height: 1.6;
    }

    .kiki-login-card label {
      display: block;
      margin: 17px 0 7px;
      font-size: 12px;
      font-weight: 700;
    }

    .kiki-login-card input {
      width: 100%;
      padding: 13px;
      border: 1px solid #dedbd1;
      border-radius: 3px;
      background: white;
      font-size: 13px;
    }

    .kiki-login-card input:focus {
      outline: 2px solid #82952e;
      outline-offset: 1px;
    }

    #kikiLoginButton {
      width: 100%;
      margin-top: 24px;
      padding: 14px;
      border: none;
      background: #20231f;
      color: white;
      font-weight: 700;
      cursor: pointer;
    }

    #kikiLoginButton:hover {
      background: #82952e;
    }

    #kikiLoginButton:disabled {
      opacity: .6;
      cursor: wait;
    }

    #kikiLoginFeedback {
      min-height: 20px;
      margin-top: 13px;
      font-size: 12px;
      line-height: 1.5;
    }

    .kiki-login-card > a {
      display: inline-block;
      margin-top: 18px;
      color: #52651c;
      font-size: 12px;
    }

    @media (max-width: 480px) {
      .kiki-login-card {
        padding: 27px 22px;
      }
    }
  `;

  document.head.appendChild(style);

  const form = document.getElementById("kikiLoginForm");
  const emailInput = document.getElementById("kikiAdminEmail");
  const passwordInput = document.getElementById("kikiAdminPassword");
  const button = document.getElementById("kikiLoginButton");
  const feedback = document.getElementById("kikiLoginFeedback");

  const client = window.supabaseClient;

  function showMessage(message, isError = false) {
    feedback.textContent = message;
    feedback.style.color = isError ? "#b84b40" : "#557b38";
  }

  async function verifyAdministrator(user) {
    if (!user) return false;

    const { data, error } = await client
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Administrator verification failed:", error);
      throw new Error(
        "Could not verify administrator permissions. Please try again."
      );
    }

    return Boolean(data);
  }

  function showDashboard(user) {
    login.remove();

// Remove the rule that was hiding the dashboard.
document.getElementById("adminDashboardVisibility")?.remove();

// Display the dashboard using its normal responsive CSS.
dashboard.style.display = "";

    const actions = document.querySelector(".admin-top-actions");

    if (actions && !document.getElementById("kikiLogoutButton")) {
      const account = document.createElement("span");
      account.textContent = user.email || "Administrator";
      account.style.fontSize = "11px";

      const logout = document.createElement("button");
      logout.id = "kikiLogoutButton";
      logout.type = "button";
      logout.textContent = "Sign out";
      logout.style.cssText =
        "padding:9px 13px;border:1px solid #82952e;background:transparent;cursor:pointer;font-size:11px;";

      logout.addEventListener("click", async () => {
        logout.disabled = true;

        const { error } = await client.auth.signOut();

        if (error) {
          logout.disabled = false;
          alert("Could not sign out. Please try again.");
        }
      });

      actions.prepend(account);
      actions.appendChild(logout);
    }
  }

  async function checkCurrentSession() {
    const { data, error } = await client.auth.getSession();

    if (error) {
      showMessage("Could not check your login session.", true);
      return;
    }

    const user = data.session?.user;

    if (!user) return;

    try {
      const isAdmin = await verifyAdministrator(user);

      if (isAdmin) {
        showDashboard(user);
      } else {
        await client.auth.signOut();
        showMessage(
          "This account does not have KIKI administrator permission.",
          true
        );
      }
    } catch (error) {
      showMessage(error.message, true);
    }
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();

    button.disabled = true;
    button.textContent = "Signing in...";
    showMessage("Checking your account...");

    try {
      const { data, error } = await client.auth.signInWithPassword({
        email: emailInput.value.trim(),
        password: passwordInput.value
      });

      if (error) throw error;

      const isAdmin = await verifyAdministrator(data.user);

      if (!isAdmin) {
        await client.auth.signOut();
        throw new Error(
          "This account is not authorized to access the KIKI dashboard."
        );
      }

      passwordInput.value = "";
      showDashboard(data.user);

    } catch (error) {
      console.error("KIKI administrator login failed:", error);
      showMessage(
        error.message || "Login failed. Please check your details.",
        true
      );

    } finally {
      button.disabled = false;
      button.textContent = "Sign in";
    }
  });

  client.auth.onAuthStateChange(event => {
    if (event === "SIGNED_OUT" && !document.body.contains(login)) {
      window.location.reload();
    }
  });

  await checkCurrentSession();
});
