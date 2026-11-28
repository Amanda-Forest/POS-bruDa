// ======================================================
// CONTROLLERS / Notifications.js
// Système de notifications UX pour SOFT-VANN
// ======================================================

function showNotification(message, type = "info", duration = 3000) {

    // Créer le conteneur s'il n'existe pas
    let container = document.querySelector(".soft-notifications");

    if (!container) {
        container = document.createElement("div");
        container.className = "soft-notifications";
        document.body.appendChild(container);
    }

    // Créer la notification
    const notification = document.createElement("div");

    notification.className = `soft-notification soft-notification-${type}`;

    notification.innerHTML = `
        <span class="soft-notification-icon"></span>
        <span class="soft-notification-message">
            ${message}
        </span>
        <button type="button" class="soft-notification-close">
            &times;
        </button>
    `;

    container.appendChild(notification);

    // Affichage
    requestAnimationFrame(() => {
        notification.classList.add("show");
    });

    // Bouton fermer
    const closeButton = notification.querySelector(
        ".soft-notification-close"
    );

    closeButton.addEventListener("click", () => {
        removeNotification(notification);
    });

    // Suppression automatique
    const timer = setTimeout(() => {
        removeNotification(notification);
    }, duration);

    // Évite que le timer continue si l'utilisateur ferme manuellement
    closeButton.addEventListener("click", () => {
        clearTimeout(timer);
    });
}


// ======================================================
// SUPPRIMER UNE NOTIFICATION
// ======================================================

function removeNotification(notification) {

    if (!notification) return;

    notification.classList.remove("show");

    setTimeout(() => {

        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }

    }, 250);
}


// ======================================================
// API PUBLIQUE
// ======================================================

const notify = {

    success(message, duration = 3000) {
        showNotification(message, "success", duration);
    },

    error(message, duration = 5000) {
        showNotification(message, "error", duration);
    },

    warning(message, duration = 4000) {
        showNotification(message, "warning", duration);
    },

    info(message, duration = 3000) {
        showNotification(message, "info", duration);
    }
};


// ======================================================
// EXPORT
// ======================================================

export {
    notify,
    showNotification,
    removeNotification
};