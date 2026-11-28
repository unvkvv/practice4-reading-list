"use strict";

// Практическая работа 4: список для чтения.
// localStorage сохраняет весь список и активный фильтр между запусками.
// sessionStorage сохраняет черновик только в текущей вкладке.
const BOOKS_KEY = "p4_books";
const FILTER_KEY = "p4_filter";
const DRAFT_KEY = "p4_draft";
const FILTERS = ["all", "todo", "done"];

const form = document.getElementById("bookForm");
const titleInput = document.getElementById("bookTitle");
const formError = document.getElementById("formError");
const listElement = document.getElementById("booksList");
const filtersElement = document.getElementById("filters");
const storageWarning = document.getElementById("storageWarning");
const actionMessage = document.getElementById("actionMessage");
const totalCount = document.getElementById("totalCount");
const todoCount = document.getElementById("todoCount");
const doneCount = document.getElementById("doneCount");

function showWarning(message) {
  storageWarning.textContent = message;
  storageWarning.hidden = false;
}

function clearWarning() {
  storageWarning.textContent = "";
  storageWarning.hidden = true;
}

function showMessage(message) {
  actionMessage.textContent = message;
  actionMessage.hidden = false;
}

// Защита от повреждённого JSON и неожиданной структуры данных.
function isValidBook(book) {
  return book !== null && typeof book === "object" && !Array.isArray(book)
    && Number.isSafeInteger(book.id) && book.id > 0
    && typeof book.title === "string" && book.title.trim().length > 0
    && book.title.length <= 120
    && (book.status === "todo" || book.status === "done");
}

function isValidList(value) {
  if (!Array.isArray(value)) return false;
  const ids = new Set();
  for (const book of value) {
    if (!isValidBook(book) || ids.has(book.id)) return false;
    ids.add(book.id);
  }
  return true;
}

function restoreBooks() {
  try {
    const stored = localStorage.getItem(BOOKS_KEY);
    if (stored === null) return [];
    const parsed = JSON.parse(stored);
    if (!isValidList(parsed)) throw new Error("неправильная структура данных");
    return parsed;
  } catch (error) {
    showWarning("Не удалось восстановить список: повреждённый JSON или ошибка хранилища. Открыт пустой список. Можно добавлять новые книги.");
    return [];
  }
}

function restoreFilter() {
  try {
    const saved = localStorage.getItem(FILTER_KEY);
    if (saved === null) return "all";
    if (!FILTERS.includes(saved)) throw new Error("некорректный фильтр");
    return saved;
  } catch (error) {
    showWarning("Не удалось восстановить настройки хранения. Используется фильтр «Все».");
    return "all";
  }
}

function restoreDraft() {
  try {
    const draft = sessionStorage.getItem(DRAFT_KEY);
    if (draft !== null) titleInput.value = draft;
  } catch (error) {
    showWarning("Черновик не удалось прочитать из sessionStorage. Приложение продолжает работу.");
  }
}

let books = restoreBooks();
let activeFilter = restoreFilter();
let nextId = books.reduce((max, book) => Math.max(max, book.id), 0) + 1;
restoreDraft();

function persistBooks() {
  try {
    localStorage.setItem(BOOKS_KEY, JSON.stringify(books));
    clearWarning();
  } catch (error) {
    showWarning("Ошибка записи в localStorage: изменения остаются в памяти до обновления страницы.");
  }
}

function persistFilter() {
  try {
    localStorage.setItem(FILTER_KEY, activeFilter);
  } catch (error) {
    showWarning("Не удалось сохранить выбранный фильтр. Пока он работает только на этой странице.");
  }
}

function persistDraft() {
  try {
    if (titleInput.value === "") {
      sessionStorage.removeItem(DRAFT_KEY);
    } else {
      sessionStorage.setItem(DRAFT_KEY, titleInput.value);
    }
  } catch (error) {
    showWarning("Не удалось сохранить черновик в sessionStorage. Вводить книги по-прежнему можно.");
  }
}

function clearDraft() {
  titleInput.value = "";
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch (error) {
    showWarning("Не удалось очистить ключ черновика в sessionStorage.");
  }
}

function createElement(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
}

function makeBookCard(book) {
  const card = createElement("article", `book-row${book.status === "done" ? " is-done" : ""}`);
  const copy = createElement("div", "book-copy");
  const title = createElement("span", "book-title", book.title);
  const status = createElement("span", `book-status${book.status === "done" ? " done" : ""}`,
    book.status === "done" ? "Прочитано" : "К прочтению");
  copy.append(title, status);

  const actions = createElement("div", "book-actions");
  const toggle = createElement("button", "action-button",
    book.status === "done" ? "Вернуть к чтению" : "Отметить прочитанной");
  toggle.type = "button";
  toggle.dataset.action = "toggle";
  toggle.dataset.id = String(book.id);
  toggle.setAttribute("aria-label", `${book.status === "done" ? "Вернуть к чтению" : "Отметить прочитанной"}: ${book.title}`);

  const remove = createElement("button", "action-button delete", "Удалить");
  remove.type = "button";
  remove.dataset.action = "delete";
  remove.dataset.id = String(book.id);
  remove.setAttribute("aria-label", `Удалить книгу: ${book.title}`);

  actions.append(toggle, remove);
  card.append(copy, actions);
  return card;
}

function render() {
  totalCount.textContent = String(books.length);
  todoCount.textContent = String(books.filter(book => book.status === "todo").length);
  doneCount.textContent = String(books.filter(book => book.status === "done").length);

  filtersElement.querySelectorAll("button[data-filter]").forEach(button => {
    const selected = button.dataset.filter === activeFilter;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });

  const visible = books.filter(book => activeFilter === "all" || book.status === activeFilter);
  listElement.replaceChildren();
  if (visible.length === 0) {
    const empty = createElement("div", "empty-state");
    empty.append(
      createElement("div", "empty-icon", "☷"),
      createElement("strong", "empty-title", books.length === 0 ? "Пока нет книг" : "Здесь пока пусто"),
      createElement("p", "", books.length === 0 ? "Добавь первую книгу с помощью формы." : "Для этого фильтра записей не найдено.")
    );
    listElement.append(empty);
    return;
  }
  visible.forEach(book => listElement.append(makeBookCard(book)));
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const title = titleInput.value.trim();
  if (!title) {
    formError.textContent = "Введите название книги — одни пробелы не подходят.";
    titleInput.focus();
    return;
  }
  if (title.length > 120) {
    formError.textContent = "Название не должно превышать 120 символов.";
    return;
  }

  books.push({ id: nextId++, title, status: "todo" });
  formError.textContent = "";
  activeFilter = "all";
  persistBooks();
  persistFilter();
  clearDraft();
  render();
  showMessage(`Книга «${title}» добавлена в список.`);
});

titleInput.addEventListener("input", () => {
  formError.textContent = "";
  persistDraft();
});

filtersElement.addEventListener("click", event => {
  const button = event.target.closest("button[data-filter]");
  if (!button || !filtersElement.contains(button)) return;
  activeFilter = button.dataset.filter;
  persistFilter();
  render();
});

listElement.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button || !listElement.contains(button)) return;
  const id = Number(button.dataset.id);
  const book = books.find(entry => entry.id === id);
  if (!book) return;

  if (button.dataset.action === "toggle") {
    book.status = book.status === "todo" ? "done" : "todo";
    showMessage(`Статус книги «${book.title}» изменён.`);
  } else if (button.dataset.action === "delete") {
    books = books.filter(entry => entry.id !== id);
    showMessage(`Книга «${book.title}» удалена.`);
  }
  persistBooks();
  render();
});

render();
