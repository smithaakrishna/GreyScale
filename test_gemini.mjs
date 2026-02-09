import { getMatrix } from "./background/gemini.js";
import fs from "fs";

// Mock profile for validation
const mockProfile = {
    type: "Protanopia",
    severity: "Moderate",
    score: 5,
    max: 10
};

function log(msg) {
    console.log(msg);
    fs.appendFileSync("test_output.txt", msg + "\n");
}

log("🧪 Starting Gemini Integration Test...");
log("Using profile: " + JSON.stringify(mockProfile));

if (!globalThis.fetch) {
    log("⚠️  Warning: global fetch is not defined. This test requires Node.js v18+ or a fetch polyfill.");
}

async function runTest() {
    try {
        const start = Date.now();
        log("⏳ Sending request to Gemini...");

        const matrix = await getMatrix(mockProfile);
        const end = Date.now();
        const duration = ((end - start) / 1000).toFixed(2);

        log(`\n✅ Success! Received response in ${duration}s`);
        log("Generated Matrix: " + JSON.stringify(matrix));

        // Validation
        if (Array.isArray(matrix) && matrix.length === 20) {
            log("✅ Validation Passed: Matrix is an array of 20 numbers.");

            // Check for valid numbers (not NaN)
            const hasInvalid = matrix.some(n => typeof n !== 'number' || isNaN(n));
            if (hasInvalid) {
                log("❌ Validation Failed: Matrix contains non-numeric values.");
            } else {
                log("✅ Validation Passed: All elements are numbers.");
            }
        } else {
            log(`❌ Validation Failed: Expected array of length 20, got ${Array.isArray(matrix) ? "array of length " + matrix.length : typeof matrix}`);
        }

    } catch (error) {
        log("\n❌ Test Failed: " + error);
        if (error.cause) log("Cause: " + error.cause);
    }
}

fs.writeFileSync("test_output.txt", ""); // Clear previous log
runTest();
