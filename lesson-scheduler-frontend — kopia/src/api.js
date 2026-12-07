
const API_URL = "https://localhost:7092";

async function getErrorMessage(response, fallback) {
    const message = await response.text();

    if (response.status === 401) {
        return "Sesja wygasła lub nie jesteś zalogowany. Zaloguj się ponownie.";
    }

    if (response.status === 403) {
        return "Nie masz uprawnień do wykonania tej operacji.";
    }

    if (response.status === 409) {
        return message || "Termin koliduje z inną lekcją lub rezerwacją.";
    }

    return message || `${fallback} (${response.status}).`;
}

async function parseJsonResponse(response, fallback) {
    if (!response.ok) {
        throw new Error(await getErrorMessage(response, fallback));
    }

    if (response.status === 204) {
        return null;
    }

    const text = await response.text();
    return text ? JSON.parse(text) : null;
}

// Pobierz publiczny katalog lekcji
export async function getLessons() {
    const response = await fetch(`${API_URL}/api/Lessons`);
    return parseJsonResponse(response, "Nie udało się pobrać lekcji");
}

// Rejestracja użytkownika
export async function registerUser(email, password) {
    const response = await fetch(`${API_URL}/api/registration/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
    });

    return parseJsonResponse(response, "Rejestracja nie powiodła się");
}

// Logowanie użytkownika
export async function loginUser(email, password) {
    const response = await fetch(`${API_URL}/login?useCookies=false`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            email,
            password,
            twoFactorCode: "",
            twoFactorRecoveryCode: "",
        }),
    });

    if (!response.ok) {
        if (response.status === 401) {
            throw new Error("Nieprawidłowy adres e-mail lub hasło.");
        }

        throw new Error(
            await getErrorMessage(response, "Logowanie nie powiodło się")
        );
    }

    return response.json();
}

// Pobierz dane i role zalogowanego użytkownika
export async function getCurrentUser(accessToken) {
    const response = await fetch(`${API_URL}/api/account/me`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });

    return parseJsonResponse(
        response,
        "Nie udało się pobrać danych konta"
    );
}

// Dodaj nową lekcję
export async function createLesson(lesson, accessToken) {
    const response = await fetch(`${API_URL}/api/Lessons`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(lesson),
    });

    return parseJsonResponse(
        response,
        "Nie udało się utworzyć lekcji"
    );
}

// Pobierz lekcje nauczyciela lub wszystkie lekcje administratora
export async function getMyLessons(accessToken) {
    const response = await fetch(`${API_URL}/api/Lessons/mine`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });

    return parseJsonResponse(
        response,
        "Nie udało się pobrać Twoich lekcji"
    );
}

// Edytuj lekcję
export async function updateLesson(lessonId, lesson, accessToken) {
    const response = await fetch(`${API_URL}/api/Lessons/${lessonId}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
            ...lesson,
            id: lessonId,
        }),
    });

    return parseJsonResponse(
        response,
        "Nie udało się zapisać zmian w lekcji"
    );
}

// Usuń lekcję
export async function deleteLesson(lessonId, accessToken) {
    const response = await fetch(`${API_URL}/api/Lessons/${lessonId}`, {
        method: "DELETE",
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });

    if (!response.ok) {
        throw new Error(
            await getErrorMessage(response, "Nie udało się usunąć lekcji")
        );
    }

    return true;
}

// Zarezerwuj lekcję
export async function createBooking(lessonId, accessToken) {
    const response = await fetch(`${API_URL}/api/Bookings/${lessonId}`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });

    return parseJsonResponse(
        response,
        "Nie udało się zarezerwować lekcji"
    );
}

// Pobierz rezerwacje zalogowanego ucznia
export async function getMyBookings(accessToken) {
    const response = await fetch(`${API_URL}/api/Bookings/my`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });

    return parseJsonResponse(
        response,
        "Nie udało się pobrać rezerwacji"
    );
}

// Anuluj własną rezerwację
export async function cancelBooking(bookingId, accessToken) {
    const response = await fetch(`${API_URL}/api/Bookings/${bookingId}`, {
        method: "DELETE",
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });

    if (!response.ok) {
        throw new Error(
            await getErrorMessage(response, "Nie udało się anulować rezerwacji")
        );
    }

    return true;
}
