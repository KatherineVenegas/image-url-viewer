const BACKEND_URL = "https://image-url-viewer-backend.onrender.com";

const urlInput = document.getElementById("url-input");
const showImagesBtn = document.getElementById("show-images-btn");
const clearUrlsBtn = document.getElementById("clear-urls-btn");
const inputError = document.getElementById("input-error");
const gallerySection = document.getElementById("gallery-section");
const gallery = document.getElementById("gallery");
const imagesCount = document.getElementById("images-count");
const galleryError = document.getElementById("gallery-error");
const selectAllCheckbox = document.getElementById("select-all-checkbox");
const selectedCounter = document.getElementById("selected-counter");
const downloadSelectedBtn = document.getElementById("download-selected-btn");

let currentImages = [];

function parseUrls(text) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function extractFileName(url) {
  try {
    const withoutQuery = url.split("?")[0];
    const parts = withoutQuery.split("/");
    const last = parts[parts.length - 1] || "imagen";
    return decodeURIComponent(last);
  } catch (e) {
    return "imagen";
  }
}

function removeExtension(fileName) {
  return fileName.replace(/\.[^.]+$/, "");
}

function getCleanCodeFromUrl(url) {
  const originalFileName = extractFileName(url);
  const baseName = removeExtension(originalFileName);

  let clean = baseName.replace(/^P/i, "");
  clean = clean.split(/[-/_]/)[0];
  clean = clean.trim();

  return clean || "imagen";
}

function updateSelectedCounter() {
  const selected = currentImages.filter(
    (item) => item.checkboxEl && item.checkboxEl.checked
  ).length;

  selectedCounter.textContent =
    `${selected} seleccionada${selected === 1 ? "" : "s"}`;

  downloadSelectedBtn.disabled = selected === 0;
}

function resetGallery() {
  gallery.innerHTML = "";
  galleryError.hidden = true;
  currentImages = [];
  imagesCount.textContent = "Imágenes cargadas: 0";
  selectAllCheckbox.checked = false;
  selectedCounter.textContent = "0 seleccionadas";
  downloadSelectedBtn.disabled = true;
}

showImagesBtn.addEventListener("click", () => {
  const urls = parseUrls(urlInput.value);

  if (urls.length === 0) {
    inputError.hidden = false;
    return;
  }

  inputError.hidden = true;
  resetGallery();

  urls.forEach((url) => {
    const card = document.createElement("div");
    card.className = "image-card";

    const header = document.createElement("div");
    header.className = "image-card-header";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "image-checkbox";

    checkbox.addEventListener("change", () => {
      updateSelectedCounter();
    });

    const nameLabel = document.createElement("div");
    nameLabel.className = "image-name";
    nameLabel.title = url;
    nameLabel.textContent = extractFileName(url);

    header.appendChild(checkbox);
    header.appendChild(nameLabel);

    const img = document.createElement("img");
    img.className = "image-thumb";
    img.src = url;

    card.appendChild(header);
    card.appendChild(img);

    gallery.appendChild(card);

    currentImages.push({
      url,
      checkboxEl: checkbox,
      cleanName: getCleanCodeFromUrl(url),
    });
  });

  gallerySection.hidden = false;
  imagesCount.textContent = `Imágenes cargadas: ${currentImages.length}`;

  updateSelectedCounter();
});

clearUrlsBtn.addEventListener("click", () => {
  urlInput.value = "";
  inputError.hidden = true;
});

selectAllCheckbox.addEventListener("change", () => {
  const checked = selectAllCheckbox.checked;

  currentImages.forEach((item) => {
    item.checkboxEl.checked = checked;
  });

  updateSelectedCounter();
});

downloadSelectedBtn.addEventListener("click", async () => {
  const selectedImages = currentImages
    .filter((item) => item.checkboxEl.checked)
    .map((item) => ({
      url: item.url,
      cleanName: item.cleanName,
    }));

  if (selectedImages.length === 0) return;

  try {
    const response = await fetch(`${BACKEND_URL}/zip`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        images: selectedImages,
      }),
    });

    if (!response.ok) {
      alert("El servidor no pudo generar el ZIP");
      return;
    }

    const blob = await response.blob();

    const url = window.URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "imagenes.zip";

    document.body.appendChild(a);
    a.click();
    a.remove();

    window.URL.revokeObjectURL(url);

  } catch (err) {
    console.error(err);
    alert("Error descargando ZIP");
  }
});
