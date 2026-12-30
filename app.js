const $ = id => document.getElementById(id);
const CDN = "https://cdn.discordapp.com";
let data = null;
let username = "";

// ---- links ----
for (const { label, icon, url } of CONFIG.links) {
  if (!/^(https?:|mailto:)/i.test(url)) continue;
  const a = Object.assign(document.createElement("a"), { href: url, target: "_blank", rel: "noopener noreferrer" });
  if (icon) {
    const img = Object.assign(new Image(), { alt: "", src: `https://cdn.simpleicons.org/${encodeURIComponent(icon)}/eef4ff` });
    img.onerror = () => img.remove();
    a.append(img);
  }
  a.append(label);
  $("links").append(a);
}

// ---- scale the card with the window (1 = a 1920x1080 screen) ----
let scale = 1;
function fit() {
  const wide = matchMedia("(min-width: 801px) and (min-aspect-ratio: 1/1)").matches;
  scale = wide ? Math.min(1.2, Math.max(.85, Math.min(innerWidth / 1920, innerHeight / 1080))) : 1;
  $("card").style.zoom = scale;
}
addEventListener("resize", fit);
fit();

// ---- enter, music ----
const audio = CONFIG.music ? Object.assign(new Audio(CONFIG.music), { loop: true, volume: 0.35 }) : null;
$("enter").addEventListener("click", () => {
  document.body.classList.add("seen");
  $("card").inert = false;
  audio?.play().then(() => ($("mute").hidden = false)).catch(() => {});
});
$("mute").addEventListener("click", () => {
  audio.muted = !audio.muted;
  $("mute").textContent = audio.muted ? "Unmute music" : "Mute music";
});

$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(username);
    $("copy").textContent = "Username copied";
  } catch {
    $("copy").textContent = `Copy failed. Username: ${username}`;
  }
  setTimeout(() => ($("copy").textContent = "Copy Discord username"), 2500);
});

$("bio").textContent = CONFIG.bio;

// ---- tab title: types itself out, then erases ----
let title = CONFIG.bio || document.title, typed = 0, step = 1;
function setTitle(name) {
  const next = CONFIG.bio && !CONFIG.bio.startsWith(name) ? `${CONFIG.bio} | ${name}` : CONFIG.bio || name;
  if (next !== title) { title = next; typed = 0; step = 1; }
}
(function type() {
  const chars = [...title];
  typed += step;
  document.title = chars.slice(0, typed).join("") || "\u200e";
  let wait = step > 0 ? 220 : 110;
  if (typed >= chars.length) { step = -1; wait = 2500; }
  else if (typed <= 0) { step = 1; wait = 500; }
  setTimeout(type, wait);
})();

// ---- GitHub card (public API, cached because it allows few requests per hour) ----
async function github(user) {
  const key = `gh:${user}`;
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(key)); } catch {}
  if (cached && Date.now() - cached.at < 36e5) return showGithub(cached);
  try {
    const get = async path => {
      const r = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}${path}`);
      if (!r.ok) throw new Error(r.status);
      return r.json();
    };
    const profile = await get("");
    const repos = [];
    for (let page = 1; ; page++) {
      const batch = await get(`/repos?per_page=100&sort=pushed&page=${page}`);
      repos.push(...batch);
      if (batch.length < 100) break;
    }
    const fresh = {
      at: Date.now(), url: profile.html_url, followers: profile.followers, repos: profile.public_repos,
      stars: repos.filter(r => !r.fork).reduce((n, r) => n + r.stargazers_count, 0),
      latest: repos.find(r => !r.fork)?.name || "",
    };
    try { localStorage.setItem(key, JSON.stringify(fresh)); } catch {}
    showGithub(fresh);
  } catch {
    if (cached) showGithub(cached); // otherwise the card stays hidden; the GitHub link still works
  }
}
function showGithub(g) {
  $("github").href = g.url;
  $("gh-stars").textContent = g.stars;
  $("gh-repos").textContent = g.repos;
  $("gh-followers").textContent = g.followers;
  $("gh-latest").textContent = g.latest && `Latest project: ${g.latest}`;
  $("github").hidden = false;
}
if (CONFIG.github) github(CONFIG.github);

// ---- 3D tilt and parallax (mouse only) ----
if (matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
  const root = document.documentElement.style;
  let tx = 0, ty = 0, x = 0, y = 0;
  addEventListener("pointermove", e => {
    tx = e.clientX / innerWidth - .5;
    ty = e.clientY / innerHeight - .5;
    const r = $("card").getBoundingClientRect();
    root.setProperty("--gx", `${(e.clientX - r.left) / scale}px`);
    root.setProperty("--gy", `${(e.clientY - r.top) / scale}px`);
  });
  document.documentElement.addEventListener("pointerleave", () => (tx = ty = 0));
  (function move() {
    x += (tx - x) * .08;
    y += (ty - y) * .08;
    root.setProperty("--px", x.toFixed(4));
    root.setProperty("--py", y.toFixed(4));
    requestAnimationFrame(move);
  })();
}

// ---- Discord ----
function notice(text, href, linkText) {
  const n = $("notice");
  n.hidden = !text;
  n.textContent = text;
  if (href) n.append(" ", Object.assign(document.createElement("a"), { href, textContent: linkText, target: "_blank", rel: "noopener" }));
}

function artUrl(a) {
  const img = a.assets?.large_image;
  if (img?.startsWith("mp:external/")) return `https://media.discordapp.net/external/${img.slice(12)}`;
  if (img?.startsWith("spotify:")) return `https://i.scdn.co/image/${img.slice(8)}`;
  if (img && a.application_id) return `${CDN}/app-assets/${a.application_id}/${img}.png`;
  return "";
}

