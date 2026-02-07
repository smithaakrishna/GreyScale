console.log("Ishihara content script loaded");

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "OPEN_ISHIHARA_MODAL") {
    openTestModal();
  }
});

import { PLATES } from "./plates.js";

function findAttendTestButton() {
  const buttons = document.querySelectorAll("button, a");
  return [...buttons].find(btn =>
    btn.innerText.toLowerCase().includes("attend test")
  );
}

const observer = new MutationObserver(() => {
  const btn = findAttendTestButton();
  if (btn && !btn.dataset.ishiharaBound) {
    btn.dataset.ishiharaBound = "true";
    btn.addEventListener("click", openTestModal);
  }
});

observer.observe(document.body, { childList: true, subtree: true });



const iconURL = chrome.runtime.getURL("icons/icon128.png");

async function openTestModal() {
  if (document.getElementById("ishihara-modal")) return;

  const logo = document.getElementById("ishihara-logo");
  logo.src = chrome.runtime.getURL("icons/icon128.png");

  const htmlURL = chrome.runtime.getURL("content/modal.html");
  const html = await fetch(htmlURL).then(res => res.text());

  const modal = document.createElement("div");
  modal.id = "ishihara-modal";
  modal.innerHTML = html;

  document.body.appendChild(modal);

  document
    .getElementById("ishihara-close")
    .addEventListener("click", () => modal.remove());

  renderPrerequisite();
}

let userType = "Unsure";
let currentPlate = 0;
let answers = [];

function renderPrerequisite() {
  document.getElementById("ishihara-content").innerHTML = `
    <p>Do you know your color vision type?</p>
    <select id="cvd-type">
      <option>Unsure</option>
      <option>Normal</option>
      <option>Protanopia</option>
      <option>Deuteranopia</option>
      <option>Tritanopia</option>
    </select>
    <button id="start-test">Start Test</button>
  `;

  document.getElementById("start-test").onclick = () => {
    userType = document.getElementById("cvd-type").value;
    renderPlate();
  };
}
function renderPlate() {
  const plate = PLATES[currentPlate];
  const imgURL = chrome.runtime.getURL(`assets/plates/${plate.image}`);

  document.getElementById("ishihara-content").innerHTML = `
    <p>What number do you see?</p>
    <img src="${imgURL}" class="ishihara-plate"/>
    <input id="plate-answer" type="text" />
    <button id="next-plate">Next</button>
  `;

  document.getElementById("next-plate").onclick = () => {
    const answer = document.getElementById("plate-answer").value;
    answers.push({ plate, answer });
    currentPlate++;

    if (currentPlate < PLATES.length) {
      renderPlate();
    } else {
      finishTest();
    }
  };
}

function finishTest() {
  let score = 0;
  const errors = {
    red_green: 0,
    protan: 0,
    deutan: 0,
    tritan: 0
  };

  answers.forEach(({ plate, answer }) => {
    if (answer === plate.correct) {
      score++;
    } else {
      errors[plate.type]++;
    }
  });

  const accuracy = score / PLATES.length;

  let severity = "none";
  if (accuracy < 0.9) severity = "mild";
  if (accuracy < 0.6) severity = "moderate";
  if (accuracy < 0.3) severity = "severe";

  const inferredType =
    userType !== "Unsure"
      ? userType
      : Object.keys(errors).reduce((a, b) =>
          errors[a] > errors[b] ? a : b
        );

  const result = {
    score,
    max: PLATES.length,
    accuracy,
    severity,
    type: inferredType,
    errors
  };

  showResults(result);
}

function showResults(result) {
  document.getElementById("ishihara-content").innerHTML = `
    <h3>Test Completed</h3>
    <p>Score: ${result.score}/${result.max}</p>
    <p>Severity: ${result.severity}</p>
    <p>Type: ${result.type}</p>
    <button id="close-test">Close</button>
  `;

  document.getElementById("close-test").onclick = () => {
    document.getElementById("ishihara-modal").remove();
  };

  // 👉 SEND TO GEMINI HERE
  console.log("SEND TO GEMINI:", result);
}


