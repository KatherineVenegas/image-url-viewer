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

let currentImages = [];
let cancelDownload = false;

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
  clean = clean.replace(/^0+/, "");
  
  if (clean === "") {
    clean = "0";
  }
  return clean;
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
  if (overlay) {
    overlay.classList.add("is-open");
  }
}

function hideOverlay() {
  if (overlay) {
    overlay.classList.remove("is-open");
  }

  if (progressBar) {
    progressBar.style.width = "0%";
  }

  if (progressText) {
    progressText.textContent = "0 / 0";
  }

  cancelDownload = false;
}

async function loadPreviewImage(url, imgEl, errorEl, imageData) {
  try {
    const response = await fetch(`${BACKEND_URL}/preview`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url }),
    });

    if (!response.ok) {
      throw new Error("Preview no disponible");
    }

    const blob = await response.blob();
    const previewUrl = URL.createObjectURL(blob);
    imgEl.src = previewUrl;
  } catch (error) {
    console.warn("No se pudo cargar preview, se usa original:", error.message);
    imgEl.src = url;

    imgEl.addEventListener(
      "error",
      () => {
        imageData.valid = false;
        errorEl.style.display = "flex";
        updateSelectedCounter();
      },
      { once: true }
    );
  }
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

      if (!checkbox.checked && selectAllCheckbox.checked) {
        selectAllCheckbox.checked = false;
      }
    });

    const nameLabel = document.createElement("div");
    nameLabel.className = "image-name";
    nameLabel.title = `Original: ${extractFileName(url)} | Descarga: ${getCleanCodeFromUrl(url)}`;
    nameLabel.textContent = getCleanCodeFromUrl(url);

    header.appendChild(checkbox);
    header.appendChild(nameLabel);

    const thumbWrapper = document.createElement("div");
    thumbWrapper.className = "image-thumb-wrapper";

    const img = document.createElement("img");
    img.className = "image-thumb";
    img.alt = extractFileName(url);

    const errorLabel = document.createElement("div");
    errorLabel.className = "image-error";
    errorLabel.textContent = "No se pudo cargar";
    errorLabel.style.display = "none";

    const imageData = {
      url,
      checkboxEl: checkbox,
      valid: true,
      cleanName: getCleanCodeFromUrl(url),
    };

    thumbWrapper.appendChild(img);
    thumbWrapper.appendChild(errorLabel);

    card.appendChild(header);
    card.appendChild(thumbWrapper);
    gallery.appendChild(card);

    currentImages.push(imageData);

    loadPreviewImage(url, img, errorLabel, imageData);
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

  if (modalTitle) {
    modalTitle.textContent = "Preparando descarga…";
  }
  if (modalMessage) {
    modalMessage.textContent =
      "Esto puede tomar unos segundos según la cantidad y tamaño de las imágenes.";
  }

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
      if (modalTitle) {
        modalTitle.textContent = "Error en la descarga";
      }
      if (modalMessage) {
        modalMessage.textContent = "El servidor no pudo generar el ZIP.";
      }

      setTimeout(() => {
        hideOverlay();
      }, 1500);
      return;
    }

    const blob = await response.blob();
    const now = new Date();
    const timestamp = now.toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const zipName = `imagenes_seleccionadas_${timestamp}.zip`;

    const fileUrl = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = fileUrl;
    a.download = zipName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(fileUrl);

    if (modalTitle) {
      modalTitle.textContent = "Descarga lista";
    }
    if (modalMessage) {
      modalMessage.textContent = "Tu archivo ZIP se está descargando.";
    }
  } catch (e) {
    console.error(e);

    if (modalTitle) {
      modalTitle.textContent = "Error en la descarga";
    }
    if (modalMessage) {
      modalMessage.textContent =
        "Ocurrió un problema al comunicarse con el servidor.";
    }
  } finally {
    setTimeout(() => {
      hideOverlay();
    }, 1000);
  }
});

if (cancelDownloadBtn) {
  cancelDownloadBtn.addEventListener("click", () => {
    cancelDownload = true;
    hideOverlay();
  });
}
