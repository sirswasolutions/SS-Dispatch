const STORAGE_KEY = "dynamic-spreadsheet-data";

const table = document.querySelector("#spreadsheet");
const addRowBtn = document.querySelector("#addRowBtn");
const addColumnBtn = document.querySelector("#addColumnBtn");
const deleteSelectedBtn = document.querySelector("#deleteSelectedBtn");
const resetBtn = document.querySelector("#resetBtn");
const exportJsonBtn = document.querySelector("#exportJsonBtn");
const exportCsvBtn = document.querySelector("#exportCsvBtn");
const savePdfBtn = document.querySelector("#savePdfBtn");
const jsonFileInput = document.querySelector("#jsonFileInput");
const selectionStatus = document.querySelector("#selectionStatus");
const saveStatus = document.querySelector("#saveStatus");

let sheet = loadSheet();
let selection = {
  type: null,
  index: null,
};

function createDefaultSheet() {
  const headers = ["Town", "1 Ltr", "1⁄2 Ltr", "1/2 T", "5Ltr T" , "5Ltr B" , "15Kg" , "1Ltr C" , "200gm jar" ,"1Ltr Jar" , "1/2 Jar"];
  const rows = Array.from({ length: 5 }, () => headers.map(() => ""));

  return { headers, rows };
}

function loadSheet() {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (!saved) {
    return createDefaultSheet();
  }

  try {
    const parsed = JSON.parse(saved);
    return isValidSheet(parsed) ? parsed : createDefaultSheet();
  } catch {
    return createDefaultSheet();
  }
}

function isValidSheet(data) {
  return (
    data &&
    Array.isArray(data.headers) &&
    data.headers.length > 0 &&
    Array.isArray(data.rows) &&
    data.rows.every(
      (row) => Array.isArray(row) && row.length === data.headers.length
    )
  );
}

function saveSheet(message = "Saved locally") {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sheet));
  saveStatus.textContent = message;
  saveStatus.classList.remove("toast");
  requestAnimationFrame(() => saveStatus.classList.add("toast"));
}

function renderSheet() {
  table.innerHTML = "";
  table.append(createHeader());
  table.append(createBody());
  updateSelectionStatus();
}

function createHeader() {
  const thead = document.createElement("thead");
  const row = document.createElement("tr");

  sheet.headers.forEach((header, columnIndex) => {
    const th = document.createElement("th");
    if (selection.type === "column" && selection.index === columnIndex) {
      th.classList.add("selected-column");
    }

    const wrapper = document.createElement("div");
    wrapper.className = "header-cell";

    const selector = document.createElement("button");
    selector.className = "column-selector";
    selector.type = "button";
    selector.textContent = getColumnName(columnIndex);
    selector.title = `Select column ${getColumnName(columnIndex)}`;
    selector.addEventListener("click", () => selectColumn(columnIndex));

    const input = document.createElement("input");
    input.className = "cell-field";
    input.value = header;
    input.setAttribute("aria-label", `Column ${columnIndex + 1} heading`);
    input.addEventListener("input", (event) => {
      sheet.headers[columnIndex] = event.target.value;
      saveSheet();
    });

    wrapper.append(selector, input);
    th.append(wrapper);
    row.append(th);
  });

  thead.append(row);
  return thead;
}

function createBody() {
  const tbody = document.createElement("tbody");

  sheet.rows.forEach((rowData, rowIndex) => {
    const tr = document.createElement("tr");

    rowData.forEach((cellValue, columnIndex) => {
      const td = document.createElement("td");
      applySelectionClass(td, rowIndex, columnIndex);

      if (columnIndex === 0) {
        td.append(createRowTitleCell(cellValue, rowIndex, columnIndex));
      } else {
        td.append(createCellInput(cellValue, rowIndex, columnIndex));
      }

      tr.append(td);
    });

    tbody.append(tr);
  });

  return tbody;
}

function createRowTitleCell(cellValue, rowIndex, columnIndex) {
  const wrapper = document.createElement("div");
  wrapper.className = "row-title-cell";

  const selector = document.createElement("button");
  selector.className = "row-selector";
  selector.type = "button";
  selector.textContent = rowIndex + 1;
  selector.title = `Select row ${rowIndex + 1}`;
  selector.addEventListener("click", () => selectRow(rowIndex));

  wrapper.append(selector, createCellInput(cellValue, rowIndex, columnIndex));
  return wrapper;
}

