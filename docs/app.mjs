import { DOORS, WAGONS, findSeat, seatPosition, passengerInstruction, readPassengerEntry } from "./seat-map.mjs";
import { renderWagon } from "./map-view.mjs";

const el = (id) => document.getElementById(id);
const form = el("lookup");
const seatInput = el("seat");
const wagon = el("wagon");
const choice = el("wagon-choice");
const mapPanel = el("map-panel");
const mapTitle = el("map-title");
const result = el("result");
const manualForm = el("manual-form");
const manualStatus = el("manual-status");
const radios = [...manualForm.querySelectorAll('input[name="door"]')];
let entry = readPassengerEntry(window.location.search);

for (const w of Object.values(WAGONS)) {
  const option = document.createElement("option");
  option.textContent = "Wagon " + w.id;
  option.value = w.id;
  choice.append(option);
}

function showEntry() {
  const layout = WAGONS[entry.wagon];
  el("entry-help").hidden = Boolean(layout);
  el("entry-warning").hidden = !entry.incomplete;
  el("seat-section").hidden = !layout;
  if (!layout) return;

  const title = el("entry-title");
  const note = el("entry-note");
  const submit = el("submit-seat");
  seatInput.placeholder = "np. " + layout.example;
  const wagonText = "Wagon " + entry.wagon;
  if (entry.source === "qr") {
    title.textContent = wagonText + " · z kodu przy wejściu";
    note.textContent = "Sprawdź, czy na bilecie masz wagon " + entry.wagon + ".";
    submit.textContent = "Pokaż drogę";
  } else if (entry.source === "demo") {
    title.textContent = "Przykład · " + wagonText.toLowerCase();
    note.textContent = "Starszy link nie podaje wagonu. Pokażemy tylko przykład dla wagonu " + entry.wagon + ".";
    submit.textContent = "Pokaż przykład";
  } else if (entry.source === "manual") {
    title.textContent = wagonText + " · wybrane wejście " + entry.door;
    note.textContent = "Wskazówki zaczną się od wejścia, które wybrałeś.";
    submit.textContent = "Pokaż drogę";
  } else {
    title.textContent = wagonText + " · bez trasy";
    note.textContent = "Pokażemy rząd i położenie miejsca. Bez wskazanego wejścia nie powiemy, którędy iść.";
    submit.textContent = "Pokaż miejsce";
  }
}

function clearResult() {
  seatInput.removeAttribute("aria-invalid");
  result.className = "result";
  result.textContent = "";
  mapPanel.hidden = true;
  mapPanel.open = false;
  wagon.replaceChildren();
}

function makeText(tag, className, value) {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = value;
  return node;
}

function guideCard(match, hasRoute) {
  const summary = document.createElement("div");
  summary.className = "route-summary";
  summary.setAttribute("aria-hidden", "true");
  let headline = "Rząd " + match.row;
  if (hasRoute && match.rowsBefore === 0) headline = "Pierwszy rząd";
  if (hasRoute && match.rowsBefore > 0) {
    const distance = document.createElement("div");
    distance.className = "route-metric";
    const noun = match.rowsBefore === 1 ? "rząd" : match.rowsBefore < 5 ? "rzędy" : "rzędów";
    distance.append(
      makeText("strong", "route-number", String(match.rowsBefore)),
      makeText("span", "route-unit", noun + " do minięcia")
    );
    summary.append(distance);
  } else {
    summary.append(makeText("strong", "route-first", headline));
  }
  const seatTag = makeText("div", "route-seat", "Miejsce");
  seatTag.append(makeText("strong", "", String(match.number)));
  summary.append(seatTag);

  const demo = entry.source === "demo";
  const kicker = makeText("p", "route-kicker", demo ? "PRZYKŁAD TRASY" : "MIEJSCE W WAGONIE " + entry.wagon);
  kicker.setAttribute("aria-hidden", "true");
  const where = match.window ? "przy oknie" : "przy przejściu";
  const sentence = hasRoute ? passengerInstruction(match, demo) :
    "Miejsce " + match.number + " jest w rzędzie " + match.row + ", " + where + ".";
  result.classList.add("is-route");
  result.append(kicker, summary, makeText("p", "route-instruction", sentence));
}

function showResult() {
  clearResult();
  if (!entry.wagon) return;
  const hasRoute = Boolean(entry.door);
  const match = hasRoute ? findSeat(seatInput.value, entry.door, entry.wagon) : seatPosition(seatInput.value, entry.wagon);
  if (match.error) {
    result.classList.add("error");
    result.textContent = seatInput.value.trim()
      ? "W wagonie " + entry.wagon + " nie ma takiego miejsca. Sprawdź numer na bilecie."
      : "Wpisz numer miejsca z biletu.";
    seatInput.setAttribute("aria-invalid", "true");
    seatInput.focus();
    return;
  }
  guideCard(match, hasRoute);
  if (hasRoute) {
    mapTitle.textContent = "Mapa miejsc w wagonie " + entry.wagon;
    mapPanel.hidden = false;
    renderWagon(wagon, WAGONS[entry.wagon], entry.door, match, entry.source === "demo");
  }
}

function useManualEntry(withDoor) {
  manualStatus.textContent = "";
  if (!Object.hasOwn(WAGONS, choice.value)) {
    manualStatus.textContent = "Wybierz numer wagonu z biletu.";
    choice.focus();
    return;
  }
  const door = withDoor ? radios.find((radio) => radio.checked)?.value : null;
  if (withDoor && !Object.hasOwn(DOORS, door)) {
    manualStatus.textContent = "Wybierz oznaczenie, które widzisz przy wejściu.";
    radios[0].focus();
    return;
  }
  entry = { wagon: choice.value, door, source: withDoor ? "manual" : "seat-only" };
  clearResult();
  showEntry();
  seatInput.focus();
}

showEntry();
form.addEventListener("submit", (event) => {
  event.preventDefault();
  showResult();
});
seatInput.addEventListener("input", clearResult);
manualForm.addEventListener("submit", (event) => {
  event.preventDefault();
  useManualEntry(false);
});
el("confirm-entry").addEventListener("click", () => useManualEntry(true));
el("reset-entry").addEventListener("click", () => {
  entry = { wagon: null, door: null, source: "unknown" };
  seatInput.value = "";
  choice.value = "";
  for (const radio of radios) radio.checked = false;
  el("manual-entry").open = false;
  el("door-options").open = false;
  manualStatus.textContent = "";
  clearResult();
  showEntry();
  el("help-title").focus();
});
