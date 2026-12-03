
// ==========================================
// NOVA - Application personnelle
// Tâches + Emploi du temps + Sport
// ==========================================

const $ = (selector) => document.querySelector(selector);

const loadData = (key, fallback = []) => {
    try {
        return JSON.parse(localStorage.getItem(key)) || fallback;
    } catch {
        return fallback;
    }
};

const saveData = (key, data) => {
    localStorage.setItem(key, JSON.stringify(data));
};

const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
}[char]));

let tasks = loadData("nova-tasks");
let activities = loadData("nova-activities");
let sportSessions = loadData("nova-sport-sessions");
let selectedSessionId = null;
let currentPage = "accueil";

// ==========================================
// NAVIGATION
// ==========================================

function navigate(page) {
    currentPage = page;

    document.querySelectorAll(".nav-link").forEach(button => {
        button.classList.toggle("active", button.dataset.page === page);
    });

    const titles = {
        accueil: "Tableau de bord",
        planning: "Emploi du temps",
        taches: "Mes tâches",
        sport: "Mon espace sport",
        revisions: "Révisions",
        repas: "Repas",
        objectifs: "Objectifs",
        assistant: "Discuter avec NOVA"
    };

    $("#page-title").textContent = titles[page] || "NOVA";

    const renderers = {
        accueil: renderHome,
        planning: renderPlanning,
        taches: renderTasks,
        sport: renderSport,
        revisions: renderPlaceholder,
        repas: renderPlaceholder,
        objectifs: renderPlaceholder,
        assistant: renderAssistant
    };

    (renderers[page] || renderPlaceholder)();
}

document.querySelectorAll(".nav-link").forEach(button => {
    button.addEventListener("click", () => navigate(button.dataset.page));
});

const menuToggle = $("#menu-toggle");
if (menuToggle) {
    menuToggle.addEventListener("click", () => {
        $(".sidebar")?.classList.toggle("open");
    });
}

// ==========================================
// TABLEAU DE BORD
// ==========================================

function renderHome() {
    const completed = tasks.filter(task => task.done).length;
    const latestSessions = [...sportSessions]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 3);

    $("#page-content").innerHTML = `
        <div class="welcome-card">
            <div>
                <p class="top-label">BIENVENUE SUR NOVA</p>
                <h1>Organise ta journée.</h1>
                <p>Avance à ton rythme, une étape après l'autre.</p>
            </div>
            <div class="welcome-symbol">✦</div>
        </div>

        <div class="stats-grid">
            <div class="stat-card">
                <span>Tâches terminées</span>
                <strong>${completed}/${tasks.length}</strong>
            </div>
            <div class="stat-card">
                <span>Séances de sport</span>
                <strong>${sportSessions.length}</strong>
            </div>
            <div class="stat-card">
                <span>Activités planifiées</span>
                <strong>${activities.length}</strong>
            </div>
        </div>

        <div class="section-heading">
            <h2>Dernières séances sportives</h2>
            <button class="secondary-button" onclick="navigate('sport')">
                Voir le sport
            </button>
        </div>

        <div class="sport-recent-list">
            ${latestSessions.length ? latestSessions.map(session => `
                <div class="simple-item">
                    <div>
                        <strong>${escapeHTML(session.name)}</strong>
                        <small>${formatDate(session.date)} · ${escapeHTML(session.type)}</small>
                    </div>
                    <span>${session.duration} min</span>
                </div>
            `).join("") : `<p class="empty-message">Aucune séance enregistrée pour le moment.</p>`}
        </div>
    `;
}

// ==========================================
// TÂCHES
// ==========================================

