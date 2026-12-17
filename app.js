const SUPABASE_URL = "https://qgzlpecxxtuweuqzzzxn.supabase.co";
const SUPABASE_KEY = "sb_publishable_WDI0TbgT5_dOy-ygVRRDMg_Vu_paXt_";
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
let mode = "signup";
const $ = id => document.getElementById(id);
function say(message){ $("status").textContent = message; }
function setMode(next){
  mode = next;
  $("formTitle").textContent = mode === "signup" ? "Get on the list." : "Welcome back.";
  $("formSub").textContent = mode === "signup" ? "Create an account. Your email and password stay private." : "Sign in to manage your directory listing.";
  $("display").parentElement.style.display = mode === "signup" ? "block" : "none";
  $("display").required = mode === "signup";
  $("submitBtn").textContent = mode === "signup" ? "Create account" : "Sign in";
  $("switchBtn").textContent = mode === "signup" ? "I already joined" : "Create an account";
}
$("switchBtn").addEventListener("click", () => { setMode(mode === "signup" ? "login" : "signup"); say(""); });
$("authForm").addEventListener("submit", async event => {
  event.preventDefault();
  $("submitBtn").disabled = true;
  say("One moment…");
  const email = $("email").value.trim();
  const password = $("password").value;
  let result;
  if (mode === "signup") {
    const display_name = $("display").value.trim();
    if (!display_name) { say("Please enter a display name."); $("submitBtn").disabled = false; return; }
    result = await db.auth.signUp({ email, password, options: { data: { display_name } } });
  } else {
    result = await db.auth.signInWithPassword({ email, password });
  }
  if (result.error) say(result.error.message);
  else if (mode === "signup" && !result.data.session) say("Check your email to confirm your account, then come back and sign in.");
  else say(mode === "signup" ? "Account created. You're in." : "Signed in.");
  $("submitBtn").disabled = false;
  await refresh();
});
async function refresh(){
  const { data: { user } } = await db.auth.getUser();
  $("profileBox").style.display = user ? "block" : "none";
  $("authForm").style.display = user ? "none" : "block";
  if (user) {
    const { data: profile, error } = await db.from("profiles").select("display_name,is_public").eq("id", user.id).maybeSingle();
    if (error) say(error.message);
    $("signedInAs").textContent = "Signed in as " + (profile?.display_name || "member");
    $("publicToggle").checked = !!profile?.is_public;
  }
  await loadPeople();
}
async function loadPeople(){
  const { data, error } = await db.from("profiles").select("display_name,created_at").eq("is_public", true).order("created_at", { ascending: false });
  if (error) { $("people").textContent = "The directory is temporarily unavailable."; $("count").textContent = ""; return; }
  const rows = data || [];
  $("count").textContent = rows.length + " " + (rows.length === 1 ? "person" : "people");
  if (!rows.length) { $("people").innerHTML = '<div class="empty">Nobody has joined the public list yet.<br>It is a very exclusive club of zero.</div>'; return; }
  $("people").replaceChildren(...rows.map(profile => {
    const article = document.createElement("article"); article.className = "person";
    const avatar = document.createElement("div"); avatar.className = "avatar";
    avatar.textContent = (profile.display_name || "?").trim().charAt(0).toUpperCase();
    const details = document.createElement("div");
    const name = document.createElement("strong"); name.textContent = profile.display_name || "A person";
    const date = document.createElement("small"); date.textContent = "Member since " + new Date(profile.created_at).toLocaleDateString(undefined, { month: "short", year: "numeric" });
    details.append(name, date); article.append(avatar, details); return article;
  }));
}
$("publicToggle").addEventListener("change", async event => {
  const { data: { user } } = await db.auth.getUser();
  if (!user) return;
  const { error } = await db.from("profiles").update({ is_public: event.target.checked }).eq("id", user.id);
  if (error) { say(error.message); event.target.checked = !event.target.checked; }
  else { say(event.target.checked ? "Your name is now public." : "Your name is hidden from the directory."); await loadPeople(); }
});
$("signOut").addEventListener("click", async () => { await db.auth.signOut(); say("Signed out."); await refresh(); });
db.auth.onAuthStateChange(() => { setTimeout(refresh, 0); });
setMode("signup");
refresh();