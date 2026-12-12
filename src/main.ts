import JSZip from "jszip";
import "./style.css";
import { createLayout, getComposition } from "./lib/layout";
import type { CarouselFormat, Direction, FitMode, Layout, LayoutMode, Panel } from "./lib/layout";

const fileInput = document.querySelector<HTMLInputElement>("#file-input")!;
const uploadArea = document.querySelector<HTMLButtonElement>("#upload-area")!;
const imageDetails = document.querySelector<HTMLElement>("#image-details")!;
const fileName = document.querySelector<HTMLElement>("#file-name")!;
const fileDimensions = document.querySelector<HTMLElement>("#file-dimensions")!;
const removeImageButton = document.querySelector<HTMLButtonElement>("#remove-image")!;
const layoutModeSelect = document.querySelector<HTMLSelectElement>("#layout-mode")!;
const layoutDescription = document.querySelector<HTMLElement>("#layout-description")!;
const carouselFormats = document.querySelector<HTMLElement>("#carousel-formats")!;
const carouselFormatOptions = document.querySelectorAll<HTMLInputElement>('input[name="slide-format"]');
const carouselFormatLabels = document.querySelectorAll<HTMLElement>("[data-format-label]");
const gridSettings = document.querySelector<HTMLElement>("#grid-settings")!;
const gridRowsSelect = document.querySelector<HTMLSelectElement>("#grid-rows")!;
const fitControl = document.querySelector<HTMLElement>("#fit-control")!;
const fitModeSelect = document.querySelector<HTMLSelectElement>("#fit-mode")!;
const fitDescription = document.querySelector<HTMLElement>("#fit-description")!;
const directionField = document.querySelector<HTMLElement>("#direction-field")!;
const directionOptions = document.querySelectorAll<HTMLInputElement>('input[name="direction"]');
const directionLabels = document.querySelectorAll<HTMLElement>("[data-direction-label]");
const piecesInput = document.querySelector<HTMLInputElement>("#pieces-input")!;
const piecesLabel = document.querySelector<HTMLElement>("#pieces-label")!;
const piecesNote = document.querySelector<HTMLElement>("#pieces-note")!;
const numberControl = document.querySelector<HTMLElement>(".number-control")!;
const decrementButton = document.querySelector<HTMLButtonElement>("#decrement")!;
const incrementButton = document.querySelector<HTMLButtonElement>("#increment")!;
const downloadButton = document.querySelector<HTMLButtonElement>("#download-button")!;
const errorMessage = document.querySelector<HTMLElement>("#error-message")!;
const previewTitle = document.querySelector<HTMLElement>("#preview-title")!;
const pieceCount = document.querySelector<HTMLElement>("#piece-count")!;
const previewStage = document.querySelector<HTMLElement>("#preview-stage")!;
const emptyState = document.querySelector<HTMLElement>("#empty-state")!;
const previewCanvas = document.querySelector<HTMLCanvasElement>("#preview-canvas")!;
const sourceSize = document.querySelector<HTMLElement>("#source-size")!;
const panelList = document.querySelector<HTMLElement>("#panel-list")!;
const panelOrderHint = document.querySelector<HTMLElement>("#panel-order-hint")!;
const roundingNote = document.querySelector<HTMLElement>("#rounding-note")!;

let sourceImage: HTMLImageElement | null = null;
let sourceUrl: string | null = null;
let sourceFileName = "image";
let isExporting = false;
let previousMode: LayoutMode = "carousel";
let lastCustomCount = 7;
let lastCarouselCount = 3;

function getMode(): LayoutMode {
  return layoutModeSelect.value as LayoutMode;
}

function getDirection(): Direction {
  return document.querySelector<HTMLInputElement>('input[name="direction"]:checked')!.value as Direction;
}

function getCarouselFormat(): CarouselFormat {
  return document.querySelector<HTMLInputElement>('input[name="slide-format"]:checked')!.value as CarouselFormat;
}

function getFitMode(): FitMode {
  return fitModeSelect.value as FitMode;
}

function getPieceCount(): number {
  return Number(piecesInput.value);
}

function showError(message: string): void {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
}

function clearError(): void {
  errorMessage.textContent = "";
  errorMessage.hidden = true;
}

