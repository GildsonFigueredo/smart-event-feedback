/**
 * Smart Event Feedback – Front-end
 * Conecta-se à API REST no Cloud Run.
 */

const API_URL = window.ENV_API_URL || "https://SEU-CLOUD-RUN.run.app";

/* ── Referências DOM ── */
const form       = document.getElementById("feedbackForm");
const rankingDiv = document.getElementById("ranking");
const message    = document.getElementById("message");
const submitBtn  = document.getElementById("submitBtn");
const scoreInput = document.getElementById("score");
const starBtns   = document.querySelectorAll(".star");
const lectureEl  = document.getElementById("lecture");
const charCount  = document.getElementById("charCount");
const commentEl  = document.getElementById("comment");
const refreshBtn = document.getElementById("refreshBtn");

/* ── Star rating ── */
let selectedScore = 0;

starBtns.forEach(btn => {
  btn.addEventListener("mouseenter", () => highlightStars(+btn.dataset.value));
  btn.addEventListener("mouseleave", () => highlightStars(selectedScore));
  btn.addEventListener("click", () => {
    selectedScore = +btn.dataset.value;
    scoreInput.value = selectedScore;
    highlightStars(selectedScore);
    document.getElementById("err-score").textContent = "";
  });
});

function highlightStars(n) {
  starBtns.forEach(b => b.classList.toggle("active", +b.dataset.value <= n));
}

/* ── Contador de caracteres ── */
commentEl.addEventListener("input", () => {
  charCount.textContent = `${commentEl.value.length} / 500`;
});

/* ── Carregar palestras disponíveis ── */
async function loadLectures() {
  try {
    const res  = await fetch(`${API_URL}/lectures`);
    const data = await res.json();
    data.forEach(l => {
      const opt = document.createElement("option");
      opt.value = l.id ?? l.name;
      opt.textContent = l.name;
      lectureEl.appendChild(opt);
    });
  } catch {
    // fallback estático
    ["Google Cloud Fundamentals", "IA Generativa", "DevOps na Nuvem"].forEach(name => {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = name;
      lectureEl.appendChild(opt);
    });
  }
}

/* ── Carregar Ranking ── */
async function loadRanking() {
  rankingDiv.innerHTML = `
    <div class="skeleton"></div>
    <div class="skeleton"></div>
    <div class="skeleton"></div>`;

  try {
    const res  = await fetch(`${API_URL}/ranking`);
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();

    if (!data.length) {
      rankingDiv.innerHTML = `<p style="color:#888;text-align:center">Nenhuma avaliação ainda. Seja o primeiro! 🚀</p>`;
      return;
    }

    const medals = ["🥇", "🥈", "🥉"];

    rankingDiv.innerHTML = data.map((item, i) => {
      const avg   = parseFloat(item.average_score).toFixed(1);
      const stars = "★".repeat(Math.round(avg)) + "☆".repeat(5 - Math.round(avg));
      const medal = medals[i] ?? `#${i + 1}`;
      return `
        <div class="ranking-item" aria-label="${item.lecture}">
          <div>
            <div class="ranking-title">${medal} ${escapeHtml(item.lecture)}</div>
            <div class="ranking-meta">${item.total_votes} avaliação(ões)</div>
          </div>
          <div class="ranking-score">
            ${avg} <span class="ranking-stars">${stars}</span>
          </div>
        </div>`;
    }).join("");

  } catch (err) {
    rankingDiv.innerHTML = `<p style="color:var(--red)">⚠️ Não foi possível carregar o ranking.</p>`;
    console.error("[Ranking]", err);
  }
}

/* ── Submeter avaliação ── */
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (!validate()) return;

  setLoading(true);

  const payload = {
    participant: document.getElementById("participant").value.trim(),
    lecture:     lectureEl.value,
    score:       selectedScore,
    comment:     commentEl.value.trim()
  };

  try {
    const res = await fetch(`${API_URL}/rating`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(payload)
    });

    if (res.ok) {
      showMessage("✅ Avaliação enviada com sucesso!", "green");
      form.reset();
      selectedScore = 0;
      highlightStars(0);
      charCount.textContent = "0 / 500";
      loadRanking();
    } else {
      const err = await res.json().catch(() => ({}));
      showMessage(`❌ ${err.error || "Erro ao enviar avaliação."}`, "var(--red)");
    }
  } catch (err) {
    showMessage("❌ Sem conexão com o servidor.", "var(--red)");
    console.error("[Submit]", err);
  } finally {
    setLoading(false);
  }
});

/* ── Validação client-side ── */
function validate() {
  let ok = true;

  const participant = document.getElementById("participant").value.trim();
  document.getElementById("err-participant").textContent =
    participant ? "" : "Informe seu nome.";
  if (!participant) ok = false;

  document.getElementById("err-lecture").textContent =
    lectureEl.value ? "" : "Selecione uma palestra.";
  if (!lectureEl.value) ok = false;

  document.getElementById("err-score").textContent =
    selectedScore ? "" : "Selecione uma nota.";
  if (!selectedScore) ok = false;

  return ok;
}

/* ── Helpers ── */
function setLoading(on) {
  submitBtn.disabled = on;
  submitBtn.querySelector(".btn-text").textContent    = on ? "Enviando…" : "Enviar Avaliação";
  submitBtn.querySelector(".btn-spinner").classList.toggle("hidden", !on);
}

function showMessage(text, color) {
  message.textContent   = text;
  message.style.color   = color;
  setTimeout(() => { message.textContent = ""; }, 5000);
}

function escapeHtml(str) {
  return str.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}

/* ── Auto-refresh a cada 30 s ── */
refreshBtn.addEventListener("click", loadRanking);
setInterval(loadRanking, 30_000);

/* ── Inicialização ── */
loadLectures();
loadRanking();