function renderTasks() {
    const completed = tasks.filter(task => task.done).length;

    $("#page-content").innerHTML = `
        <div class="section-heading">
            <div>
                <h2>Mes tâches</h2>
                <p>${completed} tâche(s) terminée(s) sur ${tasks.length}</p>
            </div>
        </div>

        <form id="task-form" class="nova-form">
            <input id="task-name" placeholder="Nouvelle tâche..." required>
            <button class="primary-button" type="submit">Ajouter</button>
        </form>

        <div class="task-list">
            ${tasks.length ? tasks.map(task => `
                <div class="task-item ${task.done ? "done" : ""}">
                    <label>
                        <input type="checkbox" ${task.done ? "checked" : ""}
                            onchange="toggleTask('${task.id}')">
                        <span>${escapeHTML(task.name)}</span>
                    </label>
                    <button class="delete-button" onclick="deleteTask('${task.id}')">✕</button>
                </div>
            `).join("") : `<p class="empty-message">Tu n'as pas encore de tâche.</p>`}
        </div>
    `;

    $("#task-form").addEventListener("submit", event => {
        event.preventDefault();
        const name = $("#task-name").value.trim();
        if (!name) return;

        tasks.push({
            id: crypto.randomUUID(),
            name,
            done: false
        });

        saveData("nova-tasks", tasks);
        renderTasks();
    });
}

function toggleTask(id) {
    tasks = tasks.map(task =>
        task.id === id ? { ...task, done: !task.done } : task
    );
    saveData("nova-tasks", tasks);
    renderTasks();
}

function deleteTask(id) {
    tasks = tasks.filter(task => task.id !== id);
    saveData("nova-tasks", tasks);
    renderTasks();
}

// ==========================================
// EMPLOI DU TEMPS
// ==========================================

const days = [
    "Lundi", "Mardi", "Mercredi", "Jeudi",
    "Vendredi", "Samedi", "Dimanche"
];

function renderPlanning() {
    $("#page-content").innerHTML = `
        <div class="section-heading">
            <div>
                <h2>Mon emploi du temps</h2>
                <p>Organise tes activités de la semaine.</p>
            </div>
        </div>

        <form id="planning-form" class="nova-form planning-form">
            <input id="activity-name" placeholder="Nom de l'activité" required>

            <select id="activity-day">
                ${days.map((day, index) => `
                    <option value="${index}">${day}</option>
                `).join("")}
            </select>

            <input id="activity-time" type="time" value="08:00" required>
            <input id="activity-duration" type="number" min="15"
                max="960" step="15" value="60" required>

            <select id="activity-category">
                <option value="cours">Cours</option>
                <option value="sport">Sport</option>
                <option value="devoirs">Devoirs</option>
                <option value="personnel">Personnel</option>
                <option value="autre">Autre</option>
            </select>

            <button class="primary-button" type="submit">Ajouter</button>
        </form>

        <div class="planning-list">
            ${activities.length ? activities
                .sort((a, b) => a.day - b.day || a.time.localeCompare(b.time))
                .map(activity => `
                    <div class="simple-item">
                        <div>
                            <strong>${escapeHTML(activity.name)}</strong>
                            <small>${days[activity.day]} · ${activity.time} · ${activity.duration} min</small>
                        </div>
                        <button class="delete-button"
                            onclick="deleteActivity('${activity.id}')">✕</button>
                    </div>
                `).join("") : `<p class="empty-message">Aucune activité planifiée.</p>`}
        </div>
    `;

    $("#planning-form").addEventListener("submit", event => {
        event.preventDefault();

        activities.push({
            id: crypto.randomUUID(),
            name: $("#activity-name").value.trim(),
            day: Number($("#activity-day").value),
            time: $("#activity-time").value,
            duration: Number($("#activity-duration").value),
            category: $("#activity-category").value
        });

        saveData("nova-activities", activities);
        renderPlanning();
    });
}

function deleteActivity(id) {
    activities = activities.filter(activity => activity.id !== id);
    saveData("nova-activities", activities);
    renderPlanning();
}

// ==========================================
// MODULE SPORT
// ==========================================

function renderSport() {
    const total = sportSessions.length;
    const strength = sportSessions.filter(s => s.type === "Musculation").length;
    const cardio = sportSessions.filter(s => s.type === "Cardio").length;
    const totalMinutes = sportSessions.reduce((sum, s) => sum + Number(s.duration || 0), 0);

    const sortedSessions = [...sportSessions].sort((a, b) =>
        b.date.localeCompare(a.date)
    );

    $("#page-content").innerHTML = `
        <div class="sport-banner">
            <div>
                <p class="top-label">NOVA SPORT</p>
                <h1>Ta progression, à ton rythme.</h1>
                <p>Enregistre tes séances et observe tes progrès.</p>
            </div>
            <div class="sport-icon">🏋️</div>
        </div>

        <div class="stats-grid sport-stats">
            <div class="stat-card">
                <span>Séances enregistrées</span>
                <strong>${total}</strong>
            </div>
            <div class="stat-card">
                <span>Musculation</span>
                <strong>${strength}</strong>
            </div>
            <div class="stat-card">
                <span>Cardio</span>
                <strong>${cardio}</strong>
            </div>
            <div class="stat-card">
                <span>Temps total</span>
                <strong>${formatDuration(totalMinutes)}</strong>
            </div>
        </div>

        <div class="sport-layout">
            <section class="sport-panel">
                <h2>Ajouter une séance</h2>
                <p class="panel-description">Renseigne les informations de ton entraînement.</p>

                <form id="sport-form" class="sport-form">
                    <label>Nom de la séance</label>
                    <input id="sport-name" placeholder="Ex : Haut du corps" required>

                    <label>Type de séance</label>
                    <select id="sport-type">
                        <option value="Musculation">Musculation</option>
                        <option value="Cardio">Cardio</option>
                        <option value="Autre">Autre activité</option>
                    </select>

                    <label>Date</label>
                    <input id="sport-date" type="date"
                        value="${new Date().toISOString().slice(0, 10)}" required>

                    <label>Durée (minutes)</label>
                    <input id="sport-duration" type="number" min="1"
                        max="600" placeholder="Ex : 45" required>

                    <div id="cardio-fields" class="sport-extra-fields">
                        <label>Activité cardio</label>
                        <select id="sport-cardio">
                            <option value="Course">Course</option>
                            <option value="Marche">Marche</option>
                            <option value="Vélo">Vélo</option>
                            <option value="Natation">Natation</option>
                            <option value="Autre">Autre</option>
                        </select>

                        <label>Distance (km, facultatif)</label>
                        <input id="sport-distance" type="number"
                            min="0" step="0.1" placeholder="Ex : 3.5">
                    </div>

                    <label>Notes (facultatif)</label>
                    <textarea id="sport-notes"
                        placeholder="Comment s'est passée ta séance ?"></textarea>

                    <button class="primary-button" type="submit">
                        Enregistrer la séance
                    </button>
                </form>
            </section>

            <section class="sport-panel">
                <h2>Historique</h2>
                <p class="panel-description">Retrouve tes séances précédentes.</p>

                <div class="sport-history">
                    ${sortedSessions.length ? sortedSessions.map(session => `
                        <button class="history-item ${selectedSessionId === session.id ? "selected" : ""}"
                            onclick="selectSportSession('${session.id}')">
                            <span class="history-icon">
                                ${session.type === "Musculation" ? "🏋️" :
                                  session.type === "Cardio" ? "🏃" : "⚡"}
                            </span>
                            <span class="history-info">
                                <strong>${escapeHTML(session.name)}</strong>
                                <small>${formatDate(session.date)} · ${session.duration} min</small>
                            </span>
                            <span class="history-arrow">›</span>
                        </button>
                    `).join("") : `
                        <p class="empty-message">
                            Aucune séance pour le moment. Ajoute ta première séance !
                        </p>
                    `}
                </div>
            </section>
        </div>

        ${renderSelectedSession()}
        ${renderSportProgress()}
    `;

    $("#sport-type").addEventListener("change", updateSportFields);
    updateSportFields();

    $("#sport-form").addEventListener("submit", addSportSession);
}

function updateSportFields() {
    const type = $("#sport-type").value;
    $("#cardio-fields").style.display = type === "Cardio" ? "grid" : "none";
}

function addSportSession(event) {
    event.preventDefault();

    const type = $("#sport-type").value;

    const session = {
        id: crypto.randomUUID(),
        name: $("#sport-name").value.trim(),
        type,
        date: $("#sport-date").value,
        duration: Number($("#sport-duration").value),
        notes: $("#sport-notes").value.trim(),
        cardio: type === "Cardio" ? $("#sport-cardio").value : "",
        distance: type === "Cardio" ? Number($("#sport-distance").value) || 0 : 0,
        exercises: []
    };

    if (!session.name || !session.date || session.duration < 1) return;

    sportSessions.push(session);
    selectedSessionId = session.id;

    saveData("nova-sport-sessions", sportSessions);
    renderSport();
}

function selectSportSession(id) {
    selectedSessionId = id;
    renderSport();
}

function renderSelectedSession() {
    const session = sportSessions.find(s => s.id === selectedSessionId);

    if (!session) return "";

    return `
        <section class="sport-panel selected-session-panel">
            <div class="section-heading">
                <div>
                    <p class="top-label">DÉTAIL DE LA SÉANCE</p>
                    <h2>${escapeHTML(session.name)}</h2>
                    <p>${formatDate(session.date)} · ${session.duration} minutes</p>
                </div>
                <button class="delete-button"
                    onclick="deleteSportSession('${session.id}')">Supprimer la séance</button>
            </div>

            ${session.type === "Cardio" ? `
                <div class="sport-detail-line">
                    <strong>${escapeHTML(session.cardio || "Cardio")}</strong>
                    <span>${session.distance ? session.distance + " km" : "Distance non renseignée"}</span>
                </div>
            ` : ""}

            ${session.notes ? `<p class="session-notes">${escapeHTML(session.notes)}</p>` : ""}

            ${session.type === "Musculation" ? `
                <h3>Exercices de la séance</h3>

                <form id="exercise-form" class="exercise-form">
                    <input id="exercise-name" placeholder="Nom de l'exercice" required>
                    <input id="exercise-sets" type="number" min="1" max="30"
                        placeholder="Séries" required>
                    <input id="exercise-reps" type="number" min="1" max="100"
                        placeholder="Répétitions" required>
                    <input id="exercise-weight" type="number" min="0" step="0.5"
                        placeholder="Charge (kg)" required>
                    <button class="primary-button" type="submit">Ajouter</button>
                </form>

                <div class="exercise-list">
                    ${session.exercises.length ? session.exercises.map((exercise, index) => `
                        <div class="exercise-item">
                            <div>
                                <strong>${escapeHTML(exercise.name)}</strong>
                                <small>${exercise.sets} séries · ${exercise.reps} répétitions · ${exercise.weight} kg</small>
                            </div>
                            <button class="delete-button"
                                onclick="deleteExercise('${session.id}', ${index})">✕</button>
                        </div>
                    `).join("") : `<p class="empty-message">Ajoute les exercices réalisés pendant cette séance.</p>`}
                </div>
            ` : ""}
        </section>
    `;
}

function addExercise(event) {
    event.preventDefault();

    const session = sportSessions.find(s => s.id === selectedSessionId);
    if (!session) return;

    session.exercises.push({
        name: $("#exercise-name").value.trim(),
        sets: Number($("#exercise-sets").value),
        reps: Number($("#exercise-reps").value),
        weight: Number($("#exercise-weight").value)
    });

    saveData("nova-sport-sessions", sportSessions);
    renderSport();
}

function deleteExercise(sessionId, index) {
    const session = sportSessions.find(s => s.id === sessionId);
    if (!session) return;

    session.exercises.splice(index, 1);
    saveData("nova-sport-sessions", sportSessions);
    renderSport();
}

function deleteSportSession(id) {
    sportSessions = sportSessions.filter(session => session.id !== id);
    selectedSessionId = null;
    saveData("nova-sport-sessions", sportSessions);
    renderSport();
}

function renderSportProgress() {
    const sessions = [...sportSessions].sort((a, b) => a.date.localeCompare(b.date));
    const lastSeven = sessions.slice(-7);
    const maxDuration = Math.max(1, ...lastSeven.map(s => Number(s.duration)));

    return `
        <section class="sport-panel progress-panel">
            <div class="section-heading">
                <div>
                    <h2>Ma progression</h2>
                    <p class="panel-description">Durée de tes 7 dernières séances enregistrées.</p>
                </div>
            </div>

            ${lastSeven.length ? `
                <div class="progress-chart">
                    ${lastSeven.map(session => `
                        <div class="progress-column">
                            <span class="progress-value">${session.duration} min</span>
                            <div class="progress-bar-bg">
                                <div class="progress-bar"
                                    style="height:${Math.max(5, Number(session.duration) / maxDuration * 100)}%">
                                </div>
                            </div>
                            <small>${new Date(session.date + "T12:00:00").toLocaleDateString("fr-FR", {
                                day: "2-digit", month: "2-digit"
                            })}</small>
                        </div>
                    `).join("")}
                </div>
            ` : `<p class="empty-message">Tes statistiques apparaîtront après tes premières séances.</p>`}
        </section>
    `;
}

// ==========================================
// PAGES EN CONSTRUCTION
// ==========================================

function renderPlaceholder() {
    const messages = {
        revisions: "Ton espace pour organiser tes révisions arrive bientôt.",
        repas: "Ton espace repas et recettes arrive bientôt.",
        objectifs: "Ton espace objectifs arrive bientôt."
    };

    $("#page-content").innerHTML = `
        <div class="placeholder-card">
            <div class="placeholder-icon">✦</div>
            <h2>Bientôt disponible</h2>
            <p>${messages[currentPage] || "Cette partie est en préparation."}</p>
        </div>
    `;
}

// ==========================================
// ASSISTANT NOVA (VERSION DÉMO)
// ==========================================

function renderAssistant() {
    $("#page-content").innerHTML = `
        <div class="chat-panel">
            <div class="chat-heading">
                <div class="nova-avatar">✦</div>
                <div>
                    <h2>NOVA IA</h2>
                    <p>Assistant de démonstration</p>
                </div>
            </div>

            <div id="chat-messages" class="chat-messages">
                <div class="chat-bubble bot">
                    Salut ! Je suis NOVA. Que souhaites-tu organiser aujourd'hui ?
                </div>
            </div>

            <form id="chat-form" class="chat-form">
                <input id="chat-input" placeholder="Écris ton message..." required>
                <button class="primary-button" type="submit">Envoyer</button>
            </form>
        </div>
    `;

    $("#chat-form").addEventListener("submit", event => {
        event.preventDefault();

        const input = $("#chat-input");
        const message = input.value.trim();
        if (!message) return;

        addChatMessage(message, "user");
        input.value = "";

        setTimeout(() => {
            addChatMessage(
                "Je suis encore en version démo. L'intelligence artificielle complète sera ajoutée dans une prochaine étape !",
                "bot"
            );
        }, 400);
    });
}

function addChatMessage(message, sender) {
    const messages = $("#chat-messages");
    const bubble = document.createElement("div");
    bubble.className = `chat-bubble ${sender}`;
    bubble.textContent = message;
    messages.appendChild(bubble);
    messages.scrollTop = messages.scrollHeight;
}

// ==========================================
// OUTILS
// ==========================================

function formatDate(date) {
    if (!date) return "";
    return new Date(date + "T12:00:00").toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

function formatDuration(minutes) {
    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;

    if (hours === 0) return `${remaining} min`;
    if (remaining === 0) return `${hours} h`;
    return `${hours} h ${remaining} min`;
}

// ==========================================
// DÉMARRAGE
// ==========================================

document.addEventListener("submit", event => {
    if (event.target.id === "exercise-form") {
        addExercise(event);
    }
});

navigate("accueil");