function validateCount(count: number, mode: LayoutMode, direction: Direction): boolean {
  const maximum = mode === "carousel" ? 20 : 50;
  if (!Number.isInteger(count) || count < 2 || count > maximum) {
    showError(`Choose between 2 and ${maximum} ${mode === "carousel" ? "slides" : "pieces"}.`);
    return false;
  }

  if (sourceImage && mode === "custom") {
    const axisLength = direction === "vertical" ? sourceImage.naturalWidth : sourceImage.naturalHeight;
    if (count > axisLength) {
      showError(`This image is only ${axisLength} px along that direction. Choose fewer pieces.`);
      return false;
    }
  }

  clearError();
  return true;
}

function buildLayout(image: HTMLImageElement): Layout {
  return createLayout(image.naturalWidth, image.naturalHeight, {
    mode: getMode(),
    direction: getDirection(),
    count: getPieceCount(),
    format: getCarouselFormat(),
    rows: Number(gridRowsSelect.value),
    fitMode: getFitMode(),
  });
}

function drawPresetPanel(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  layout: Layout,
  panel: Panel,
): void {
  const composition = getComposition(
    image.naturalWidth,
    image.naturalHeight,
    layout.width,
    layout.height,
    layout.fitMode,
  );
  const destination = composition.destination;
  const left = Math.max(panel.x, destination.x);
  const top = Math.max(panel.y, destination.y);
  const right = Math.min(panel.x + panel.width, destination.x + destination.width);
  const bottom = Math.min(panel.y + panel.height, destination.y + destination.height);

  context.fillStyle = "#fff";
  context.fillRect(0, 0, panel.width, panel.height);
  if (right <= left || bottom <= top) return;

  const sourceX = composition.source.x + ((left - destination.x) / destination.width) * composition.source.width;
  const sourceY = composition.source.y + ((top - destination.y) / destination.height) * composition.source.height;
  const sourceWidth = ((right - left) / destination.width) * composition.source.width;
  const sourceHeight = ((bottom - top) / destination.height) * composition.source.height;

  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    left - panel.x,
    top - panel.y,
    right - left,
    bottom - top,
  );
}

