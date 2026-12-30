const eventsDiv = document.getElementById("events");
const regEventSelect = document.getElementById("reg-event");
const regMsg = document.getElementById("reg-msg");

document.getElementById("reg-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  regMsg.textContent = "";
  const body = {
    event_id: Number(regEventSelect.value),
    user_name: document.getElementById("reg-name").value.trim(),
    user_email: document.getElementById("reg-email").value.trim(),
    user_phone: document.getElementById("reg-phone").value.trim(),
  };
  try {
    const res = await fetch("/api/registrations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Registration failed");
    regMsg.textContent = `✅ Registered for "${data.event_title}" (${data.status})`;
    e.target.reset();
    loadEvents();
  } catch (err) {
    regMsg.textContent = "❌ " + err.message;
  }
});

document.getElementById("my-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("my-email").value.trim();
  const list = document.getElementById("my-list");
  if (!email) return;
  try {
    const res = await fetch("/api/registrations?email=" + encodeURIComponent(email));
    const rows = await res.json();
    list.innerHTML = "";
    if (rows.length === 0) {
      list.innerHTML = '<p class="muted">No registrations found for this email.</p>';
      return;
    }
    for (const r of rows) {
      const div = document.createElement("div");
      div.className = "reg-item";
      const badge = r.status === "cancelled" ? "cancelled" : "confirmed";
      div.innerHTML = `
        <span class="badge ${badge}">${r.status}</span>
        <strong>${r.title}</strong>
        <span class="muted">&mdash; ${r.event_date}</span>
      `;
      if (r.status === "confirmed") {
        const btn = document.createElement("button");
        btn.textContent = "Cancel";
        btn.className = "small";
        btn.onclick = async () => {
          const res2 = await fetch("/api/registrations/" + r.id, { method: "DELETE" });
          if (!res2.ok) {
            const d = await res2.json();
            alert("Error: " + (d.error || "cancel failed"));
            return;
          }
          div.querySelector(".badge").className = "badge cancelled";
          div.querySelector(".badge").textContent = "cancelled";
          btn.remove();
        };
        div.appendChild(btn);
      }
      list.appendChild(div);
    }
  } catch (err) {
    list.innerHTML = '<p class="msg">❌ ' + err.message + "</p>";
  }
});

document.getElementById("event-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = document.getElementById("ev-msg");
  msg.textContent = "";
  const body = {
    title: document.getElementById("ev-title").value.trim(),
    event_date: document.getElementById("ev-date").value,
    location: document.getElementById("ev-location").value.trim(),
    capacity: document.getElementById("ev-capacity").value || 100,
    organizer_email: document.getElementById("ev-org-email").value.trim(),
  };
  try {
    const res = await fetch("/api/events", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-organizer-key": document.getElementById("ev-key").value,
      },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not create event");
    msg.textContent = "✅ Event created: " + data.title;
    e.target.reset();
    loadEvents();
  } catch (err) {
    msg.textContent = "❌ " + err.message;
  }
});

async function loadEvents() {
  try {
    const res = await fetch("/api/events");
    const events = await res.json();
    eventsDiv.innerHTML = "";
    regEventSelect.innerHTML = "";
    if (events.length === 0) {
      eventsDiv.innerHTML = '<p class="muted">No events yet &mdash; create one below.</p>';
      return;
    }
    for (const e of events) {
      const full = e.registrations >= e.capacity;
      const div = document.createElement("div");
      div.className = "event-item";
      div.innerHTML = `
        <strong>${e.title}</strong>
        <span class="muted">${e.event_date} &middot; ${e.location || "TBA"} &middot; ${e.registrations}/${e.capacity} registered</span>
        ${full ? '<span class="badge full">Full</span>' : ""}
      `;
      eventsDiv.appendChild(div);
      const opt = document.createElement("option");
      opt.value = e.id;
      opt.textContent = `${e.title} (${e.event_date})`;
      opt.disabled = full;
      regEventSelect.appendChild(opt);
    }
  } catch {
    /* server not ready */
  }
}

loadEvents();
