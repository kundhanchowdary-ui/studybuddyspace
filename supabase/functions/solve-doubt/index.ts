// Edge function: Puter.js prompt guard (zero external API keys required)
// Validates request input and returns structured system + user prompts for Puter.js client execution.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { question, subject } = await req.json();
    const cleanQuestion = typeof question === "string" ? question.trim().slice(0, 2000) : "";
    const cleanSubject = typeof subject === "string" ? subject.trim().slice(0, 60) : "General";

    if (!cleanQuestion) {
      return new Response(JSON.stringify({ error: "Provide a question." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        provider: "puter",
        systemPrompt: `You are Study Buddy's Socratic AI tutor for ${cleanSubject}. Give 3 progressive hints (Hint 1, Hint 2, Hint 3) then '---' followed by the step-by-step solution and final answer.`,
        question: cleanQuestion,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Bad request" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
