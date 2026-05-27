import { createClient } from "@supabase/supabase-js";

const POLL_ID = "main";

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

function freshState() {
  return {
    title: "Poll Studio",
    activeVoterId: "",
    voters: [],
    options: [
      { id: crypto.randomUUID(), text: "Pizza", votes: [] },
      { id: crypto.randomUUID(), text: "Tacos", votes: [] },
      { id: crypto.randomUUID(), text: "Sushi", votes: [] },
    ],
  };
}

export async function POST() {
  try {
    const state = freshState();
    const { error } = await supabase().from("poll_states").upsert({
      id: POLL_ID,
      state,
      updated_at: new Date().toISOString(),
    });

    if (error) throw error;
    return json(state);
  } catch (error) {
    return json({ error: error.message }, 500);
  }
}

export default {
  async fetch(request) {
    if (request.method === "POST") return POST(request);
    return json({ error: "Method not allowed." }, 405);
  },
};