function createCellInput(cellValue, rowIndex, columnIndex) {
  const input = document.createElement("input");
  input.className = "cell-field";
  input.value = cellValue;
  input.setAttribute(
    "aria-label",
    `${sheet.headers[columnIndex] || `Column ${columnIndex + 1}`} row ${
      rowIndex + 1
    }`
  );
  input.addEventListener("input", (event) => {
    sheet.rows[rowIndex][columnIndex] = event.target.value;
    saveSheet();
  });

  return input;
}

function applySelectionClass(cell, rowIndex, columnIndex) {
  if (selection.type === "row" && selection.index === rowIndex) {
    cell.classList.add("selected-row");
  }

  if (selection.type === "column" && selection.index === columnIndex) {
    cell.classList.add("selected-column");
  }
}

function selectRow(rowIndex) {
  selection = { type: "row", index: rowIndex };
  renderSheet();
}

function selectColumn(columnIndex) {
  selection = { type: "column", index: columnIndex };
  renderSheet();
}

function updateSelectionStatus() {
  if (selection.type === "row") {
    selectionStatus.textContent = `Selected row ${selection.index + 1}`;
    return;
  }

  if (selection.type === "column") {
    selectionStatus.textContent = `Selected column ${getColumnName(
      selection.index
    )}`;
    return;
  }

  selectionStatus.textContent = "No row or column selected";
}

function addRow() {
  const newRow = sheet.headers.map(() => "");
  sheet.rows.push(newRow);
  saveSheet("Row added");
  renderSheet();
}

function addColumn() {
  const nextIndex = sheet.headers.length + 1;
  sheet.headers.push(`Column ${nextIndex}`);
  sheet.rows = sheet.rows.map((row) => [...row, ""]);
  saveSheet("Column added");
  renderSheet();
}

function deleteSelected() {
  if (selection.type === "row") {
    sheet.rows.splice(selection.index, 1);
    selection = { type: null, index: null };
    saveSheet("Row deleted");
    renderSheet();
    return;
  }

  if (selection.type === "column") {
    if (sheet.headers.length === 1) {
      saveSheet("Keep at least one column");
      return;
    }

    sheet.headers.splice(selection.index, 1);
    sheet.rows = sheet.rows.map((row) =>
      row.filter((_, columnIndex) => columnIndex !== selection.index)
    );
    selection = { type: null, index: null };
    saveSheet("Column deleted");
    renderSheet();
    return;
  }

  saveSheet("Select a row or column first");
}

function resetSheet() {
  sheet = createDefaultSheet();
  selection = { type: null, index: null };
  saveSheet("Table reset");
  renderSheet();
}

function exportJson() {
  downloadFile(
    "spreadsheet-data.json",
    JSON.stringify(sheet, null, 2),
    "application/json"
  );
}

function exportCsv() {
  const csvRows = [
    sheet.headers.map(escapeCsvValue).join(","),
    ...sheet.rows.map((row) => row.map(escapeCsvValue).join(",")),
  ];

  downloadFile("spreadsheet-data.csv", csvRows.join("\n"), "text/csv");
}

function savePdf() {
  if (document.activeElement) {
    document.activeElement.blur();
  }

  saveSheet("Ready for PDF");
  window.print();
}

function escapeCsvValue(value) {
  const text = String(value ?? "");
  if (/[",\n]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }

  return text;
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function importJson(event) {
  const [file] = event.target.files;
  if (!file) {
    return;
  }

  const reader = new FileReader();
  reader.addEventListener("load", () => {
    try {
      const imported = JSON.parse(reader.result);
      if (!isValidSheet(imported)) {
        throw new Error("Invalid spreadsheet shape");
      }

      sheet = imported;
      selection = { type: null, index: null };
      saveSheet("JSON imported");
      renderSheet();
    } catch {
      saveSheet("Import failed");
      alert("That JSON file does not match the spreadsheet format.");
    } finally {
      jsonFileInput.value = "";
    }
  });
  reader.readAsText(file);
}

function getColumnName(index) {
  let name = "";
  let number = index + 1;

  while (number > 0) {
    const remainder = (number - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    number = Math.floor((number - 1) / 26);
  }

  return name;
}

addRowBtn.addEventListener("click", addRow);
addColumnBtn.addEventListener("click", addColumn);
deleteSelectedBtn.addEventListener("click", deleteSelected);
resetBtn.addEventListener("click", resetSheet);
exportJsonBtn.addEventListener("click", exportJson);
exportCsvBtn.addEventListener("click", exportCsv);
savePdfBtn.addEventListener("click", savePdf);
jsonFileInput.addEventListener("change", importJson);

renderSheet();
saveSheet();
