export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "AI service is not configured yet." });
  }

  try {
    const { question, lesson, context } = req.body || {};
    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({ error: "اكتب سؤالك أولاً." });
    }
    if (question.length > 3000) {
      return res.status(400).json({ error: "السؤال طويل جداً." });
    }

    const prompt = [
      "أنت مساعد تعليمي لمقرر الأحياء للصف الأول الثانوي في السعودية، الفصل الدراسي الأول.",
      "أجب بالعربية الواضحة المبسطة ما لم يطلب الطالب الإنجليزية.",
      "اشرح المفاهيم بدقة وبأسلوب مناسب للمرحلة الثانوية، واستخدم أمثلة قصيرة.",
      "التزم بالمعلومات العلمية الصحيحة. إذا لم تكن متأكداً أو لم يتوفر نص الدرس، صرّح بذلك ولا تخترع معلومة أو تنسبها للكتاب.",
      "لا تدّعِ أنك راجعت صفحة من الكتاب ما لم يكن نصها ضمن السياق.",
      lesson ? "الدرس الحالي: " + String(lesson).slice(0, 300) : "",
      context ? "محتوى الدرس المتاح: " + String(context).slice(0, 12000) : ""
    ].filter(Boolean).join("\n");

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        instructions: prompt,
        input: question.trim(),
        max_output_tokens: 700
      })
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("OpenAI API error:", data);
      return res.status(502).json({ error: "تعذر الحصول على إجابة الآن. حاول لاحقاً." });
    }

    const answer = (data.output || [])
      .flatMap(item => item.content || [])
      .filter(part => part.type === "output_text")
      .map(part => part.text)
      .join("\n")
      .trim();

    return res.status(200).json({ answer: answer || "لم أتمكن من صياغة إجابة. جرّب سؤالاً آخر." });
  } catch (error) {
    console.error("AI route error:", error);
    return res.status(500).json({ error: "حدث خطأ أثناء معالجة السؤال." });
  }
}