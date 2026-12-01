const API = "/api";
const $ = (selector) => document.querySelector(selector);
let subjects = [];

async function api(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2500);
}

function safeText(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[char]));
}

function renderDashboard(data) {
  subjects = data.subjects;
  const summary = data.summary;

  $("#overall-percent").textContent = `${summary.percentage}%`;
  $("#ring-percent").textContent = `${summary.percentage}%`;
  $("#attended-count").textContent = summary.attended;
  $("#missed-count").textContent = summary.missed;
  $("#bunk-count").textContent = summary.can_miss;

  $("#overall-progress").style.width =
    `${Math.min(summary.percentage, 100)}%`;

  $("#attendance-ring").style.background =
    `conic-gradient(var(--purple) ${summary.percentage * 3.6}deg, #40364e 0deg)`;

  $("#overall-status").textContent = summary.total
    ? (summary.percentage >= 75
      ? "You're currently above the 75% target."
      : "You're currently below the 75% target.")
    : "Add subjects to get started";

  const list = $("#subjects-list");

  if (!subjects.length) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-symbol">✳</div>
        <h3>Your dashboard is waiting.</h3>
        <p>Add your first subject to start tracking attendance.</p>
      </div>`;
  } else {
    list.innerHTML = subjects.map(subject => `
      <div class="subject-row">
        <div>
          <div class="subject-name">${safeText(subject.name)}</div>
          <div class="subject-meta">
            ${subject.attended} attended · ${subject.missed} missed · target ${subject.target}%
          </div>
        </div>

        <div class="subject-bar">
          <span style="width:${Math.min(subject.percentage, 100)}%"></span>
        </div>

        <div class="subject-percent">${subject.percentage}%</div>

        <div class="subject-actions">
          <button class="icon-button"
            data-action="attend"
            data-id="${subject.id}"
            title="Mark attended">+ Attended</button>

          <button class="icon-button"
            data-action="miss"
            data-id="${subject.id}"
            title="Mark missed">+ Missed</button>

          <button class="icon-button"
            data-action="delete"
            data-id="${subject.id}"
            title="Delete subject">×</button>
        </div>
      </div>
    `).join("");
  }

  const select = $("#sim-subject");
  const previous = select.value;

  select.innerHTML =
    `<option value="">Choose a subject</option>` +
    subjects.map(s =>
      `<option value="${s.id}">${safeText(s.name)}</option>`
    ).join("");

  if (subjects.some(s => String(s.id) === previous)) {
    select.value = previous;
  }
}

async function loadDashboard() {
  try {
    const data = await api("/dashboard");
    renderDashboard(data);
  } catch (error) {
    showToast(error.message);
  }
}

const dialog = $("#subject-dialog");

function openDialog() {
  $("#subject-name").value = "";
  $("#subject-target").value = "75";
  $("#form-error").textContent = "";

  dialog.showModal();
  $("#subject-name").focus();
}

$("#open-add-subject").addEventListener("click", openDialog);
$("#open-add-subject-2").addEventListener("click", openDialog);

$("#close-dialog").addEventListener("click", () => dialog.close());
$("#cancel-dialog").addEventListener("click", () => dialog.close());

$("#subject-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    await api("/subjects", {
      method: "POST",
      body: JSON.stringify({
        name: $("#subject-name").value,
        target: Number($("#subject-target").value)
      })
    });

    dialog.close();
    await loadDashboard();
    showToast("Subject added to your space.");

  } catch (error) {
    $("#form-error").textContent = error.message;
  }
});

$("#subjects-list").addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const id = Number(button.dataset.id);
  const subject = subjects.find(s => s.id === id);
  if (!subject) return;

  try {
    if (button.dataset.action === "attend") {
      await api(`/subjects/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          attended: subject.attended + 1
        })
      });

      showToast("Marked as attended.");

    } else if (button.dataset.action === "miss") {
      await api(`/subjects/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          missed: subject.missed + 1
        })
      });

      showToast("Attendance record updated.");

    } else if (button.dataset.action === "delete") {
      if (!confirm(`Delete ${subject.name}? This cannot be undone.`)) {
        return;
      }

      await api(`/subjects/${id}`, {
        method: "DELETE"
      });

      showToast("Subject deleted.");
    }

    await loadDashboard();

  } catch (error) {
    showToast(error.message);
  }
});

$("#run-simulation").addEventListener("click", async () => {
  const id = Number($("#sim-subject").value);
  const subject = subjects.find(s => s.id === id);
  const resultBox = $("#simulation-result");

  if (!subject) {
    showToast("Choose a subject first.");
    return;
  }

  const futureAttended = Number($("#future-attended").value);
  const futureMissed = Number($("#future-missed").value);

  if (![futureAttended, futureMissed].every(
    n => Number.isInteger(n) && n >= 0
  )) {
    showToast("Enter whole numbers of zero or more.");
    return;
  }

  try {
    const result = await api("/simulate", {
      method: "POST",
      body: JSON.stringify({
        attended: subject.attended,
        missed: subject.missed,
        target: subject.target,
        future_attended: futureAttended,
        future_missed: futureMissed
      })
    });

    resultBox.classList.remove("hidden");

    resultBox.innerHTML =
      `After your scenario, <strong>${safeText(subject.name)}</strong> would be at ` +
      `<strong>${result.percentage}%</strong> attendance ` +
      `(${result.attended_after}/${result.total_after} classes). ` +
      (result.meets_target
        ? `That's above your ${result.target}% target.`
        : `That's below your ${result.target}% target. Consider attending upcoming classes and check your college's policy.`);

  } catch (error) {
    showToast(error.message);
  }
});

loadDashboard();
