const form = document.getElementById('form');
const selectionFieldset = document.getElementById('selection');
const selectAllCheckbox = document.getElementById('all');
const scenarioList = document.getElementById('scenarios');
const environmentSelect = document.getElementById('environment');
const runButton = document.getElementById('run');
const copyAllButton = document.getElementById('copy-all');
const statusText = document.getElementById('status');
const logList = document.getElementById('logs');
const filterGroup = document.getElementById('filter');
const searchInput = document.getElementById('search');
const allText = document.getElementById('all-text');
const noMatchText = document.getElementById('no-match');
const expandAllButton = document.getElementById('expand-all');
const collapseAllButton = document.getElementById('collapse-all');
const toggleSelectionButton = document.getElementById('toggle-selection');
const selectionBody = document.getElementById('selection-body');
const selectionSummary = document.getElementById('selection-summary');
const expandLogsButton = document.getElementById('expand-logs');
const collapseLogsButton = document.getElementById('collapse-logs');

const separator = '-'.repeat(105);

let results = []; // { name, outcome, log } of the latest run
let isRunning = false;

const checkboxes = (within = scenarioList) => [...within.querySelectorAll('input.scenario')];
// Hidden by the search, or inside a hidden group
const visibleCheckboxes = (within = scenarioList) => checkboxes(within).filter(box => !box.closest('[hidden]'));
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

// Scenario names are grouped by their ' - ' parts: 'ANI - Visa - All names match' is in the groups ANI and Visa.
// Every part before a ' - ' is a category, even with one scenario in it. A name without ' - ' is not in a category.
// The same rule is in README.md and scenarios/example.js.
const nameSeparator = ' - ';
const expandedGroups = new Set(); // group paths; groups start collapsed

const buildTree = names => groupNodes(names.map(name => ({ parts: name.split(nameSeparator), name })), '');

// items: { parts, name } where parts are the name parts below the parent group
// items: { parts, name } where parts are the name parts below the parent category. The order of the scenarios is kept.
function groupNodes(items, parentPath) {
    const nodes = [];
    const groups = new Map(); // category name: its items
    for (const item of items) {
        const [key, ...rest] = item.parts;
        if (!rest.length) {
            nodes.push({ label: key, name: item.name });
            continue;
        }
        if (!groups.has(key)) {
            groups.set(key, []);
            nodes.push({ label: key, path: parentPath ? `${parentPath}${nameSeparator}${key}` : key, items: groups.get(key) });
        }
        groups.get(key).push({ parts: rest, name: item.name });
    }
    for (const node of nodes.filter(node => node.items)) {
        node.children = groupNodes(node.items, node.path);
        delete node.items;
    }
    return nodes;
}

function renderNode(node, selected) {
    if (!node.children) {
        return create('div', { className: 'leaf' },
            create('label', { className: 'row', title: node.name },
                create('input', { type: 'checkbox', className: 'scenario', value: node.name, checked: selected.includes(node.name) }),
                create('span', { className: 'name', textContent: node.label })));
    }

    const expanded = expandedGroups.has(node.path);
    const twisty = create('button', {
        type: 'button', className: 'twisty', title: expanded ? 'Collapse' : 'Expand', ariaExpanded: String(expanded),
    });
    twisty.onclick = () => setExpanded(group, !group.classList.contains('expanded'));
    const group = create('div', { className: `group${expanded ? ' expanded' : ''}` },
        create('div', { className: 'row' },
            twisty,
            create('label', {},
                create('input', { type: 'checkbox', className: 'group-box' }),
                create('span', { className: 'name', textContent: node.label }),
                create('span', { className: 'group-count' }))),
        create('div', { className: 'children' }, ...node.children.map(child => renderNode(child, selected))));
    group.dataset.path = node.path;
    return group;
}

function setExpanded(group, expanded) {
    group.classList.toggle('expanded', expanded);
    const twisty = group.querySelector(':scope > .row > .twisty');
    twisty.ariaExpanded = String(expanded);
    twisty.title = expanded ? 'Collapse' : 'Expand';
    if (expanded) {
        expandedGroups.add(group.dataset.path);
    } else {
        expandedGroups.delete(group.dataset.path);
    }
}

// Also picks up edited scenarios after switching back from the editor
async function loadAsync() {
    if (isRunning) {
        return;
    }
    try {
        const { scenarios, environments } = await callApiAsync('/api/scenarios');
        const selected = selectedNames();
        scenarioList.replaceChildren(...buildTree(scenarios).map(node => renderNode(node, selected)));
        if (!environmentSelect.options.length) {
            environmentSelect.append(...environments.map(name => new Option(name)));
        }
    } catch (error) {
        statusText.textContent = `Scenarios were not loaded: ${error.message}`;
    }
    applySearch();
}

