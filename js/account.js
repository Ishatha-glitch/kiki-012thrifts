
"use strict";

/* KIKI 012THRIFTS — Customer Accounts
   Customer authentication and profile management.
*/

document.addEventListener("DOMContentLoaded", async () => {
  const client = window.supabaseClient;

  const signInForm = document.getElementById("signInForm");
  const signUpForm = document.getElementById("signUpForm");
  const accountForms = document.getElementById("accountForms");
  const signedInPanel = document.getElementById("signedInPanel");
  const accountWelcome = document.getElementById("accountWelcome");
  const accountEmail = document.getElementById("accountEmail");
  const accountMessage = document.getElementById("accountMessage");
  const signOutButton = document.getElementById("signOutButton");

  const year = document.getElementById("currentYear");
  if (year) year.textContent = new Date().getFullYear();

  if (!client) {
    showMessage("The account service could not be loaded. Please refresh the page.");
    return;
  }

  function showMessage(message) {
    accountMessage.textContent = message;
  }

  function setAccountView(user) {
    if (user) {
      accountForms.hidden = true;
      signedInPanel.hidden = false;

      const name = user.user_metadata?.full_name || "Welcome";
      accountWelcome.textContent = `Hello, ${name}!`;
      accountEmail.textContent = user.email || "";
    } else {
      accountForms.hidden = false;
      signedInPanel.hidden = true;
    }
  }

  async function saveCustomerProfile(user, fallbackName = "") {
    const fullName =
      user.user_metadata?.full_name ||
      fallbackName ||
      user.email?.split("@")[0] ||
      "Customer";

    const phone = user.user_metadata?.phone || null;

    const { error } = await client
      .from("customer_profiles")
      .upsert(
        {
          user_id: user.id,
          full_name: fullName,
          phone: phone
        },
        { onConflict: "user_id" }
      );

    if (error) {
      console.error("Customer profile error:", error);
      throw error;
    }
  }

  // Check for an existing login.
  const { data: sessionData, error: sessionError } =
    await client.auth.getSession();

  if (sessionError) {
    showMessage("Unable to check your account. Please refresh.");
    return;
  }

  if (sessionData.session?.user) {
    setAccountView(sessionData.session.user);

    try {
      await saveCustomerProfile(sessionData.session.user);
    } catch (error) {
      showMessage("You're signed in, but we couldn't update your profile. Please try again.");
    }
  }

  // Create a customer account.
  signUpForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    showMessage("Creating your account...");

    const fullName = document.getElementById("signUpName").value.trim();
    const phone = document.getElementById("signUpPhone").value.trim();
    const email = document.getElementById("signUpEmail").value.trim();
    const password = document.getElementById("signUpPassword").value;

    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone: phone
        },
        emailRedirectTo: "https://ishatha-glitch.github.io/kiki-012thrifts/account.html"
      }
    });

    if (error) {
      showMessage(error.message);
      return;
    }

    if (data.session?.user) {
      try {
        await saveCustomerProfile(data.session.user, fullName);
        setAccountView(data.session.user);
        showMessage("Your account has been created successfully!");
      } catch (profileError) {
        showMessage("Your account was created, but your profile could not be saved. Please sign in again.");
      }
    } else {
      showMessage(
        "Account created! Please check your email and confirm your address. Then return here and sign in."
      );
    }

    signUpForm.reset();
  });

  // Sign in an existing customer.
  signInForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    showMessage("Signing you in...");

    const email = document.getElementById("signInEmail").value.trim();
    const password = document.getElementById("signInPassword").value;

    const { data, error } = await client.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      showMessage(error.message);
      return;
    }

    try {
      await saveCustomerProfile(data.user);
      setAccountView(data.user);
      showMessage("Welcome back! You're signed in.");
      signInForm.reset();
    } catch (profileError) {
      showMessage("You're signed in, but your profile could not be saved. Please contact us.");
    }
  });

  // Sign out.
  signOutButton.addEventListener("click", async () => {
    showMessage("Signing out...");

    const { error } = await client.auth.signOut();

    if (error) {
      showMessage(error.message);
      return;
    }

    setAccountView(null);
    showMessage("You have signed out successfully.");
  });

  // Keep the page in sync with authentication changes.
  client.auth.onAuthStateChange((event, session) => {
    setAccountView(session?.user || null);
  });

  console.log("KIKI customer account page loaded.");
});
