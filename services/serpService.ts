export const searchInternet = async (query: string, apiKey: string) => {
  if (!apiKey) {
    throw new Error("SerpAPI Key is missing. Please check your configuration.");
  }

  try {
    // Using a proxy or direct call if CORS allows (SerpAPI usually requires backend, but we'll try fetch for demo)
    // In production, this call should go through a backend proxy to hide the key and handle CORS.
    const url = `https://serpapi.com/search.json?q=${encodeURIComponent(query)}&api_key=${apiKey}&engine=google`;
    
    const response = await fetch(url);
    if (!response.ok) {
        if (response.status === 401) throw new Error("Invalid SerpAPI Key.");
        throw new Error("Network response was not ok");
    }
    
    const data = await response.json();
    
    if (data.error) {
        throw new Error(data.error);
    }
    
    // Extract meaningful snippets
    const snippets = data.organic_results?.slice(0, 3).map((r: any) => r.snippet).join('\n') || "";
    const images = data.images_results?.slice(0, 3).map((r: any) => r.original) || [];

    return { text: snippets, images };
  } catch (error) {
    console.error("Search Error:", error);
    throw error;
  }
};