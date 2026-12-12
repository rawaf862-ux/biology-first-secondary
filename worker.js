const MODEL = "@cf/zai-org/glm-4.7-flash";
const MAX_BODY_BYTES = 12000;
const ALLOWED_HOSTS = [
  "biology-first-secondary.vercel.app",
  "rawaf862-ux.github.io"
];

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(origin)
    }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    let host = "";
    try { host = new URL(origin).hostname; } catch {}

    const allowed = ALLOWED_HOSTS.includes(host) ||
      (host.endsWith(".vercel.app") && host.includes("biology-first-secondary"));

    if (request.method === "OPTIONS") {
      if (!allowed) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (!allowed) return new Response("Forbidden origin", { status: 403 });
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, origin);
    if (!env.AI || typeof env.AI.run !== "function") {
      return json({ error: "AI binding is not configured" }, 503, origin);
    }

    const declaredLength = Number(request.headers.get("Content-Length") || 0);
    if (declaredLength > MAX_BODY_BYTES) return json({ error: "Request too large" }, 413, origin);

    let body;
    try { body = await request.json(); }
    catch { return json({ error: "Invalid JSON" }, 400, origin); }

    const question = typeof body.question === "string" ? body.question.trim().slice(0, 280) : "";
    const language = body.language === "en" ? "en" : "ar";
    const lessons = Array.isArray(body.lessons) ? body.lessons.slice(0, 5) : [];
    if (!question) return json({ error: "Question is required" }, 400, origin);

    const context = lessons.map((item) => [
      "الفصل: " + String(item.chapter || "").slice(0, 100),
      "الدرس: " + String(item.lesson || "").slice(0, 30),
      "العنوان: " + String(item.title || "").slice(0, 180),
      "الملخص: " + String(item.summary || "").slice(0, 900),
      "نقاط الدرس: " + (Array.isArray(item.points) ? item.points.slice(0, 8).map(x => String(x).slice(0, 180)).join("؛ ") : "")
    ].join("\n")).join("\n\n").slice(0, 7000);

    const system = language === "en"
      ? "You are a careful Biology 1 tutor for first-year secondary students. Answer in clear, concise English. Stay focused on biology and the supplied Saudi Biology 1 course context. Use the supplied notes first. Do not invent textbook citations. If the notes do not cover the answer, say so and label any extra information as general scientific knowledge. Keep explanations age-appropriate."
      : "أنت مساعد تعليمي متخصص في مقرر أحياء 1 للصف الأول الثانوي. أجب بالعربية الواضحة والمبسطة. التزم بموضوعات الأحياء وبالسياق المرفق من المنهج السعودي. اعتمد على المقتطفات أولًا، ولا تخترع مراجع أو أرقام صفحات. إذا لم تتضمن المقتطفات الإجابة، فقل ذلك بوضوح، ويمكنك إضافة معرفة علمية عامة مع تمييزها عن محتوى المنهج. لا تجب عن الطلبات الخارجة عن نطاق الأحياء، ووجّه الطالب بلطف إلى سؤال متعلق بالمقرر. اجعل الشرح مناسبًا لعمر الطالب.";

    try {
      const result = await env.AI.run(MODEL, {
        messages: [
          { role: "system", content: system + "\n\nمقتطفات المنهج:\n" + context },
          { role: "user", content: question }
        ],
        max_tokens: 500,
        temperature: 0.25
      });
      const answer = result?.response || result?.choices?.[0]?.message?.content || "";
      if (!answer) return json({ error: "Empty model response" }, 502, origin);
      return json({ answer }, 200, origin);
    } catch (error) {
      return json({ error: "AI request failed", detail: String(error?.message || error).slice(0, 180) }, 502, origin);
    }
  }
};
