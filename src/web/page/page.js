const form = document.getElementById('form');
const selectionFieldset = document.getElementById('selection');
const selectAllCheckbox = document.getElementById('all');
const scenarioList = document.getElementById('scenarios');
const environmentSelect = document.getElementById('environment');
const runButton = document.getElementById('run');
const copyAllButton = document.getElementById('copy-all');
const statusText = document.getElementById('status');
const logList = document.getElementById('logs');

const separator = '-'.repeat(105);

let results = []; // { name, outcome, log } of the latest run
let isRunning = false;

const checkboxes = () => [...scenarioList.querySelectorAll('input')];
const selectedNames = () => checkboxes().filter(box => box.checked).map(box => box.value);

function create(tag, properties, ...children) {
    const element = Object.assign(document.createElement(tag), properties);
    element.append(...children);
    return element;
}

async function callApiAsync(path, options) {
    const response = await fetch(path, options);
    const content = await response.json();
    if (!response.ok) {
        throw new Error(content.error);
    }
    return content;
}

// ── Selection ────────────────────────────────────────────────────────

// Also picks up edited scenarios after switching back from the editor
async function loadAsync() {
    if (isRunning) {
        return;
    }
    try {
        const { scenarios, environments } = await callApiAsync('/api/scenarios');
        const selected = selectedNames();
        scenarioList.replaceChildren(...scenarios.map(name => create('label', {},
            create('input', { type: 'checkbox', value: name, checked: selected.includes(name) }), ` ${name}`)));
        if (!environmentSelect.options.length) {
            environmentSelect.append(...environments.map(name => new Option(name)));
        }
    } catch (error) {
        statusText.textContent = `Scenarios were not loaded: ${error.message}`;
    }
    updateControls();
}

function updateControls() {
    const count = selectedNames().length;
    selectAllCheckbox.checked = count > 0 && count === checkboxes().length;
    selectAllCheckbox.indeterminate = count > 0 && !selectAllCheckbox.checked;
    runButton.textContent = `Run selected (${count})`;
    runButton.disabled = isRunning || !count;
    selectionFieldset.disabled = environmentSelect.disabled = isRunning;
    copyAllButton.disabled = isRunning || !results.length;
}

// ── Run ──────────────────────────────────────────────────────────────

async function runAsync() {
    const names = selectedNames();
    const environment = environmentSelect.value;
    results = [];
    isRunning = true;
    updateControls();
    logList.replaceChildren();

    // One after another: the next scenario starts after the previous one has finished
    for (const name of names) {
        statusText.textContent = `Running ${results.length + 1} of ${names.length}: ${name}`;
        const result = { name, ...await runScenarioAsync(name, environment) };
        results.push(result);
        showLog(result);
    }

    isRunning = false;
    updateControls();
    const passed = results.filter(({ outcome }) => outcome === 'passed').length;
    statusText.textContent = `${passed} of ${results.length} passed`;
}

async function runScenarioAsync(scenario, environment) {
    try {
        return await callApiAsync('/api/run', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ scenario, environment }),
        });
    } catch (error) {
        return { outcome: 'error', log: `❌ FAIL: ${error.message}` };
    }
}

// ── Logs ─────────────────────────────────────────────────────────────

// Used by both copy buttons
const copyText = ({ name, log }) => `=== ${name} ===\n${log}\n${separator}`;

function showLog({ name, outcome, log }) {
    const copyButton = create('button', { type: 'button', textContent: 'Copy log' });
    copyButton.onclick = event => {
        event.preventDefault(); // keeps the log open
        copyAsync(copyButton, copyText({ name, log }));
    };
    logList.append(create('details', { open: true },
        create('summary', {}, `${name} `, create('span', { className: outcome, textContent: outcome }), copyButton),
        create('pre', { textContent: log })));
}

async function copyAsync(button, text) {
    const label = button.textContent;
    try {
        await navigator.clipboard.writeText(text);
        button.textContent = 'Copied';
    } catch {
        button.textContent = 'Copying was blocked';
    }
    button.disabled = true;
    setTimeout(() => {
        button.textContent = label;
        button.disabled = false;
        updateControls();
    }, 1500);
}

form.onsubmit = event => { event.preventDefault(); runAsync(); };
scenarioList.onchange = updateControls;
selectAllCheckbox.onchange = () => {
    checkboxes().forEach(box => { box.checked = selectAllCheckbox.checked; });
    updateControls();
};
copyAllButton.onclick = () => copyAsync(copyAllButton, results.map(copyText).join('\n'));
window.onfocus = loadAsync;
loadAsync();
