// Elementos del DOM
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
const overlay = document.getElementById("overlay");
const modalTitle = document.getElementById("modal-title");
const modalMessage = document.getElementById("modal-message");
const progressBar = document.getElementById("progress-bar");
const progressText = document.getElementById("progress-text");
const cancelDownloadBtn = document.getElementById("cancel-download-btn");

const BACKEND_URL = "https://image-url-viewer-backend.onrender.com";

let currentImages = []; // { url, checkboxEl, valid, cleanName }
let cancelDownload = false;

// Helpers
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

  // Quitar P inicial
  let clean = baseName.replace(/^P/i, "");

  // Cortar desde el primer -, / o _
  clean = clean.split(/[-/_]/)[0];

  // Limpieza general
  clean = clean.trim();

  return clean || "imagen";
}

function updateSelectedCounter() {
  const selected = currentImages.filter(
    (item) => item.checkboxEl && item.checkboxEl.checked && item.valid !== false
  ).length;

  selectedCounter.textContent = `${selected} seleccionada${selected === 1 ? "" : "s"}`;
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

function showOverlay() {
  overlay.classList.add("is-open");
}

function hideOverlay() {
  overlay.classList.remove("is-open");
  progressBar.style.width = "0%";
  progressText.textContent = "0 / 0";
  cancelDownload = false;
}

// Eventos
showImagesBtn.addEventListener("click", () => {
  const urls = parseUrls(urlInput.value);

  if (urls.length === 0) {
    inputError.hidden = false;
    return;
  }

  inputError.hidden = true;
  resetGallery();

  // Construir galería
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
      if (!checkbox.checked && selectAllCheckbox.checked) {
        selectAllCheckbox.checked = false;
      }
    });

    const nameLabel = document.createElement("div");
    nameLabel.className = "image-name";
    nameLabel.title = url;
    nameLabel.textContent = extractFileName(url);

    header.appendChild(checkbox);
    header.appendChild(nameLabel);

    const thumbWrapper = document.createElement("div");
    thumbWrapper.className = "image-thumb-wrapper";

    const img = document.createElement("img");
    img.className = "image-thumb";
    img.src = url;

    const errorLabel = document.createElement("div");
    errorLabel.className = "image-error";
    errorLabel.textContent = "No se pudo cargar";

    let imgValid = true;
    errorLabel.style.display = "none";

    img.addEventListener("error", () => {
      imgValid = false;
      errorLabel.style.display = "flex";
      updateSelectedCounter();
    });

    thumbWrapper.appendChild(img);
    thumbWrapper.appendChild(errorLabel);

    card.appendChild(header);
    card.appendChild(thumbWrapper);
    gallery.appendChild(card);

    currentImages.push({
      url,
      checkboxEl: checkbox,
      valid: imgValid,
      cleanName: getCleanCodeFromUrl(url),
    });
  });

  if (currentImages.length === 0) {
    galleryError.hidden = false;
    gallerySection.hidden = true;
  } else {
    gallerySection.hidden = false;
    galleryError.hidden = true;
    imagesCount.textContent = `Imágenes cargadas: ${currentImages.length}`;
    updateSelectedCounter();
  }
});

clearUrlsBtn.addEventListener("click", () => {
  urlInput.value = "";
  inputError.hidden = true;
});

selectAllCheckbox.addEventListener("change", () => {
  const checked = selectAllCheckbox.checked;

  currentImages.forEach((item) => {
    if (item.checkboxEl && item.valid !== false) {
      item.checkboxEl.checked = checked;
    }
  });

  updateSelectedCounter();
});

downloadSelectedBtn.addEventListener("click", async () => {
  const selectedImages = currentImages
    .filter(
      (item) => item.checkboxEl && item.checkboxEl.checked && item.valid !== false
    )
    .map((item) => ({
      url: item.url,
      cleanName: item.cleanName,
    }));

  if (selectedImages.length === 0) {
    return;
  }

  cancelDownload = false;
  modalTitle.textContent = "Preparando descarga…";
  modalMessage.textContent =
    "Esto puede tomar unos segundos según la cantidad y tamaño de las imágenes.";
  showOverlay();

  try {
    const response = await fetch(`${BACKEND_URL}/zip`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ images: selectedImages }),
    });

    if (!response.ok) {
      modalTitle.textContent = "Error en la descarga";
      modalMessage.textContent =
        "El servidor no pudo generar el ZIP (respuesta no OK).";
      setTimeout(() => {
        hideOverlay();
      }, 1500);
      return;
    }

    const blob = await response.blob();
    const now = new Date();
    const timestamp = now.toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const zipName = `imagenes_seleccionadas_${timestamp}.zip`;

    saveAs(blob, zipName);

    modalTitle.textContent = "Descarga lista";
    modalMessage.textContent = "Tu archivo ZIP se está descargando.";
  } catch (e) {
    console.error(e);
    modalTitle.textContent = "Error en la descarga";
    modalMessage.textContent =
      "Ocurrió un problema al comunicarse con el servidor.";
  } finally {
    setTimeout(() => {
      hideOverlay();
    }, 1000);
  }
});

cancelDownloadBtn.addEventListener("click", () => {
  cancelDownload = true;
  hideOverlay();
});
