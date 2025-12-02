const API_URL = "https://www.themealdb.com/api/json/v1/1/search.php?s=";

// DOM-element
const mealsContainer = document.getElementById("mealsContainer");
const searchInput = document.getElementById("searchInput");
const categorySelect = document.getElementById("categorySelect");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const pageInfo = document.getElementById("pageInfo");
const errorMessage = document.getElementById("errorMessage");
const emptyMessage = document.getElementById("emptyMessage");

// Modal-element
const modalOverlay = document.getElementById("mealModalOverlay");
const modalTitle = document.getElementById("modalTitle");
const modalCategoryArea = document.getElementById("modalCategoryArea");
const modalImage = document.getElementById("modalImage");
const modalIngredients = document.getElementById("modalIngredients");
const modalInstructions = document.getElementById("modalInstructions");
const modalCloseBtn = document.getElementById("modalCloseBtn");

// State
let allMeals = [];       // resultatet från senaste API-sökningen
let filteredMeals = [];  // efter kategorifilter
let currentPage = 1;
const pageSize = 10;

/* ---------------------------
   Hämta recept (med sökord)
--------------------------- */

async function fetchMeals(query = "") {
  try {
    errorMessage.style.display = "none";
    errorMessage.textContent = "";

    // här använder vi faktiskt sökordet mot API:t
    const res = await fetch(API_URL + encodeURIComponent(query));
    if (!res.ok) {
      throw new Error("Något gick fel när API:et hämtades");
    }

    const data = await res.json();
    allMeals = data.meals || [];

    // Bygg kategorier baserat på de recept vi just hämtat
    setupCategories();
    applyFiltersAndRender();
  } catch (err) {
    errorMessage.textContent = err.message;
    errorMessage.style.display = "block";
  }
}

/* ---------------------------
   Kategorier
--------------------------- */

function setupCategories() {
  // rensa gamla kategorier (men behåll "Alla kategorier")
  categorySelect.innerHTML = '<option value="">Alla kategorier</option>';

  const categories = new Set();

  allMeals.forEach((meal) => {
    if (meal.strCategory) {
      categories.add(meal.strCategory);
    }
  });

  const sorted = Array.from(categories).sort();

  sorted.forEach((cat) => {
    const option = document.createElement("option");
    option.value = cat;
    option.textContent = cat;
    categorySelect.appendChild(option);
  });
}

/* ---------------------------
   Filtrering + rendering
   (nu bara kategori – sök sker i API:t)
--------------------------- */

function applyFiltersAndRender() {
  const selectedCategory = categorySelect.value;

  filteredMeals = allMeals.filter((meal) => {
    const matchesCategory = selectedCategory
      ? meal.strCategory === selectedCategory
      : true;

    return matchesCategory;
  });

  currentPage = 1;
  renderMeals();
}

function renderMeals() {
  mealsContainer.innerHTML = "";

  if (filteredMeals.length === 0) {
    emptyMessage.style.display = "block";
    pageInfo.textContent = "";
    prevBtn.disabled = true;
    nextBtn.disabled = true;
    return;
  } else {
    emptyMessage.style.display = "none";
  }

  const totalPages = Math.ceil(filteredMeals.length / pageSize);

  if (currentPage > totalPages) {
    currentPage = totalPages;
  }

  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const mealsOnPage = filteredMeals.slice(startIndex, endIndex);

  mealsOnPage.forEach((meal) => {
    const card = createMealCard(meal);
    mealsContainer.appendChild(card);
  });

  pageInfo.textContent = `Sida ${currentPage} av ${totalPages}`;
  prevBtn.disabled = currentPage === 1;
  nextBtn.disabled = currentPage === totalPages;
}

/* ---------------------------
   Skapa receptkort
--------------------------- */

function createMealCard(meal) {
  const card = document.createElement("article");
  card.className = "meal-card";

  card.innerHTML = `
    <img src="${meal.strMealThumb}" alt="${meal.strMeal}">
    <h3>${meal.strMeal}</h3>
    <p><strong>Kategori:</strong> ${meal.strCategory || "-"}</p>
    <p><strong>Kök:</strong> ${meal.strArea || "-"}</p>
  `;

  card.addEventListener("click", () => openMealModal(meal));

  return card;
}

/* ---------------------------
   Modal – öppna / stäng
--------------------------- */

function openMealModal(meal) {
  modalTitle.textContent = meal.strMeal;

  const category = meal.strCategory || "-";
  const area = meal.strArea || "-";
  modalCategoryArea.textContent = `${category} · ${area}`;

  modalImage.src = meal.strMealThumb;
  modalImage.alt = meal.strMeal;

  // Ingredienser
  modalIngredients.innerHTML = "";
  for (let i = 1; i <= 20; i++) {
    const ingredient = meal[`strIngredient${i}`];
    const measure = meal[`strMeasure${i}`];

    if (ingredient && ingredient.trim()) {
      const li = document.createElement("li");
      li.textContent = measure
        ? `${ingredient} - ${measure}`
        : ingredient;
      modalIngredients.appendChild(li);
    }
  }

  // Instruktioner
  modalInstructions.textContent =
    meal.strInstructions || "Ingen beskrivning tillgänglig.";

  modalOverlay.classList.add("open");
}

function closeMealModal() {
  modalOverlay.classList.remove("open");
}

/* ---------------------------
   Event listeners
--------------------------- */

// Sök: nu går direkt mot API:t
searchInput.addEventListener("input", () => {
  const query = searchInput.value.trim();
  fetchMeals(query);
});

// Kategorifilter: filtrerar bara på senaste resultatet
categorySelect.addEventListener("change", applyFiltersAndRender);

// Paginering
prevBtn.addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage--;
    renderMeals();
  }
});

nextBtn.addEventListener("click", () => {
  const totalPages = Math.ceil(filteredMeals.length / pageSize);
  if (currentPage < totalPages) {
    currentPage++;
    renderMeals();
  }
});

// Modal
modalCloseBtn.addEventListener("click", closeMealModal);

modalOverlay.addEventListener("click", (event) => {
  if (event.target === modalOverlay) {
    closeMealModal();
  }
});

// Start – hämta "alla" (tom söksträng)
fetchMeals();
