import fs from 'node:fs/promises';
import http from 'node:http';
import { environments } from '../config/config.js';
import { runScenarioAsync } from '../engine/runner.js';

// scenarios/scenarios.js belongs to the user and git ignores it. On the first start it is created from the template.
const scenariosFile = new URL('../../scenarios/scenarios.js', import.meta.url);
try {
    await fs.copyFile(new URL('../../scenarios/example.js', import.meta.url), scenariosFile, fs.constants.COPYFILE_EXCL);
    console.log('Created scenarios/scenarios.js from scenarios/example.js. Add your scenarios there.');
} catch (error) {
    if (error.code !== 'EEXIST') {
        throw error;
    }
}
const { scenarios } = await import(scenariosFile);

const port = Number(process.env.PORT) || 4600;
const resultsFolder = new URL('../../results/', import.meta.url);
const pageFolder = new URL('./page/', import.meta.url);

async function handleAsync(request) {
    // Together with the JSON check below, this prevents other websites from running scenarios
    if (![`localhost:${port}`, `127.0.0.1:${port}`].includes(request.headers.host)) {
        return [403, { error: 'Only local access is allowed' }];
    }

    switch (`${request.method} ${request.url}`) {
        case 'GET /':
            return [200, await fs.readFile(new URL('index.html', pageFolder)), 'text/html'];
        case 'GET /styles.css':
            return [200, await fs.readFile(new URL('styles.css', pageFolder)), 'text/css'];
        case 'GET /page.js':
            return [200, await fs.readFile(new URL('page.js', pageFolder)), 'text/javascript'];
        case 'GET /api/scenarios':
            return [200, { environments, scenarios: scenarios.map(({ name }) => name) }];
        case 'POST /api/run':
            return runAsync(request);
        default:
            return [404, { error: 'Not found' }];
    }
}

async function runAsync(request) {
    if (request.headers['content-type'] !== 'application/json') {
        return [415, { error: 'Only application/json is accepted' }];
    }
    const { scenario: name, environment } = JSON.parse(Buffer.concat(await request.toArray()));
    const scenario = scenarios.find(item => item.name === name);
    if (!scenario || !environments.includes(environment)) {
        return [400, { error: 'Unknown scenario or environment' }];
    }

    const result = await runScenarioAsync(scenario, environment);
    await fs.mkdir(resultsFolder, { recursive: true });
    const fileName = `${new Date().toISOString()} ${environment} ${name}`.replace(/[^\w -]/g, '-');
    await fs.writeFile(new URL(`${encodeURIComponent(fileName)}.txt`, resultsFolder), result.log);
    return [200, result];
}

const server = http.createServer(async (request, response) => {
    const [status, content, type = 'application/json'] =
        await handleAsync(request).catch(error => [500, { error: error.message }]);
    response.writeHead(status, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store' });
    response.end(type === 'application/json' ? JSON.stringify(content) : content);
});

// Only reachable from this computer
server.listen(port, '127.0.0.1', () => console.log(`API scenario runner: http://localhost:${port}`));
