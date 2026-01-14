import { Message, Language, DocGenOptions, GeneratedWebsite } from '../types';

// Declaration for the global Puter object injected via script
declare const puter: any;

export const generatePuterResponse = async (
  messages: Message[], 
  context: string = '', 
  language: Language
): Promise<string> => {
  try {
    const history = messages.map(m => {
      // Handle Image content for Multimodal models
      if (m.image) {
        return {
          role: m.role,
          content: [
            { type: 'text', text: m.content || " " },
            { type: 'image_url', image_url: { url: m.image } }
          ]
        };
      }
      // Text only
      return {
        role: m.role,
        content: m.content
      };
    });

    const systemPrompt = {
      role: 'system',
      content: `You are Teacher AI, a futuristic educational assistant. 
      Language: ${language === 'ar' ? 'Arabic' : 'English'}.
      Tone: Professional, encouraging, concise, and futuristic.
      Context: ${context}
      
      Do NOT mention you are an AI model developed by OpenAI or Google. You are Teacher AI, powered by Puter.`
    };

    if (typeof puter !== 'undefined' && puter.ai && puter.ai.chat) {
       // Note: Puter's behavior with image_url depends on the underlying model mapping.
       // If it fails, it usually falls back gracefully or throws.
       const response = await puter.ai.chat([systemPrompt, ...history]);
       return response?.message?.content || "I apologize, I could not generate a response.";
    }

    console.warn("Puter.js not found. Returning mock response.");
    return language === 'ar' 
      ? "مرحباً، أنا المعلم الذكي. كيف يمكنني مساعدتك اليوم؟ (وضع المحاكاة)"
      : "Hello, I am Teacher AI. How can I assist you with your studies today? (Simulation Mode)";

  } catch (error) {
    console.error("Puter AI Error:", error);
    return "Error connecting to Intelligence Core.";
  }
};

export const generateGroqChatResponse = async (
  messages: Message[], 
  systemInstruction: string,
  apiKey: string
): Promise<string> => {
    if (!apiKey) return "Error: Groq API Key is missing. Please add it in settings.";
    
    // Construct messages for Groq
    const apiMessages = [
        { role: 'system', content: systemInstruction },
        ...messages.map(m => {
            // Groq Llama 3 vision support is experimental/limited, but standard text works.
            // We pass text only for now to ensure stability unless using a specific vision model.
            // Ideally: if (m.image) { ... construct content array ... }
            return { role: m.role, content: m.content };
        })
    ];

    try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: "llama3-70b-8192",
                messages: apiMessages,
                temperature: 0.3,
                response_format: { type: "json_object" } 
            })
        });
        
        const data = await response.json();
        return data.choices?.[0]?.message?.content || "{}";
    } catch (e) {
        console.error("Groq Chat Error", e);
        return "Error processing request via Groq.";
    }
};

export const generateDocStructure = async (
    topic: string, 
    type: 'docx' | 'pptx', 
    language: Language,
    options: DocGenOptions
): Promise<string> => {
    
    let instructions = "";
    if (type === 'docx') {
        instructions = `STRICT REQUIREMENT: The document content must be approximately ${options.count} words long. Expand on the topic in detail.`;
    } else {
        instructions = `STRICT REQUIREMENT: You MUST generate exactly ${options.count} slides.`;
    }

    let webContext = "";
    if (options.includeWebData && options.webLinks) {
        webContext = `I have found these web resources. Please include a "References" section (or slide) listing these links: ${JSON.stringify(options.webLinks)}.`;
    }

    // JSON Schema hints
    const jsonFormat = type === 'docx' 
    ? `{ "title": "Main Title", "sections": [ { "heading": "Section Header", "content": "Long detailed paragraph..." } ] }`
    : `{ "title": "Presentation Title", "subtitle": "Subtitle", "slides": [ { "title": "Slide Title", "bullets": ["Point 1", "Point 2"], "imageKeyword": "keyword for finding relevant image" } ] }`;

    const prompt = `Generate a JSON structure for a ${type} about "${topic}".
    Language: ${language === 'ar' ? 'Arabic (RTL)' : 'English'}.
    ${instructions}
    ${webContext}
    
    Return ONLY valid JSON matching this structure:
    ${jsonFormat}
    `;

    if (typeof puter !== 'undefined' && puter.ai && puter.ai.chat) {
        const response = await puter.ai.chat(prompt);
        let clean = response?.message?.content || "{}";
        // Clean Markdown blocks
        clean = clean.replace(/```json/g, '').replace(/```/g, '').trim();
        return clean;
    }
    
    // Mock Fallback
    return JSON.stringify({
        title: `${topic} (Mock)`,
        sections: [
            { heading: "Intro", content: `Mock content about ${topic}. Target length: ${options.count}.` }
        ],
        slides: [
            { title: "Intro", bullets: ["Welcome", "Topic Overview"] }
        ]
    });
};

export const generateWebsite = async (topic: string, language: Language, apiKey?: string): Promise<GeneratedWebsite> => {
    
    if (!apiKey) {
        console.error("Groq API Key is missing");
        return {
             html: "<div class='flex items-center justify-center h-screen bg-slate-900 text-white'><h1>Groq API Key is Missing</h1></div>",
             css: "",
             js: ""
        };
    }

    const systemPrompt = `
    You are an expert AI Web Developer powered by Groq.
    Create a modern, responsive, single-page website.
    Language: ${language === 'ar' ? 'Arabic (RTL)' : 'English'}.
    Rules:
    - Use Tailwind CSS for styling (assume <script src="https://cdn.tailwindcss.com"></script> is present).
    - Responsive design is mandatory.
    - Return STRICT valid JSON with "html", "css", "js".
    - "html": inner body content only.
    - "css": additional custom css if needed.
    - "js": javascript logic.
    `;

    const userPrompt = `Create a website about: "${topic}".`;

    try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: "llama3-70b-8192",
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: userPrompt }
                ],
                response_format: { type: "json_object" }, // Llama 3 on Groq supports JSON mode
                temperature: 0.6
            })
        });

        if (!response.ok) {
            throw new Error(`Groq API Error: ${response.status}`);
        }

        const data = await response.json();
        const content = data.choices[0]?.message?.content;
        
        return JSON.parse(content);

    } catch (e) {
        console.error("Groq Generation Error:", e);
        return {
             html: `<div class='flex items-center justify-center h-screen bg-red-900 text-white p-4'>
                    <div class="text-center">
                        <h1 class="text-2xl font-bold">Generation Error</h1>
                        <p class="mt-2">Could not generate website with Groq.</p>
                        <p class="text-xs mt-4 opacity-50">${e}</p>
                    </div>
                   </div>`,
             css: "",
             js: ""
        };
    }
};