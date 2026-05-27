import { createClient } from "@supabase/supabase-js";

const POLL_ID = "main";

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

function json(body, status = 200) {
  return Response.json(body, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

function supabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  }

  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

function normalizeState(nextState) {
  if (!nextState || !Array.isArray(nextState.voters) || !Array.isArray(nextState.options)) {
    return initialState;
  }

  return {
    title: String(nextState.title || "Poll Studio").slice(0, 60),
    activeVoterId: "",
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

async function getState(client) {
  const { data, error } = await client
    .from("poll_states")
    .select("state")
    .eq("id", POLL_ID)
    .maybeSingle();

  if (error) throw error;
  if (data?.state) return normalizeState(data.state);

  const state = initialState;
  await saveState(client, state);
  return state;
}

async function saveState(client, state) {
  const { error } = await client.from("poll_states").upsert({
    id: POLL_ID,
    state,
    updated_at: new Date().toISOString(),
  });

  if (error) throw error;
}

export async function GET() {
  try {
    return json(await getState(supabase()));
  } catch (error) {
    return json({ error: error.message }, 500);
  }
}

export async function PUT(request) {
  try {
    const client = supabase();
    const state = normalizeState(await request.json());
    await saveState(client, state);
    return json(state);
  } catch (error) {
    return json({ error: error.message }, 400);
  }
}

export default {
  async fetch(request) {
    if (request.method === "GET") return GET(request);
    if (request.method === "PUT") return PUT(request);
    return json({ error: "Method not allowed." }, 405);
  },
};