function render(d) {
  data = d;
  const u = d.discord_user;
  username = u.username;
  const name = u.global_name || u.display_name || u.username;
  $("name").textContent = name;
  $("handle").textContent = `@${u.username}`;
  $("copy").hidden = false;

  const ext = u.avatar?.startsWith("a_") ? "gif" : "png";
  $("avatar").src = u.avatar
    ? `${CDN}/avatars/${u.id}/${u.avatar}.${ext}?size=256`
    : `${CDN}/embed/avatars/${Number((BigInt(u.id) >> 22n) % 6n)}.png`;
  $("avatar").hidden = false;
  const deco = u.avatar_decoration_data?.asset;
  $("decoration").hidden = !deco;
  if (deco) $("decoration").src = `${CDN}/avatar-decoration-presets/${deco}.png?size=256`;

  $("status").className = `dot ${d.discord_status}`;
  $("status").title = d.discord_status === "dnd" ? "do not disturb" : d.discord_status;

  const custom = d.activities.find(a => a.type === 4);
  const emoji = custom?.emoji && !custom.emoji.id ? custom.emoji.name : "";
  $("custom").textContent = [emoji, custom?.state].filter(Boolean).join(" ");
  document.body.dataset.status = d.discord_status;
  setTitle(name);

  renderActivity();
  notice("");
}

function renderActivity() {
  const sp = data.listening_to_spotify && data.spotify;
  const game = data.activities.find(a => a.type !== 4 && a.name !== "Spotify");
  $("activity").hidden = !sp && !game;
  if (!sp && !game) return;
  const verb = ["Playing", "Streaming", "Listening to", "Watching", "", "Competing in"];
  $("act-title").textContent = sp ? "Listening on Spotify" : `${verb[game.type] || "Playing"} ${game.name}`;
  $("act-line").textContent = sp ? sp.song : game.details || game.name;
  $("act-sub").textContent = sp ? sp.artist : game.state || "";
  const art = sp ? sp.album_art_url : artUrl(game);
  $("art").hidden = !art;
  if (art) $("art").src = art;
  $("bar").hidden = !sp?.timestamps;
  tick();
}

function tick() {
  const t = data?.listening_to_spotify && data.spotify?.timestamps;
  if (t) $("bar").firstElementChild.style.width = `${Math.min(100, Math.max(0, (Date.now() - t.start) / (t.end - t.start) * 100))}%`;
}
setInterval(tick, 1000);

function connect(id) {
  const ws = new WebSocket("wss://api.lanyard.rest/socket");
  let beat;
  ws.onmessage = e => {
    const msg = JSON.parse(e.data);
    if (msg.op === 1) {
      ws.send(JSON.stringify({ op: 2, d: { subscribe_to_id: id } }));
      beat = setInterval(() => ws.send(JSON.stringify({ op: 3 })), msg.d.heartbeat_interval);
    } else if (msg.op === 0) {
      if (msg.d?.discord_user) render(msg.d);
      else notice("Discord profile not found yet. Join the Lanyard server, then reload:", "https://discord.gg/UrXF2cfJ7F", "discord.gg/UrXF2cfJ7F");
    }
  };
  ws.onclose = () => {
    clearInterval(beat);
    if (!data) notice("Can't reach Discord status right now. Retrying.");
    setTimeout(() => connect(id), 5000);
  };
}

if (/^\d{17,20}$/.test(CONFIG.discordId)) connect(CONFIG.discordId);
else notice("Add your Discord user ID in config.js to show your profile here.");

// ---- confetti: a slow drift, plus a burst where you click to enter ----
const canvas = $("confetti"), ctx = canvas.getContext("2d");
const colors = ["#ffd45c", "#ff5d8f", "#5ad1ff", "#b684ff", "#6ee7a0", "#ff9a5c"];
const piece = () => ({ w: Math.random() * 6 + 5, spin: Math.random() * 6, c: colors[Math.random() * colors.length | 0] });
const drift = Array.from({ length: 45 }, () => ({ ...piece(), x: Math.random(), y: Math.random(), v: Math.random() * .0008 + .0004 }));
let burst = [];
$("enter").addEventListener("click", e => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const x = e.clientX || innerWidth / 2, y = e.clientY || innerHeight / 2;
  burst = Array.from({ length: 140 }, () => {
    const a = Math.random() * Math.PI * 2, v = Math.random() * 11 + 3;
    return { ...piece(), x, y, dx: Math.cos(a) * v, dy: Math.sin(a) * v - 5 };
  });
});
function size() { canvas.width = innerWidth; canvas.height = innerHeight; }
addEventListener("resize", size);
size();
function draw(p, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(p.spin + t / 600);
  ctx.fillStyle = p.c;
  ctx.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2 * Math.abs(Math.cos(t / 300 + p.spin)) + 1);
  ctx.restore();
}
(function fall(t = 0) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const p of drift) {
    p.y = (p.y + p.v) % 1;
    draw(p, p.x * canvas.width + Math.sin(t / 1400 + p.spin) * 18, p.y * canvas.height, t);
  }
  for (const p of burst) {
    p.dx *= .98;
    p.dy = p.dy * .98 + .22;
    p.x += p.dx;
    p.y += p.dy;
    draw(p, p.x, p.y, t);
  }
  burst = burst.filter(p => p.y < canvas.height + 20);
  requestAnimationFrame(fall);
})();
