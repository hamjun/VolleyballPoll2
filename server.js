const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const PORT = Number(process.env.PORT || 5175);
const HOST = process.env.HOST || "0.0.0.0";
const ROOT = __dirname;
const DATA_FILE = path.join(ROOT, "poll-state.json");

const initialState = {
  title: "Poll Studio",
  activeVoterId: "",
  voters: [],
  options: [
    { id: crypto.randomUUID(), text: "Pizza", votes: [] },
    { id: crypto.randomUUID(), text: "Tacos", votes: [] },
    { id: crypto.randomUUID(), text: "Sushi", votes: [] },
  ],
};

let state = loadState();

function loadState() {
  try {
    return normalizeState(JSON.parse(fs.readFileSync(DATA_FILE, "utf8")));
  } catch {
    return initialState;
  }
}

function saveState() {
  fs.writeFile(DATA_FILE, JSON.stringify(state, null, 2), (error) => {
    if (error) console.error("Could not save poll state:", error);
  });
}

function sendJson(response, status, body) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  response.end(JSON.stringify(body));
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        request.destroy();
        reject(new Error("Request body is too large."));
      }
    });
    request.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
    request.on("error", reject);
  });
}

function normalizeState(nextState) {
  if (!nextState || !Array.isArray(nextState.voters) || !Array.isArray(nextState.options)) {
    return initialState;
  }

  return {
    title: String(nextState.title || "Poll Studio").slice(0, 60),
    activeVoterId: String(nextState.activeVoterId || ""),
    voters: nextState.voters.map((voter) => ({
      id: String(voter.id || crypto.randomUUID()),
      name: String(voter.name || "Guest").slice(0, 40),
    })),
    options: nextState.options.map((option) => ({
      id: String(option.id || crypto.randomUUID()),
      text: String(option.text || "Untitled option").slice(0, 80),
      votes: Array.isArray(option.votes) ? option.votes.map(String) : [],
    })),
  };
}

function serveFile(request, response) {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const requestedPath = url.pathname === "/" ? "/index.html" : url.pathname;
  const filePath = path.normalize(path.join(ROOT, requestedPath));

  if (!filePath.startsWith(ROOT)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }

    const extension = path.extname(filePath);
    const contentTypes = {
      ".html": "text/html; charset=utf-8",
      ".js": "text/javascript; charset=utf-8",
      ".css": "text/css; charset=utf-8",
    };

    response.writeHead(200, {
      "content-type": contentTypes[extension] || "application/octet-stream",
      "cache-control": "no-store",
    });
    response.end(data);
  });
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);

  if (url.pathname === "/api/state" && request.method === "GET") {
    sendJson(response, 200, state);
    return;
  }

  if (url.pathname === "/api/state" && request.method === "PUT") {
    try {
      state = normalizeState(await readJson(request));
      saveState();
      sendJson(response, 200, state);
    } catch {
      sendJson(response, 400, { error: "Invalid poll state." });
    }
    return;
  }

  if (url.pathname === "/api/reset" && request.method === "POST") {
    state = normalizeState({
      title: "Poll Studio",
      activeVoterId: "",
      voters: [],
      options: [
        { id: crypto.randomUUID(), text: "Pizza", votes: [] },
        { id: crypto.randomUUID(), text: "Tacos", votes: [] },
        { id: crypto.randomUUID(), text: "Sushi", votes: [] },
      ],
    });
    saveState();
    sendJson(response, 200, state);
    return;
  }

  serveFile(request, response);
});

server.listen(PORT, HOST, () => {
  console.log(`Poll app running at http://${HOST}:${PORT}/`);
});