function drawPreview(layout: Layout): void {
  if (!sourceImage) return;

  const bounds = previewStage.getBoundingClientRect();
  const scale = Math.min(
    (bounds.width - 56) / layout.width,
    (bounds.height - 44) / layout.height,
    1,
  );
  const width = Math.max(1, Math.round(layout.width * scale));
  const height = Math.max(1, Math.round(layout.height * scale));

  previewCanvas.width = width;
  previewCanvas.height = height;
  const context = previewCanvas.getContext("2d");
  if (!context) {
    showError("Your browser could not prepare the image preview.");
    return;
  }

  if (layout.mode === "custom") {
    context.drawImage(sourceImage, 0, 0, width, height);
  } else {
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
    const composition = getComposition(
      sourceImage.naturalWidth,
      sourceImage.naturalHeight,
      layout.width,
      layout.height,
      layout.fitMode,
    );
    context.drawImage(
      sourceImage,
      composition.source.x,
      composition.source.y,
      composition.source.width,
      composition.source.height,
      composition.destination.x * scale,
      composition.destination.y * scale,
      composition.destination.width * scale,
      composition.destination.height * scale,
    );
  }

  context.save();
  context.strokeStyle = "#fff";
  context.lineWidth = Math.max(1, Math.min(4, width / 500));
  context.shadowColor = "rgba(25, 30, 25, .48)";
  context.shadowBlur = 4;
  context.beginPath();

  const verticalLines = new Set<number>();
  const horizontalLines = new Set<number>();
  if (layout.mode === "profile-grid") {
    verticalLines.add(1080);
    verticalLines.add(2160);
    for (let row = 1; row < layout.height / 1440; row += 1) horizontalLines.add(row * 1440);
  } else if (layout.mode === "carousel") {
    const slideWidth = layout.panels[0].width;
    for (let index = 1; index < layout.count; index += 1) verticalLines.add(index * slideWidth);
  } else {
    for (const panel of layout.panels.slice(1)) {
      if (layout.direction === "vertical") verticalLines.add(panel.x);
      else horizontalLines.add(panel.y);
    }
  }

  for (const line of verticalLines) {
    const position = (line / layout.width) * width;
    context.moveTo(position, 0);
    context.lineTo(position, height);
  }
  for (const line of horizontalLines) {
    const position = (line / layout.height) * height;
    context.moveTo(0, position);
    context.lineTo(width, position);
  }
  context.stroke();
  context.restore();

  for (const panel of layout.panels) {
    const screenWidth = panel.width * scale;
    const screenHeight = panel.height * scale;
    if (Math.min(screenWidth, screenHeight) < 20) continue;

    const radius = Math.max(6, Math.min(12, Math.min(screenWidth, screenHeight) * 0.11));
    const centerX = (panel.x + panel.width / 2) * scale;
    const centerY = (panel.y + panel.height / 2) * scale;
    context.beginPath();
    context.fillStyle = "rgba(33, 40, 31, .76)";
    context.arc(centerX, centerY, radius, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#fff";
    context.font = `600 ${Math.max(8, Math.min(11, radius * 1.1))}px sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(String(panel.index + 1), centerX, centerY + 0.5);
  }

  emptyState.hidden = true;
  previewCanvas.hidden = false;
}

function getPanelFilename(baseName: string, panel: Panel, mode: LayoutMode): string {
  const number = String(panel.index + 1).padStart(2, "0");
  if (mode === "profile-grid") {
    return `${baseName}-${number}-r${panel.row! + 1}-c${panel.column! + 1}.png`;
  }
  return `${baseName}-${number}.png`;
}

function updatePanelList(layout: Layout): void {
  panelList.replaceChildren();
  for (const panel of layout.panels) {
    const row = document.createElement("div");
    row.className = "panel-row";

    const number = document.createElement("span");
    number.className = "panel-number";
    number.textContent = String(panel.index + 1).padStart(2, "0");

    const label = document.createElement("span");
    label.className = "panel-file-name";
    label.textContent = getPanelFilename(sourceFileName, panel, layout.mode);
    label.title = label.textContent;

    const dimensions = document.createElement("span");
    dimensions.className = "panel-dimensions";
    dimensions.textContent =
      layout.mode === "profile-grid"
        ? `R${panel.row! + 1} C${panel.column! + 1} · ${panel.width} × ${panel.height}`
        : `${panel.width} × ${panel.height} px`;

    row.append(number, label, dimensions);
    panelList.append(row);
  }
}

function getLayoutTitle(mode: LayoutMode): string {
  if (mode === "profile-grid") return "Instagram profile grid · 3:4";
  if (mode === "carousel") {
    const format = getCarouselFormat();
    if (format === "square") return "Instagram carousel · square";
    if (format === "landscape") return "Instagram carousel · landscape";
    if (format === "tall") return "Instagram carousel · tall";
    return "Instagram carousel · portrait";
  }
  return getDirection() === "vertical" ? "Vertical strips" : "Horizontal strips";
}

function updateModeControls(): void {
  const mode = getMode();
  const isCarousel = mode === "carousel";
  const isGrid = mode === "profile-grid";
  const isCustom = mode === "custom";

  carouselFormats.hidden = !isCarousel;
  gridSettings.hidden = !isGrid;
  fitControl.hidden = isCustom;
  directionField.hidden = !isCustom;
  piecesLabel.hidden = isGrid;
  piecesNote.hidden = isGrid;
  numberControl.hidden = isGrid;

  piecesInput.min = "2";
  piecesInput.max = isCarousel ? "20" : "50";
  piecesLabel.textContent = isCarousel ? "Number of slides" : "Number of pieces";
  piecesNote.textContent = isCarousel ? "2–20 slides" : "2–50 pieces";
  decrementButton.setAttribute("aria-label", `Remove one ${isCarousel ? "slide" : "piece"}`);
  incrementButton.setAttribute("aria-label", `Add one ${isCarousel ? "slide" : "piece"}`);

  layoutDescription.textContent = isCarousel
    ? "Create a continuous panorama. Instagram supports up to 20 slides in-app; some schedulers limit carousels to 10."
    : isGrid
      ? "Make a 3-column Instagram profile mosaic with 3:4 tiles. Post files in number order."
      : "Keep the original pixels and split across the image.";
  fitDescription.textContent =
    getFitMode() === "cover"
      ? "Fills every tile; the preview shows any image edges that will be cropped."
      : "Keeps the full image visible and pads empty areas with white.";

  directionLabels.forEach((label) => {
    label.classList.toggle("selected", label.dataset.directionLabel === getDirection());
  });
  carouselFormatLabels.forEach((label) => {
    label.classList.toggle("selected", label.dataset.formatLabel === getCarouselFormat());
  });
}

function updateView(): void {
  const mode = getMode();
  const direction = getDirection();
  updateModeControls();

  if (mode === "custom") lastCustomCount = getPieceCount();
  if (mode === "carousel") lastCarouselCount = getPieceCount();

  const count = mode === "profile-grid" ? Number(gridRowsSelect.value) * 3 : getPieceCount();
  pieceCount.textContent = `${count || 0} ${mode === "profile-grid" ? "tiles" : mode === "carousel" ? "slides" : "pieces"}`;
  downloadButton.querySelector(".button-label")!.textContent =
    mode === "profile-grid"
      ? "Split & download grid ZIP"
      : mode === "carousel"
        ? "Split & download carousel ZIP"
        : "Split & download ZIP";
  panelOrderHint.textContent = mode === "profile-grid" ? "Upload in number order" : "Each file, in order";
  previewTitle.textContent = getLayoutTitle(mode);

  if (!sourceImage) {
    downloadButton.disabled = true;
    return;
  }

  if (mode !== "profile-grid" && !validateCount(count, mode, direction)) {
    downloadButton.disabled = true;
    panelList.replaceChildren();
    roundingNote.hidden = true;
    return;
  }

  const layout = buildLayout(sourceImage);
  drawPreview(layout);
  updatePanelList(layout);
  roundingNote.hidden =
    mode !== "custom" ||
    layout.panels.every((panel) => panel.width === layout.panels[0].width && panel.height === layout.panels[0].height);
  downloadButton.disabled = isExporting;
}

function cleanBaseName(filename: string): string {
  return filename.replace(/\.[^.]+$/, "").replace(/[<>:"/\\|?*\x00-\x1f]/g, "-").trim() || "image";
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("The browser could not create a PNG for one of the panels."));
    }, "image/png");
  });
}

async function exportPanels(): Promise<void> {
  if (!sourceImage || isExporting) return;
  const imageToExport = sourceImage;
  const mode = getMode();
  const direction = getDirection();
  const count = mode === "profile-grid" ? Number(gridRowsSelect.value) * 3 : getPieceCount();
  if (mode !== "profile-grid" && !validateCount(count, mode, direction)) return;

  const layout = buildLayout(imageToExport);
  const baseName = cleanBaseName(sourceFileName);
  isExporting = true;
  downloadButton.disabled = true;
  downloadButton.classList.add("working");

  try {
    const zip = new JSZip();
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not prepare the image export.");

    for (const panel of layout.panels) {
      canvas.width = panel.width;
      canvas.height = panel.height;
      if (layout.mode === "custom") {
        context.drawImage(
          imageToExport,
          panel.x,
          panel.y,
          panel.width,
          panel.height,
          0,
          0,
          panel.width,
          panel.height,
        );
      } else {
        drawPresetPanel(context, imageToExport, layout, panel);
      }

      const blob = await canvasToBlob(canvas);
      zip.file(getPanelFilename(baseName, panel, layout.mode), blob);
      downloadButton.querySelector(".button-label")!.textContent = `Preparing panel ${panel.index + 1} of ${count}…`;
    }

    if (mode === "profile-grid") {
      const instructions = [
        "Instagram profile grid tiles",
        "",
        "Post these files in numeric order. Instagram places the newest post at the top-left,",
        "so file 01 starts at the bottom-right and the last file ends at the top-left.",
        "",
        ...layout.panels.map(
          (panel) =>
            `${String(panel.index + 1).padStart(2, "0")}: ${getPanelFilename(baseName, panel, mode)} (row ${panel.row! + 1}, column ${panel.column! + 1})`,
        ),
      ].join("\n");
      zip.file("UPLOAD-ORDER.txt", instructions);
    }

    downloadButton.querySelector(".button-label")!.textContent = "Building your ZIP…";
    const archive = await zip.generateAsync({ type: "blob", compression: "STORE" });
    const url = URL.createObjectURL(archive);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${baseName}-${mode === "profile-grid" ? "profile-grid" : mode === "carousel" ? "carousel" : "panels"}.zip`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    clearError();
  } catch (error) {
    showError(error instanceof Error ? error.message : "Something went wrong while creating your ZIP.");
  } finally {
    isExporting = false;
    downloadButton.classList.remove("working");
    updateView();
  }
}

function clearImage(): void {
  if (sourceUrl) URL.revokeObjectURL(sourceUrl);
  sourceUrl = null;
  sourceImage = null;
  fileInput.value = "";
  uploadArea.hidden = false;
  imageDetails.hidden = true;
  previewCanvas.hidden = true;
  emptyState.hidden = false;
  sourceSize.textContent = "Waiting for image";
  previewTitle.textContent = "Your panels, mapped out";
  panelList.innerHTML = '<div class="panel-empty">Dimensions appear after you add an image.</div>';
  roundingNote.hidden = true;
  clearError();
  updateView();
}

function loadImage(file: File): void {
  clearError();
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    showError("Choose a JPG, PNG, or WebP image.");
    return;
  }

  const nextUrl = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    if (!image.naturalWidth || !image.naturalHeight) {
      URL.revokeObjectURL(nextUrl);
      showError("This image has no readable pixels. Try a different file.");
      return;
    }

    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    sourceUrl = nextUrl;
    sourceImage = image;
    sourceFileName = cleanBaseName(file.name);
    uploadArea.hidden = true;
    imageDetails.hidden = false;
    fileName.textContent = file.name;
    fileName.title = file.name;
    fileDimensions.textContent = `${image.naturalWidth} × ${image.naturalHeight} px · ${(file.size / (1024 * 1024)).toFixed(2)} MB`;
    sourceSize.textContent = `${image.naturalWidth} × ${image.naturalHeight} px`;
    updateView();
  };
  image.onerror = () => {
    URL.revokeObjectURL(nextUrl);
    showError("This image could not be read. Try a JPG, PNG, or WebP file.");
  };
  image.src = nextUrl;
}

