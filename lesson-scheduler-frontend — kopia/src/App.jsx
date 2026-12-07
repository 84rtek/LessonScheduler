
import { useEffect, useState } from "react";
import {
    getLessons,
    loginUser,
    registerUser,
    createBooking,
    getMyBookings,
    cancelBooking,
    createLesson,
    getCurrentUser,
    getMyLessons,
    updateLesson,
    deleteLesson,
} from "./api";
import "./App.css";

function App() {
    const [lessons, setLessons] = useState([]);
    const [search, setSearch] = useState("");
    const [selectedLanguage, setSelectedLanguage] = useState("Wszystkie");
    const [selectedLevel, setSelectedLevel] = useState("Wszystkie");
    const [selectedLessonType, setSelectedLessonType] = useState("Wszystkie");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [authMode, setAuthMode] = useState(null);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [authMessage, setAuthMessage] = useState("");
    const [authError, setAuthError] = useState("");
    const [authLoading, setAuthLoading] = useState(false);

    const [accessToken, setAccessToken] = useState(
        () => sessionStorage.getItem("accessToken") || ""
    );
    const [currentUser, setCurrentUser] = useState(null);
    const [accountLoading, setAccountLoading] = useState(false);

    const [lessonForm, setLessonForm] = useState({
        title: "",
        description: "",
        language: "Angielski",
        level: "A1",
        lessonType: "Indywidualne",
        startTime: "",
        endTime: "",
        price: "50",
        isAvailable: true,
    });
    const [lessonFormError, setLessonFormError] = useState("");
    const [lessonFormMessage, setLessonFormMessage] = useState("");
    const [lessonFormLoading, setLessonFormLoading] = useState(false);

    const [myLessons, setMyLessons] = useState([]);
    const [myLessonsLoading, setMyLessonsLoading] = useState(false);
    const [myLessonsError, setMyLessonsError] = useState("");
    const [myLessonsMessage, setMyLessonsMessage] = useState("");
    const [editingLessonId, setEditingLessonId] = useState(null);
    const [editLessonForm, setEditLessonForm] = useState(null);
    const [editLessonError, setEditLessonError] = useState("");
    const [editLessonLoading, setEditLessonLoading] = useState(false);
    const [deleteLessonLoadingId, setDeleteLessonLoadingId] = useState(null);

    const [bookingLoadingId, setBookingLoadingId] = useState(null);
    const [bookingMessage, setBookingMessage] = useState(null);
    const [bookingError, setBookingError] = useState(null);

    const [myBookings, setMyBookings] = useState([]);
    const [bookingsLoading, setBookingsLoading] = useState(false);
    const [bookingsError, setBookingsError] = useState("");
    const [cancelLoadingId, setCancelLoadingId] = useState(null);
    const [cancelMessage, setCancelMessage] = useState("");

    useEffect(() => {
        getLessons()
            .then(setLessons)
            .catch((err) =>
                setError(err.message || "Nie udało się pobrać lekcji.")
            )
            .finally(() => setLoading(false));
    }, []);

    async function loadMyBookings(token = accessToken) {
        if (!token) {
            setMyBookings([]);
            return;
        }

        setBookingsLoading(true);
        setBookingsError("");

        try {
            const data = await getMyBookings(token);
            setMyBookings(data);
        } catch (err) {
            setBookingsError(
                err.message || "Nie udało się pobrać rezerwacji."
            );
        } finally {
            setBookingsLoading(false);
        }
    }

    async function loadMyLessons(token = accessToken) {
        if (!token) {
            setMyLessons([]);
            return;
        }

        setMyLessonsLoading(true);
        setMyLessonsError("");

        try {
            const data = await getMyLessons(token);
            setMyLessons(data);
        } catch (err) {
            setMyLessonsError(
                err.message || "Nie udało się pobrać Twoich lekcji."
            );
        } finally {
            setMyLessonsLoading(false);
        }
    }

    useEffect(() => {
        if (accessToken) {
            loadMyBookings(accessToken);
            setAccountLoading(true);
            getCurrentUser(accessToken)
                .then((user) => {
                    setCurrentUser(user);
                    if (user?.roles?.some((role) => role === "Teacher" || role === "Admin")) {
                        loadMyLessons(accessToken);
                    } else {
                        setMyLessons([]);
                    }
                })
                .catch(() => {
                    setCurrentUser(null);
                    setMyLessons([]);
                })
                .finally(() => setAccountLoading(false));
        } else {
            setMyBookings([]);
            setCurrentUser(null);
            setMyLessons([]);
            setMyLessonsError("");
        }
    }, [accessToken]);

    function formatDate(value) {
        if (!value) return "Brak terminu";

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? "Nieprawidłowa data"
            : date.toLocaleDateString("pl-PL", {
                day: "numeric",
                month: "long",
                year: "numeric",
            });
    }

    function formatTime(value) {
        if (!value) return "--:--";

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? "--:--"
            : date.toLocaleTimeString("pl-PL", {
                hour: "2-digit",
                minute: "2-digit",
            });
    }

    function openAuth(mode) {
        setAuthMode(mode);
        setAuthMessage("");
        setAuthError("");
        setPassword("");
    }

    async function handleAuthSubmit(event) {
        event.preventDefault();
        setAuthLoading(true);
        setAuthMessage("");
        setAuthError("");

        try {
            if (authMode === "register") {
                await registerUser(email, password);

                setAuthMessage(
                    "Konto zostało utworzone. Możesz teraz zalogować się."
                );
                setAuthMode("login");
                setPassword("");
            } else {
                const result = await loginUser(email, password);

                if (!result.accessToken) {
                    throw new Error("API nie zwróciło tokenu dostępu.");
                }

                sessionStorage.setItem("accessToken", result.accessToken);
                setAccessToken(result.accessToken);
                setAuthMode(null);
                setPassword("");
                setAuthMessage("");
                setAuthError("");

                alert("Zalogowano pomyślnie!");
            }
        } catch (err) {
            setAuthError(err.message || "Wystąpił błąd.");
        } finally {
            setAuthLoading(false);
        }
    }

    function handleLessonFormChange(event) {
        const { name, value, type, checked } = event.target;
        setLessonForm((current) => ({
            ...current,
            [name]: type === "checkbox" ? checked : value,
        }));
    }

    async function handleCreateLesson(event) {
        event.preventDefault();
        setLessonFormError("");
        setLessonFormMessage("");

        if (!accessToken) {
            setLessonFormError("Zaloguj się ponownie, aby dodać lekcję.");
            return;
        }

        if (new Date(lessonForm.endTime) <= new Date(lessonForm.startTime)) {
            setLessonFormError("Termin zakończenia musi być późniejszy niż rozpoczęcia.");
            return;
        }

        if (Number(lessonForm.price) < 0 || lessonForm.price === "") {
            setLessonFormError("Cena nie może być ujemna ani pusta.");
            return;
        }

        setLessonFormLoading(true);

        try {
            const payload = {
                title: lessonForm.title.trim(),
                description: lessonForm.description.trim(),
                language: lessonForm.language,
                level: lessonForm.level,
                lessonType: lessonForm.lessonType,
                startTime: lessonForm.startTime,
                endTime: lessonForm.endTime,
                price: Number(lessonForm.price),
                isAvailable: lessonForm.isAvailable,
            };

            await createLesson(payload, accessToken);
            const refreshedLessons = await getLessons();
            setLessons(refreshedLessons);
            if (currentUser?.roles?.some((role) => role === "Teacher" || role === "Admin")) {
                await loadMyLessons(accessToken);
            }
            setLessonFormMessage("Lekcja została dodana do katalogu.");
            setLessonForm({
                title: "",
                description: "",
                language: "Angielski",
                level: "A1",
                lessonType: "Indywidualne",
                startTime: "",
                endTime: "",
                price: "50",
                isAvailable: true,
            });
        } catch (err) {
            setLessonFormError(err.message || "Nie udało się dodać lekcji.");
        } finally {
            setLessonFormLoading(false);
        }
    }

    function toDateTimeLocal(value) {
        if (!value) return "";
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "";
        const pad = (number) => String(number).padStart(2, "0");
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
    }

    function startEditingLesson(lesson) {
        setEditingLessonId(lesson.id);
        setEditLessonError("");
        setMyLessonsMessage("");
        setEditLessonForm({
            id: lesson.id,
            title: lesson.title || "",
            description: lesson.description || "",
            language: lesson.language || "Angielski",
            level: lesson.level || "A1",
            lessonType: lesson.lessonType || "Indywidualne",
            startTime: toDateTimeLocal(lesson.startTime),
            endTime: toDateTimeLocal(lesson.endTime),
            price: String(lesson.price ?? 0),
            isAvailable: Boolean(lesson.isAvailable),
        });
    }

    function handleEditLessonFormChange(event) {
        const { name, value, type, checked } = event.target;
        setEditLessonForm((current) => ({
            ...current,
            [name]: type === "checkbox" ? checked : value,
        }));
    }

    async function handleUpdateLesson(event) {
        event.preventDefault();
        if (!editLessonForm || !accessToken) {
            setEditLessonError("Zaloguj się ponownie, aby edytować lekcję.");
            return;
        }

        setEditLessonError("");
        setMyLessonsMessage("");

        if (new Date(editLessonForm.endTime) <= new Date(editLessonForm.startTime)) {
            setEditLessonError("Termin zakończenia musi być późniejszy niż rozpoczęcia.");
            return;
        }

        if (editLessonForm.price === "" || Number(editLessonForm.price) < 0) {
            setEditLessonError("Cena nie może być ujemna ani pusta.");
            return;
        }

        setEditLessonLoading(true);
        try {
            const payload = {
                id: editLessonForm.id,
                title: editLessonForm.title.trim(),
                description: editLessonForm.description.trim(),
                language: editLessonForm.language,
                level: editLessonForm.level,
                lessonType: editLessonForm.lessonType,
                startTime: editLessonForm.startTime,
                endTime: editLessonForm.endTime,
                price: Number(editLessonForm.price),
                isAvailable: editLessonForm.isAvailable,
            };

            await updateLesson(editingLessonId, payload, accessToken);
            const [catalogLessons] = await Promise.all([
                getLessons(),
                loadMyLessons(accessToken),
            ]);
            setLessons(catalogLessons);
            setEditingLessonId(null);
            setEditLessonForm(null);
            setMyLessonsMessage("Zmiany w lekcji zostały zapisane.");
        } catch (err) {
            setEditLessonError(err.message || "Nie udało się zapisać zmian.");
        } finally {
            setEditLessonLoading(false);
        }
    }

    async function handleDeleteLesson(lesson) {
        const confirmed = window.confirm(
            `Czy na pewno chcesz usunąć lekcję „${lesson.title}”?`
        );
        if (!confirmed) return;

        setDeleteLessonLoadingId(lesson.id);
        setMyLessonsError("");
        setMyLessonsMessage("");

        try {
            await deleteLesson(lesson.id, accessToken);
            setMyLessons((current) => current.filter((item) => item.id !== lesson.id));
            const catalogLessons = await getLessons();
            setLessons(catalogLessons);
            if (editingLessonId === lesson.id) {
                setEditingLessonId(null);
                setEditLessonForm(null);
            }
            setMyLessonsMessage("Lekcja została usunięta.");
        } catch (err) {
            setMyLessonsError(err.message || "Nie udało się usunąć lekcji.");
        } finally {
            setDeleteLessonLoadingId(null);
        }
    }

    function logout() {
        sessionStorage.removeItem("accessToken");
        setAccessToken("");
        setCurrentUser(null);
        setMyBookings([]);
        setBookingMessage(null);
        setBookingError(null);
        setBookingsError("");
        setCancelMessage("");
        setAuthMessage("");

        alert("Wylogowano.");
    }

    async function handleBooking(lessonId) {
        setBookingMessage(null);
        setBookingError(null);

        if (!accessToken) {
            openAuth("login");
            setAuthError("Zaloguj się, aby zarezerwować lekcję.");
            return;
        }

        setBookingLoadingId(lessonId);

        try {
            await createBooking(lessonId, accessToken);

            setBookingMessage({
                lessonId,
                text: "Lekcja została zarezerwowana.",
            });

            await loadMyBookings(accessToken);
        } catch (err) {
            setBookingError({
                lessonId,
                text: err.message || "Nie udało się zarezerwować lekcji.",
            });
        } finally {
            setBookingLoadingId(null);
        }
    }

    async function handleCancelBooking(bookingId) {
        const confirmed = window.confirm(
            "Czy na pewno chcesz anulować tę rezerwację?"
        );

        if (!confirmed) return;

        setCancelLoadingId(bookingId);
        setCancelMessage("");
        setBookingsError("");

        try {
            await cancelBooking(bookingId, accessToken);

            setMyBookings((current) =>
                current.filter((booking) => booking.id !== bookingId)
            );

            setCancelMessage("Rezerwacja została anulowana.");
        } catch (err) {
            setBookingsError(
                err.message || "Nie udało się anulować rezerwacji."
            );
        } finally {
            setCancelLoadingId(null);
        }
    }

    const filteredLessons = lessons.filter((lesson) => {
        const title = (lesson.title || "").toLowerCase();
        const description = (lesson.description || "").toLowerCase();
        const language = (lesson.language || "Angielski").toLowerCase();
        const level = (lesson.level || "A1").toLowerCase();
        const lessonType = (lesson.lessonType || "Indywidualne").toLowerCase();
        const query = search.trim().toLowerCase();

        const matchesSearch =
            !query ||
            title.includes(query) ||
            description.includes(query) ||
            language.includes(query) ||
            level.includes(query) ||
            lessonType.includes(query);

        const matchesLanguage =
            selectedLanguage === "Wszystkie" ||
            language === selectedLanguage.toLowerCase();

        const matchesLevel =
            selectedLevel === "Wszystkie" ||
            level === selectedLevel.toLowerCase();

        const matchesLessonType =
            selectedLessonType === "Wszystkie" ||
            lessonType === selectedLessonType.toLowerCase();

        return matchesSearch && matchesLanguage && matchesLevel && matchesLessonType;
    });

    const hasActiveFilters =
        search.trim() !== "" ||
        selectedLanguage !== "Wszystkie" ||
        selectedLevel !== "Wszystkie" ||
        selectedLessonType !== "Wszystkie";

    function resetFilters() {
        setSearch("");
        setSelectedLanguage("Wszystkie");
        setSelectedLevel("Wszystkie");
        setSelectedLessonType("Wszystkie");
    }

    return (
        <div className="app">
            <header className="navbar">
                <a className="brand" href="#">
                    <span className="brand-icon">L</span>
                    LessonScheduler
                </a>

                <nav className="nav-links">
                    <a href="#lessons">Lekcje</a>
                    {currentUser?.roles?.some((role) => role === "Teacher" || role === "Admin") && (
                        <a href="#my-lessons">Moje lekcje</a>
                    )}
                    {currentUser?.roles?.includes("Student") && (
                        <a href="#my-bookings">Moje rezerwacje</a>
                    )}
                    <a href="#about">O platformie</a>
                </nav>

                <div className="nav-actions">
                    {accessToken ? (
                        <button
                            className="button button-light"
                            onClick={logout}
                        >
                            Wyloguj się
                        </button>
                    ) : (
                        <>
                            <button
                                className="button button-light"
                                onClick={() => openAuth("login")}
                            >
                                Zaloguj się
                            </button>

                            <button
                                className="button button-primary"
                                onClick={() => openAuth("register")}
                            >
                                Załóż konto
                            </button>
                        </>
                    )}
                </div>
            </header>

            <main>
                <section className="hero">
                    <div className="hero-content">
                        <span className="eyebrow">
                            WIEDZA NA WYCIĄGNIĘCIE RĘKI
                        </span>

                        <h1>
                            Znajdź lekcję.
                            <br />
                            <span>Rozwijaj swoje możliwości.</span>
                        </h1>

                        <p>
                            Wybierz zajęcia dopasowane do swoich potrzeb, poznaj
                            nauczycieli i zaplanuj kolejny krok w swojej edukacji.
                        </p>

                        <a
                            className="button button-primary hero-button"
                            href="#lessons"
                        >
                            Przeglądaj lekcje{" "}
                            <span aria-hidden="true">→</span>
                        </a>

                        <div className="hero-note">
                            <span className="status-dot" />
                            Odkrywaj zajęcia i planuj naukę w jednym miejscu
                        </div>
                    </div>

                    <div className="hero-card">
                        <div className="hero-card-top">
                            <span className="mini-label">TWÓJ ROZWÓJ</span>
                            <span className="sparkle">✳</span>
                        </div>

                        <div className="hero-illustration">
                            <div className="orbit orbit-one" />
                            <div className="orbit orbit-two" />
                            <div className="book">✦</div>
                            <div className="floating-tag tag-one">
                                Matematyka
                            </div>
                            <div className="floating-tag tag-two">
                                Języki obce
                            </div>
                            <div className="floating-tag tag-three">
                                Programowanie
                            </div>
                        </div>

                        <div className="hero-card-bottom">
                            <div>
                                <strong>Twój następny krok</strong>
                                <p>Wiedza zaczyna się od jednej lekcji.</p>
                            </div>
                            <span className="arrow-circle">↗</span>
                        </div>
                    </div>
                </section>

                {currentUser?.roles?.some((role) => role === "Teacher" || role === "Admin") && (
                    <section className="lessons-section" id="manage-lessons">
                        <div className="section-heading">
                            <div>
                                <span className="eyebrow">PANEL NAUCZYCIELA</span>
                                <h2>Dodaj nową lekcję</h2>
                                <p>Uzupełnij informacje o zajęciach, aby pojawiły się w katalogu.</p>
                            </div>
                        </div>

                        <form className="lesson-form" onSubmit={handleCreateLesson}>
                            <div className="lesson-form-grid">
                                <div className="lesson-form-field lesson-form-wide">
                                    <label htmlFor="lesson-title">Tytuł lekcji</label>
                                    <input id="lesson-title" name="title" value={lessonForm.title}
                                        onChange={handleLessonFormChange} placeholder="Np. Angielski — konwersacje"
                                        required maxLength={120} />
                                </div>

                                <div className="lesson-form-field lesson-form-wide">
                                    <label htmlFor="lesson-description">Opis</label>
                                    <textarea id="lesson-description" name="description" value={lessonForm.description}
                                        onChange={handleLessonFormChange} placeholder="Opisz zakres i cel zajęć"
                                        rows={3} maxLength={1000} />
                                </div>

                                <div className="lesson-form-field">
                                    <label htmlFor="lesson-language">Język</label>
                                    <select id="lesson-language" name="language" value={lessonForm.language}
                                        onChange={handleLessonFormChange}>
                                        <option>Angielski</option>
                                        <option>Niemiecki</option>
                                        <option>Hiszpański</option>
                                        <option>Francuski</option>
                                        <option>Włoski</option>
                                        <option>Polski</option>
                                        <option>Inny</option>
                                    </select>
                                </div>

                                <div className="lesson-form-field">
                                    <label htmlFor="lesson-level">Poziom CEFR</label>
                                    <select id="lesson-level" name="level" value={lessonForm.level}
                                        onChange={handleLessonFormChange}>
                                        <option>A1</option><option>A2</option><option>B1</option>
                                        <option>B2</option><option>C1</option><option>C2</option>
                                        <option>Wszystkie poziomy</option>
                                    </select>
                                </div>

                                <div className="lesson-form-field">
                                    <label htmlFor="lesson-type">Typ zajęć</label>
                                    <select id="lesson-type" name="lessonType" value={lessonForm.lessonType}
                                        onChange={handleLessonFormChange}>
                                        <option>Indywidualne</option>
                                        <option>Grupowe</option>
                                    </select>
                                </div>

                                <div className="lesson-form-field">
                                    <label htmlFor="lesson-price">Cena (zł)</label>
                                    <input id="lesson-price" name="price" type="number" min="0" step="0.01"
                                        value={lessonForm.price} onChange={handleLessonFormChange} required />
                                </div>

                                <div className="lesson-form-field">
                                    <label htmlFor="lesson-start">Początek zajęć</label>
                                    <input id="lesson-start" name="startTime" type="datetime-local"
                                        value={lessonForm.startTime} onChange={handleLessonFormChange} required />
                                </div>

                                <div className="lesson-form-field">
                                    <label htmlFor="lesson-end">Koniec zajęć</label>
                                    <input id="lesson-end" name="endTime" type="datetime-local"
                                        value={lessonForm.endTime} onChange={handleLessonFormChange} required />
                                </div>
                            </div>

                            <label className="lesson-form-checkbox">
                                <input type="checkbox" name="isAvailable" checked={lessonForm.isAvailable}
                                    onChange={handleLessonFormChange} />
                                Lekcja dostępna do rezerwacji
                            </label>

                            {lessonFormError && <p className="auth-error" role="alert">{lessonFormError}</p>}
                            {lessonFormMessage && <p className="auth-success" role="status">{lessonFormMessage}</p>}

                            <button className="button button-primary" type="submit" disabled={lessonFormLoading || accountLoading}>
                                {lessonFormLoading ? "Dodaję lekcję..." : "Dodaj lekcję"}
                            </button>
                        </form>
                    </section>
                )}

                {currentUser?.roles?.some((role) => role === "Teacher" || role === "Admin") && (
                    <section className="lessons-section" id="my-lessons">
                        <div className="section-heading">
                            <div>
                                <span className="eyebrow">ZARZĄDZANIE ZAJĘCIAMI</span>
                                <h2>Moje lekcje</h2>
                                <p>Edytuj szczegóły zajęć lub usuń nieaktualne pozycje.</p>
                            </div>
                            <button
                                className="button button-light"
                                type="button"
                                onClick={() => loadMyLessons()}
                                disabled={myLessonsLoading}
                            >
                                {myLessonsLoading ? "Odświeżam..." : "Odśwież listę"}
                            </button>
                        </div>

                        {myLessonsMessage && <p className="auth-success" role="status">{myLessonsMessage}</p>}
                        {myLessonsError && <p className="auth-error" role="alert">{myLessonsError}</p>}
                        {myLessonsLoading && myLessons.length === 0 && <p className="empty-state">Ładowanie Twoich lekcji...</p>}

                        {!myLessonsLoading && !myLessonsError && myLessons.length === 0 && (
                            <div className="empty-state">
                                <h3>Nie masz jeszcze własnych lekcji</h3>
                                <p>Dodaj lekcję w formularzu powyżej, a pojawi się tutaj.</p>
                            </div>
                        )}

                        <div className="lesson-grid">
                            {myLessons.map((lesson) => (
                                <article className="lesson-card" key={lesson.id}>
                                    <div className="lesson-card-content">
                                        <span className="eyebrow">LEKCJA #{lesson.id}</span>
                                        <h3>{lesson.title}</h3>
                                        <div className="lesson-tags">
                                            <span className="lesson-tag">{lesson.language || "Angielski"}</span>
                                            <span className="lesson-tag">Poziom {lesson.level || "A1"}</span>
                                            <span className="lesson-tag">{lesson.lessonType || "Indywidualne"}</span>
                                            <span className="lesson-tag">{lesson.isAvailable ? "Dostępna" : "Niedostępna"}</span>
                                        </div>
                                        <p className="lesson-description">{lesson.description || "Brak opisu lekcji."}</p>
                                        <div className="lesson-meta">
                                            <span>▦ {formatDate(lesson.startTime)}</span>
                                            <span>◷ {formatTime(lesson.startTime)}–{formatTime(lesson.endTime)}</span>
                                        </div>
                                        <div className="lesson-card-footer">
                                            <div className="price">
                                                <strong>{Number(lesson.price).toLocaleString("pl-PL")} zł</strong>
                                                <span>/ lekcja</span>
                                            </div>
                                            <div className="lesson-manage-actions">
                                                <button
                                                    className="button button-light"
                                                    type="button"
                                                    onClick={() => startEditingLesson(lesson)}
                                                >
                                                    Edytuj
                                                </button>
                                                <button
                                                    className="button button-primary"
                                                    type="button"
                                                    onClick={() => handleDeleteLesson(lesson)}
                                                    disabled={deleteLessonLoadingId !== null}
                                                >
                                                    {deleteLessonLoadingId === lesson.id ? "Usuwam..." : "Usuń"}
                                                </button>
                                            </div>
                                        </div>

                                        {editingLessonId === lesson.id && editLessonForm && (
                                            <form className="lesson-form lesson-edit-form" onSubmit={handleUpdateLesson}>
                                                <h3>Edytuj lekcję</h3>
                                                <div className="lesson-form-grid">
                                                    <div className="lesson-form-field lesson-form-wide">
                                                        <label htmlFor={`edit-title-${lesson.id}`}>Tytuł lekcji</label>
                                                        <input id={`edit-title-${lesson.id}`} name="title" value={editLessonForm.title} onChange={handleEditLessonFormChange} required maxLength={120} />
                                                    </div>
                                                    <div className="lesson-form-field lesson-form-wide">
                                                        <label htmlFor={`edit-description-${lesson.id}`}>Opis</label>
                                                        <textarea id={`edit-description-${lesson.id}`} name="description" value={editLessonForm.description} onChange={handleEditLessonFormChange} rows={3} maxLength={1000} />
                                                    </div>
                                                    <div className="lesson-form-field">
                                                        <label htmlFor={`edit-language-${lesson.id}`}>Język</label>
                                                        <select id={`edit-language-${lesson.id}`} name="language" value={editLessonForm.language} onChange={handleEditLessonFormChange}>
                                                            <option>Angielski</option><option>Niemiecki</option><option>Hiszpański</option><option>Francuski</option><option>Włoski</option><option>Polski</option><option>Inny</option>
                                                        </select>
                                                    </div>
                                                    <div className="lesson-form-field">
                                                        <label htmlFor={`edit-level-${lesson.id}`}>Poziom CEFR</label>
                                                        <select id={`edit-level-${lesson.id}`} name="level" value={editLessonForm.level} onChange={handleEditLessonFormChange}>
                                                            <option>A1</option><option>A2</option><option>B1</option><option>B2</option><option>C1</option><option>C2</option><option>Wszystkie poziomy</option>
                                                        </select>
                                                    </div>
                                                    <div className="lesson-form-field">
                                                        <label htmlFor={`edit-type-${lesson.id}`}>Typ zajęć</label>
                                                        <select id={`edit-type-${lesson.id}`} name="lessonType" value={editLessonForm.lessonType} onChange={handleEditLessonFormChange}>
                                                            <option>Indywidualne</option><option>Grupowe</option>
                                                        </select>
                                                    </div>
                                                    <div className="lesson-form-field">
                                                        <label htmlFor={`edit-price-${lesson.id}`}>Cena (zł)</label>
                                                        <input id={`edit-price-${lesson.id}`} name="price" type="number" min="0" step="0.01" value={editLessonForm.price} onChange={handleEditLessonFormChange} required />
                                                    </div>
                                                    <div className="lesson-form-field">
                                                        <label htmlFor={`edit-start-${lesson.id}`}>Początek zajęć</label>
                                                        <input id={`edit-start-${lesson.id}`} name="startTime" type="datetime-local" value={editLessonForm.startTime} onChange={handleEditLessonFormChange} required />
                                                    </div>
                                                    <div className="lesson-form-field">
                                                        <label htmlFor={`edit-end-${lesson.id}`}>Koniec zajęć</label>
                                                        <input id={`edit-end-${lesson.id}`} name="endTime" type="datetime-local" value={editLessonForm.endTime} onChange={handleEditLessonFormChange} required />
                                                    </div>
                                                </div>
                                                <label className="lesson-form-checkbox">
                                                    <input type="checkbox" name="isAvailable" checked={editLessonForm.isAvailable} onChange={handleEditLessonFormChange} />
                                                    Lekcja dostępna do rezerwacji
                                                </label>
                                                {editLessonError && <p className="auth-error" role="alert">{editLessonError}</p>}
                                                <div className="lesson-manage-actions">
                                                    <button className="button button-primary" type="submit" disabled={editLessonLoading}>
                                                        {editLessonLoading ? "Zapisuję..." : "Zapisz zmiany"}
                                                    </button>
                                                    <button className="button button-light" type="button" onClick={() => { setEditingLessonId(null); setEditLessonForm(null); setEditLessonError(""); }}>
                                                        Anuluj
                                                    </button>
                                                </div>
                                            </form>
                                        )}
                                    </div>
                                </article>
                            ))}
                        </div>
                    </section>
                )}

                <section className="lessons-section" id="lessons">
                    <div className="section-heading">
                        <div>
                            <span className="eyebrow">KATALOG ZAJĘĆ</span>
                            <h2>Znajdź swoją lekcję</h2>
                            <p>
                                Przeglądaj dostępne zajęcia i wybierz coś dla siebie.
                            </p>
                        </div>

                        <span className="lesson-count">
                            {loading
                                ? "Ładowanie..."
                                : `${filteredLessons.length} lekcji`}
                        </span>
                    </div>

                    <div className="filters lesson-catalog-filters">
                        <div className="search-box">
                            <span aria-hidden="true">⌕</span>
                            <input
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Szukaj lekcji..."
                                aria-label="Szukaj lekcji"
                            />
                        </div>

                        <div className="lesson-filter-controls">
                            <label className="lesson-filter-field">
                                <span>Język</span>
                                <select
                                    value={selectedLanguage}
                                    onChange={(event) => setSelectedLanguage(event.target.value)}
                                    aria-label="Filtruj według języka"
                                >
                                    <option value="Wszystkie">Wszystkie języki</option>
                                    <option value="Angielski">Angielski</option>
                                    <option value="Niemiecki">Niemiecki</option>
                                    <option value="Hiszpański">Hiszpański</option>
                                    <option value="Francuski">Francuski</option>
                                    <option value="Włoski">Włoski</option>
                                    <option value="Polski">Polski</option>
                                    <option value="Inny">Inny</option>
                                </select>
                            </label>

                            <label className="lesson-filter-field">
                                <span>Poziom CEFR</span>
                                <select
                                    value={selectedLevel}
                                    onChange={(event) => setSelectedLevel(event.target.value)}
                                    aria-label="Filtruj według poziomu CEFR"
                                >
                                    <option value="Wszystkie">Wszystkie poziomy</option>
                                    <option value="A1">A1 — początkujący</option>
                                    <option value="A2">A2 — podstawowy</option>
                                    <option value="B1">B1 — średnio zaawansowany</option>
                                    <option value="B2">B2 — wyższy średnio zaawansowany</option>
                                    <option value="C1">C1 — zaawansowany</option>
                                    <option value="C2">C2 — biegły</option>
                                    <option value="Wszystkie poziomy">Wszystkie poziomy</option>
                                </select>
                            </label>

                            <label className="lesson-filter-field">
                                <span>Typ zajęć</span>
                                <select
                                    value={selectedLessonType}
                                    onChange={(event) => setSelectedLessonType(event.target.value)}
                                    aria-label="Filtruj według typu zajęć"
                                >
                                    <option value="Wszystkie">Wszystkie typy</option>
                                    <option value="Indywidualne">Indywidualne</option>
                                    <option value="Grupowe">Grupowe</option>
                                </select>
                            </label>

                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    className="button button-light lesson-filter-reset"
                                    onClick={resetFilters}
                                >
                                    Wyczyść filtry
                                </button>
                            )}
                        </div>
                    </div>

                    {loading && (
                        <p className="empty-state">Ładowanie lekcji...</p>
                    )}

                    {!loading && error && (
                        <div className="empty-state">
                            <h3>Nie udało się pobrać lekcji</h3>
                            <p>{error}</p>
                            <button
                                className="button button-primary"
                                onClick={() => window.location.reload()}
                            >
                                Spróbuj ponownie
                            </button>
                        </div>
                    )}

                    {!loading && !error && (
                        <div className="lesson-grid">
                            {filteredLessons.map((lesson, index) => (
                                <article className="lesson-card" key={lesson.id}>
                                    <div className={`lesson-art art-${index % 3}`}>
                                        <span className="lesson-art-symbol">
                                            {index % 3 === 0
                                                ? "∑"
                                                : index % 3 === 1
                                                    ? "文"
                                                    : "{ }"}
                                        </span>
                                        <span className="lesson-category">
                                            Lekcja
                                        </span>
                                    </div>

                                    <div className="lesson-card-content">
                                        <h3>{lesson.title}</h3>

                                        <div className="lesson-tags">
                                            <span className="lesson-tag">
                                                {lesson.language || "Angielski"}
                                            </span>

                                            <span className="lesson-tag">
                                                Poziom {lesson.level || "A1"}
                                            </span>

                                            <span className="lesson-tag">
                                                {lesson.lessonType || "Indywidualne"}
                                            </span>
                                        </div>

                                        <p className="lesson-description">
                                            {lesson.description || "Brak opisu lekcji."}
                                        </p>

                                        <div className="lesson-meta">
                                            <span>
                                                ▦ {formatDate(lesson.startTime)}
                                            </span>
                                            <span>
                                                ◷ {formatTime(lesson.startTime)}–
                                                {formatTime(lesson.endTime)}
                                            </span>
                                        </div>

                                        <div className="lesson-card-footer">
                                            <div className="price">
                                                <strong>
                                                    {Number(
                                                        lesson.price
                                                    ).toLocaleString("pl-PL")}{" "}
                                                    zł
                                                </strong>
                                                <span>/ lekcja</span>
                                            </div>

                                            <button
                                                className="button button-primary"
                                                onClick={() =>
                                                    handleBooking(lesson.id)
                                                }
                                                disabled={
                                                    bookingLoadingId !== null
                                                }
                                            >
                                                {bookingLoadingId === lesson.id
                                                    ? "Rezerwuję..."
                                                    : "Zarezerwuj"}
                                            </button>
                                        </div>

                                        {bookingMessage?.lessonId === lesson.id && (
                                            <p
                                                className="auth-success"
                                                role="status"
                                            >
                                                {bookingMessage.text}
                                            </p>
                                        )}

                                        {bookingError?.lessonId === lesson.id && (
                                            <p
                                                className="auth-error"
                                                role="alert"
                                            >
                                                {bookingError.text}
                                            </p>
                                        )}
                                    </div>
                                </article>
                            ))}

                            {filteredLessons.length === 0 && (
                                <div className="empty-state">
                                    <h3>Nie znaleziono lekcji</h3>
                                    <p>
                                        Zmień wyszukiwaną frazę lub ustaw inne filtry.
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </section>

                {currentUser?.roles?.includes("Student") && (
                    <section className="lessons-section" id="my-bookings">
                        <div className="section-heading">
                            <div>
                                <span className="eyebrow">TWÓJ PLAN</span>
                                <h2>Moje rezerwacje</h2>
                                <p>
                                    Tutaj znajdziesz lekcje, na które jesteś zapisany.
                                </p>
                            </div>

                            <button
                                className="button button-light"
                                onClick={() => loadMyBookings()}
                                disabled={bookingsLoading}
                            >
                                {bookingsLoading
                                    ? "Odświeżam..."
                                    : "Odśwież"}
                            </button>
                        </div>

                        {cancelMessage && (
                            <p className="auth-success" role="status">
                                {cancelMessage}
                            </p>
                        )}

                        {bookingsError && (
                            <div className="empty-state">
                                <p className="auth-error" role="alert">
                                    {bookingsError}
                                </p>
                            </div>
                        )}

                        {bookingsLoading && myBookings.length === 0 && (
                            <p className="empty-state">
                                Ładowanie rezerwacji...
                            </p>
                        )}

                        {!bookingsLoading &&
                            !bookingsError &&
                            myBookings.length === 0 && (
                                <div className="empty-state">
                                    <h3>Nie masz jeszcze rezerwacji</h3>
                                    <p>
                                        Wybierz lekcję z katalogu, aby pojawiła się
                                        tutaj.
                                    </p>
                                </div>
                            )}

                        {myBookings.length > 0 && (
                            <div className="lesson-grid">
                                {myBookings.map((booking) => {
                                    const lesson = booking.lesson;

                                    return (
                                        <article
                                            className="lesson-card"
                                            key={booking.id}
                                        >
                                            <div className="lesson-card-content">
                                                <span className="eyebrow">
                                                    REZERWACJA #{booking.id}
                                                </span>

                                                <h3>
                                                    {lesson?.title ||
                                                        `Lekcja #${booking.lessonId}`}
                                                </h3>

                                                <p className="lesson-description">
                                                    {lesson?.description ||
                                                        "Brak opisu lekcji."}
                                                </p>

                                                <div className="lesson-meta">
                                                    <span>
                                                        ▦{" "}
                                                        {formatDate(
                                                            lesson?.startTime
                                                        )}
                                                    </span>
                                                    <span>
                                                        ◷{" "}
                                                        {formatTime(
                                                            lesson?.startTime
                                                        )}
                                                        –
                                                        {formatTime(
                                                            lesson?.endTime
                                                        )}
                                                    </span>
                                                </div>

                                                <div className="lesson-card-footer">
                                                    <div className="price">
                                                        <strong>
                                                            {Number(
                                                                lesson?.price ?? 0
                                                            ).toLocaleString(
                                                                "pl-PL"
                                                            )}{" "}
                                                            zł
                                                        </strong>
                                                        <span>
                                                            {booking.status ||
                                                                "Rezerwacja"}
                                                        </span>
                                                    </div>

                                                    <button
                                                        className="button button-light"
                                                        onClick={() =>
                                                            handleCancelBooking(
                                                                booking.id
                                                            )
                                                        }
                                                        disabled={
                                                            cancelLoadingId !==
                                                            null
                                                        }
                                                    >
                                                        {cancelLoadingId ===
                                                            booking.id
                                                            ? "Anuluję..."
                                                            : "Anuluj rezerwację"}
                                                    </button>
                                                </div>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                )}

                <section className="about-section" id="about">
                    <span className="eyebrow">NAUKA PO TWOJEMU</span>
                    <h2>Dobry plan zaczyna się od dobrych zajęć.</h2>
                    <p>
                        LessonScheduler pomoże Ci znaleźć odpowiednią lekcję i
                        uporządkować proces rezerwacji w jednym miejscu.
                    </p>
                </section>
            </main>

            <footer className="footer">
                <a className="brand" href="#">
                    <span className="brand-icon">L</span>
                    LessonScheduler
                </a>
                <span>
                    © 2026 LessonScheduler · Platforma do rezerwacji lekcji
                </span>
            </footer>

            {authMode && (
                <div
                    className="auth-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setAuthMode(null);
                        }
                    }}
                >
                    <section
                        className="auth-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="auth-title"
                    >
                        <button
                            className="auth-close"
                            type="button"
                            aria-label="Zamknij"
                            onClick={() => setAuthMode(null)}
                        >
                            ×
                        </button>

                        <span className="brand-icon auth-brand-icon">L</span>
                        <span className="eyebrow">LESSONSCHEDULER</span>

                        <h2 id="auth-title">
                            {authMode === "login"
                                ? "Witaj ponownie"
                                : "Utwórz konto"}
                        </h2>

                        <p className="auth-subtitle">
                            {authMode === "login"
                                ? "Zaloguj się, aby korzystać z rezerwacji lekcji."
                                : "Dołącz do platformy i znajdź swoją lekcję."}
                        </p>

                        <form onSubmit={handleAuthSubmit}>
                            <label htmlFor="auth-email">Adres e-mail</label>
                            <input
                                id="auth-email"
                                type="email"
                                autoComplete="email"
                                value={email}
                                onChange={(event) =>
                                    setEmail(event.target.value)
                                }
                                placeholder="np. uczen@example.com"
                                required
                            />

                            <label htmlFor="auth-password">Hasło</label>
                            <input
                                id="auth-password"
                                type="password"
                                autoComplete={
                                    authMode === "login"
                                        ? "current-password"
                                        : "new-password"
                                }
                                value={password}
                                onChange={(event) =>
                                    setPassword(event.target.value)
                                }
                                placeholder="Wpisz hasło"
                                minLength={6}
                                required
                            />

                            {authError && (
                                <p className="auth-error" role="alert">
                                    {authError}
                                </p>
                            )}

                            {authMessage && (
                                <p className="auth-success" role="status">
                                    {authMessage}
                                </p>
                            )}

                            <button
                                className="button button-primary auth-submit"
                                type="submit"
                                disabled={authLoading}
                            >
                                {authLoading
                                    ? "Proszę czekać..."
                                    : authMode === "login"
                                        ? "Zaloguj się"
                                        : "Załóż konto"}
                            </button>
                        </form>

                        <p className="auth-switch">
                            {authMode === "login"
                                ? "Nie masz konta?"
                                : "Masz już konto?"}{" "}
                            <button
                                type="button"
                                onClick={() => {
                                    setAuthMode(
                                        authMode === "login"
                                            ? "register"
                                            : "login"
                                    );
                                    setAuthError("");
                                    setAuthMessage("");
                                }}
                            >
                                {authMode === "login"
                                    ? "Zarejestruj się"
                                    : "Zaloguj się"}
                            </button>
                        </p>
                    </section>
                </div>
            )}
        </div>
    );
}

export default App;