// Every word must be part of the full scenario name, in any letter case
function applySearch() {
    const words = searchInput.value.toLowerCase().split(/\s+/).filter(Boolean);
    scenarioList.classList.toggle('searching', words.length > 0);
    for (const box of checkboxes()) {
        const name = box.value.toLowerCase();
        box.closest('.leaf').hidden = !words.every(word => name.includes(word));
    }
    // Deepest groups first, so a parent sees whether its child groups are hidden
    for (const group of [...scenarioList.querySelectorAll('.group')].reverse()) {
        group.hidden = !group.querySelector(':scope > .children > :not([hidden])');
        const total = checkboxes(group).length;
        const shown = visibleCheckboxes(group).length;
        group.querySelector('.group-count').textContent = words.length ? ` (${shown} of ${total})` : ` (${total})`;
    }
    noMatchText.hidden = !words.length || visibleCheckboxes().length > 0;
    allText.textContent = words.length ? 'Select all shown' : 'Select all';
    updateControls();
}

// Ticked, unticked or partly ticked, from the scenarios that are shown
function showState(box, boxes) {
    const count = boxes.filter(item => item.checked).length;
    box.checked = count > 0 && count === boxes.length;
    box.indeterminate = count > 0 && !box.checked;
}

function updateControls() {
    const count = selectedNames().length;
    showState(selectAllCheckbox, visibleCheckboxes());
    for (const group of scenarioList.querySelectorAll('.group')) {
        showState(group.querySelector('.group-box'), visibleCheckboxes(group));
    }
    runButton.querySelector('.label').textContent = `Run selected (${count})`;
    runButton.disabled = isRunning || !count;
    selectionFieldset.disabled = environmentSelect.disabled = isRunning;
    copyAllButton.disabled = isRunning || !results.length;
    expandLogsButton.disabled = collapseLogsButton.disabled = !results.length;
    selectionSummary.textContent = `${count} selected`;
    updateFilterCounts();
}

// Hides everything in the Scenarios section except its title, which then shows how many are selected.
// The section is shown every time the page opens.
function showSelection(shown) {
    selectionBody.hidden = !shown;
    selectionSummary.hidden = shown;
    toggleSelectionButton.ariaExpanded = String(shown);
    toggleSelectionButton.title = shown ? 'Hide the scenario selection' : 'Show the scenario selection';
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
    // Same look and icon as the toolbar's copy button
    const copyButton = create('button', { type: 'button', className: 'tool', title: 'Copy this log' },
        document.querySelector('.copy-icon').cloneNode(true), create('span', { className: 'label', textContent: 'Copy log' }));
    copyButton.onclick = event => {
        event.preventDefault(); // keeps the log open
        copyAsync(copyButton, copyText({ name, log }));
    };
    logList.append(create('details', { open: true },
        create('summary', {}, `${name} `, create('span', { className: outcome, textContent: outcome }), copyButton),
        create('pre', { textContent: log })));
    applyFilter();
    updateFilterCounts();
}

// ── Filter ───────────────────────────────────────────────────────────

// An error (precondition or connection) counts as failed
const filterOf = outcome => outcome === 'passed' ? 'passed' : 'failed';
const selectedFilter = () => filterGroup.querySelector('input:checked').value;

function applyFilter() {
    const filter = selectedFilter();
    results.forEach(({ outcome }, index) => {
        logList.children[index].hidden = filter !== 'all' && filterOf(outcome) !== filter;
    });
}

function updateFilterCounts() {
    for (const input of filterGroup.querySelectorAll('input')) {
        const count = input.value === 'all'
            ? results.length
            : results.filter(({ outcome }) => filterOf(outcome) === input.value).length;
        input.parentElement.querySelector('.count').textContent = count;
    }
}

async function copyAsync(button, text) {
    // Only the text changes, so an icon stays
    const target = button.querySelector('.label') ?? button;
    const label = target.textContent;
    try {
        await navigator.clipboard.writeText(text);
        target.textContent = 'Copied';
    } catch {
        target.textContent = 'Copying was blocked';
    }
    button.disabled = true;
    setTimeout(() => {
        target.textContent = label;
        button.disabled = false;
        updateControls();
    }, 1500);
}

form.onsubmit = event => { event.preventDefault(); runAsync(); };
scenarioList.onchange = event => {
    // A group box ticks or unticks the scenarios in it that are shown
    if (event.target.classList.contains('group-box')) {
        const group = event.target.closest('.group');
        visibleCheckboxes(group).forEach(box => { box.checked = event.target.checked; });
    }
    updateControls();
};
searchInput.oninput = applySearch;
toggleSelectionButton.onclick = () => showSelection(selectionBody.hidden);
expandLogsButton.onclick = () => logList.querySelectorAll('details').forEach(details => { details.open = true; });
collapseLogsButton.onclick = () => logList.querySelectorAll('details').forEach(details => { details.open = false; });
showSelection(true);
expandAllButton.onclick = () => scenarioList.querySelectorAll('.group').forEach(group => setExpanded(group, true));
collapseAllButton.onclick = () => scenarioList.querySelectorAll('.group').forEach(group => setExpanded(group, false));
filterGroup.onchange = applyFilter;
selectAllCheckbox.onchange = () => {
    visibleCheckboxes().forEach(box => { box.checked = selectAllCheckbox.checked; });
    updateControls();
};
copyAllButton.onclick = () => copyAsync(copyAllButton, results.map(copyText).join('\n'));
window.onfocus = loadAsync;
loadAsync();