layoutModeSelect.addEventListener("change", () => {
  if (previousMode === "custom") lastCustomCount = getPieceCount();
  if (previousMode === "carousel") lastCarouselCount = getPieceCount();

  const mode = getMode();
  if (mode === "custom") piecesInput.value = String(lastCustomCount);
  if (mode === "carousel") piecesInput.value = String(lastCarouselCount);
  previousMode = mode;
  updateView();
});

uploadArea.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", () => {
  const file = fileInput.files?.[0];
  if (file) loadImage(file);
});
removeImageButton.addEventListener("click", clearImage);
piecesInput.addEventListener("input", updateView);
carouselFormatOptions.forEach((input) => input.addEventListener("change", updateView));
gridRowsSelect.addEventListener("change", updateView);
fitModeSelect.addEventListener("change", updateView);
directionOptions.forEach((input) => input.addEventListener("change", updateView));
decrementButton.addEventListener("click", () => {
  piecesInput.value = String(Math.max(2, getPieceCount() - 1));
  updateView();
});
incrementButton.addEventListener("click", () => {
  const maximum = getMode() === "carousel" ? 20 : 50;
  piecesInput.value = String(Math.min(maximum, getPieceCount() + 1));
  updateView();
});
downloadButton.addEventListener("click", () => void exportPanels());

uploadArea.addEventListener("dragover", (event) => {
  event.preventDefault();
  uploadArea.classList.add("dragging");
});
uploadArea.addEventListener("dragleave", () => uploadArea.classList.remove("dragging"));
uploadArea.addEventListener("drop", (event) => {
  event.preventDefault();
  uploadArea.classList.remove("dragging");
  const file = event.dataTransfer?.files[0];
  if (file) loadImage(file);
});

const resizeObserver = new ResizeObserver(() => {
  if (sourceImage) updateView();
});
resizeObserver.observe(previewStage);

updateView();
