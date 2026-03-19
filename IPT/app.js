const API_ROOT = "https://bible-api.com";

const elements = {
  filterText: document.getElementById("filterText"),
  results: document.getElementById("results"),
  status: document.getElementById("status"),
  spinner: document.getElementById("spinner"),
};

const seedReferences = [
  "john 3:16-18",
  "psalm 23:1-4",
  "proverbs 3:5-6",
  "matthew 5:3-10",
  "romans 8:28",
  "1 corinthians 13:4-7",
  "philippians 4:13",
  "isaiah 40:31",
  "galatians 5:22-23",
  "james 1:2-4",
];

let verseRecords = [];
let lastQuery = null;

async function fetchReference(reference) {
  const url = `${API_ROOT}/${encodeURIComponent(reference)}`;

  const response = await fetch(url);
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`HTTP ${response.status}: ${text}`);
  }

  return response.json();
}

function setStatus(message, isError = false) {
  elements.status.textContent = message;
  elements.status.style.color = isError ? "var(--danger)" : "var(--muted)";
}

function setLoading(loading) {
  elements.spinner.classList.toggle("hidden", !loading);
  elements.filterText.disabled = loading;
  if (loading) {
    setStatus("Loading…");
  }
}

function renderVerseCards(records) {
  elements.results.innerHTML = "";

  if (!records.length) {
    elements.results.innerHTML = `<p class="error">No records found. Try a different query or clear the filter.</p>`;
    return;
  }

  records.forEach((record) => {
    const card = document.createElement("article");
    card.className = "verse-card";

    const title = document.createElement("h2");
    title.textContent = `${record.reference}`;

    const meta = document.createElement("div");
    meta.className = "verse-meta";
    meta.innerHTML = `
      <span>${record.book_name}</span>
      <span>${record.chapter}:${record.verse}</span>
      <span>${record.translation_id || "N/A"}</span>
      <span>${record.translation_note || ""}</span>
      <span>${record.copyright || "Public Domain"}</span>
    `;

    const text = document.createElement("p");
    text.className = "verse-text";
    text.textContent = record.text;

    card.append(title, meta, text);
    elements.results.appendChild(card);
  });
}

function applyFilter() {
  const filter = elements.filterText.value.trim().toLowerCase();
  if (!filter) {
    renderVerseCards(verseRecords);
    return;
  }

  const filtered = verseRecords.filter((v) => {
    return (
      v.text.toLowerCase().includes(filter) ||
      v.book_name.toLowerCase().includes(filter) ||
      v.reference.toLowerCase().includes(filter)
    );
  });

  renderVerseCards(filtered);
  setStatus(`Showing ${filtered.length} / ${verseRecords.length} records.`);
}

async function fetchAndShow(reference) {
  setLoading(true);

  try {
    const data = await fetchReference(reference);

    // bible-api returns a single object with an array of verses.
    const newRecords = (data.verses || []).map((verse) => ({
      reference: `${data.reference}`,
      book_name: data.book_name,
      translation_id: data.translation_id,
      translation_note: data.translation_note,
      copyright: data.copyright,
      ...verse,
    }));


    if (reference === lastQuery) {
      verseRecords = newRecords;
    } else {
      verseRecords = [...newRecords, ...verseRecords].slice(0, 50);
    }

    lastQuery = reference;

    renderVerseCards(verseRecords);
    setStatus(`Loaded ${verseRecords.length} verses (latest: ${reference}).`);
  } catch (error) {
    renderVerseCards([]);
    setStatus(`Error: ${error.message}`, true);
  } finally {
    setLoading(false);
  }
}

async function loadInitialSample() {
  setLoading(true);
  setStatus("Loading sample verses…");

  try {
    const promises = seedReferences.map((ref) => fetchReference(ref));
    const results = await Promise.allSettled(promises);

    const records = results
      .filter((r) => r.status === "fulfilled")
      .flatMap((r) => {
        const data = r.value;
        return (data.verses || []).map((verse) => ({
          reference: `${data.reference}`,
          book_name: data.book_name,
          translation_id: data.translation_id,
          translation_note: data.translation_note,
          copyright: data.copyright,
          ...verse,
        }));
      });

    if (!records.length) {
      throw new Error("Failed to load sample verses.");
    }

    verseRecords = records;
    renderVerseCards(records);
    setStatus(`Loaded ${records.length} verses from sample references.`);
  } catch (error) {
    renderVerseCards([]);
    setStatus(`Error: ${error.message}`, true);
  } finally {
    setLoading(false);
  }
}

function setupEvents() {
  elements.filterText.addEventListener("input", () => {
    applyFilter();
  });
}

function init() {
  setupEvents();
  loadInitialSample();
}

init();
