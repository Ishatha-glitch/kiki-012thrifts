
"use strict";

// KIKI 012THRIFTS — Supabase connection

const SUPABASE_URL = "https://aepkchmppdalwotgzznt.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ZiOkqAR_k4erR3tgF6GLzA_RBRKJYIr";

// Make the Supabase client available to the other scripts.
window.supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

console.log("KIKI Supabase connection initialized.");
