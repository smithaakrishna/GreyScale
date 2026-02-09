console.log("HueMate content script loaded");

/* =========================
   MESSAGE HANDLING
========================= */

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "OPEN_ISHIHARA_TEST") {
    openTestOverlay();
  }

  if (msg.type === "APPLY_MATRIX") {
    applyColorMatrix(msg.matrix);
  }
});

/* =========================
   TEST DATA
========================= */

const PLATES = [
  { image: "plate8.png", correct: "8", type: "red_green" },
  { image: "plate29.png", correct: "29", type: "red_green" },
  { image: "protan.png", correct: "42", type: "protan" },
  { image: "deutan.png", correct: "35", type: "deutan" }
];

let currentPlate = 0;
let answers = [];

/* =========================
   OVERLAY INJECTION
========================= */

async function openTestOverlay() {
  if (document.getElementById("huemate-overlay")) return;

  // Inject CSS
  if (!document.getElementById("huemate-style")) {
    const css = document.createElement("link");
    css.id = "huemate-style";
    css.rel = "stylesheet";
    css.href = chrome.runtime.getURL("content/test.css");
    document.head.appendChild(css);
  }

  // Inject HTML
  const html = await fetch(
    chrome.runtime.getURL("content/test.html")
  ).then(res => res.text());

  const wrapper = document.createElement("div");
  wrapper.innerHTML = html;
  document.body.appendChild(wrapper);

  startTest();
}

/* =========================
   TEST LOGIC
========================= */

function startTest() {
  currentPlate = 0;
  answers = [];
  renderPlate();
}

function renderPlate() {
  const plate = PLATES[currentPlate];
  const imgURL = chrome.runtime.getURL(`assets/plates/${plate.image}`);

  document.getElementById("huemate-test-content").innerHTML = `
    <p>What number do you see?</p>
    <img src="${imgURL}" class="ishihara-plate" />
    <input id="plate-answer" />
    <button id="next-plate">Next</button>
  `;

  document.getElementById("next-plate").onclick = () => {
    const answer = document.getElementById("plate-answer").value;
    answers.push({ plate, answer });

    currentPlate++;
    currentPlate < PLATES.length ? renderPlate() : finishTest();
  };
}

function finishTest() {
  let score = 0;
  const errors = { red_green: 0, protan: 0, deutan: 0, tritan: 0 };

  answers.forEach(({ plate, answer }) => {
    if (answer === plate.correct) score++;
    else errors[plate.type]++;
  });

  const accuracy = score / PLATES.length;

  let severity = "none";
  if (accuracy < 0.9) severity = "mild";
  if (accuracy < 0.6) severity = "moderate";
  if (accuracy < 0.3) severity = "severe";

  const inferredType = Object.keys(errors)
    .reduce((a, b) => (errors[a] > errors[b] ? a : b));

  const result = {
    score,
    max: PLATES.length,
    accuracy,
    severity,
    type: inferredType
  };

  showResults(result);

  // Send to background (Gemini)
  chrome.runtime.sendMessage({
    type: "ISHIHARA_RESULT",
    payload: result
  });

  // Send to popup
  chrome.runtime.sendMessage({
    type: "ISHIHARA_RESULT_POPUP",
    payload: result
  });
}

/* =========================
   RESULTS UI
========================= */

function showResults(result) {
  document.getElementById("huemate-test-content").innerHTML = `
    <h3>Test Completed</h3>
    <p>Score: ${result.score}/${result.max}</p>
    <p>Severity: ${result.severity}</p>
    <p>Type: ${result.type}</p>
    <button id="close-test">Close</button>
  `;

  document.getElementById("close-test").onclick = () => {
    document.getElementById("huemate-overlay").remove();
  };
}

/* =========================
   GLOBAL COLOR FILTER
========================= */

function applyColorMatrix(matrix) {
  let svg = document.getElementById("huemate-filter");
  if (!svg) {
    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); // Use createElementNS for SVG
    svg.id = "huemate-filter";
    svg.style.display = "none";
    svg.innerHTML = `
      <defs>
        <filter id="huemate">
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"></feColorMatrix>
        </filter>
      </defs>
    `;
    document.body.appendChild(svg);
    document.documentElement.style.filter = "url(#huemate)";
  }
  svg.querySelector("feColorMatrix").setAttribute("values", matrix.join(" "));
}
