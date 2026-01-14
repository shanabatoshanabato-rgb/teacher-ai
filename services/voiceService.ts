export const speakText = async (text: string, apiKey: string, language: 'en' | 'ar') => {
  if (!apiKey) {
      throw new Error("ElevenLabs API Key is missing. Please check your configuration.");
  }

  try {
    const voiceId = language === 'ar' ? '21m00Tcm4TlvDq8ikWAM' : '21m00Tcm4TlvDq8ikWAM'; // Rachel (default)
    const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Accept': 'audio/mpeg',
        'Content-Type': 'application/json',
        'xi-api-key': apiKey,
      },
      body: JSON.stringify({
        text: text,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.5
        }
      })
    });

    if (!response.ok) {
        if (response.status === 401) throw new Error("Invalid ElevenLabs API Key.");
        throw new Error("Voice generation failed.");
    }

    const blob = await response.blob();
    const audio = new Audio(URL.createObjectURL(blob));
    audio.play();
  } catch (error) {
    console.error("ElevenLabs Error:", error);
    throw error; // Re-throw to allow UI handling
  }
};

let recognitionInstance: any = null;

export const startListening = (
  language: 'en' | 'ar',
  onResult: (text: string) => void,
  onEnd: () => void
) => {
  stopListening(); // Ensure any previous session is closed

  // @ts-ignore
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  
  if (!SpeechRecognition) {
    alert("Speech recognition not supported in this browser.");
    onEnd();
    return;
  }

  recognitionInstance = new SpeechRecognition();
  recognitionInstance.lang = language === 'ar' ? 'ar-SA' : 'en-US';
  recognitionInstance.interimResults = false;
  recognitionInstance.maxAlternatives = 1;

  recognitionInstance.onresult = (event: any) => {
    const text = event.results[0][0].transcript;
    onResult(text);
  };

  recognitionInstance.onerror = (event: any) => {
    console.error("Speech Recognition Error", event.error);
    // onend will fire after error
  };

  recognitionInstance.onend = () => {
     onEnd();
     recognitionInstance = null;
  };

  recognitionInstance.start();
};

export const stopListening = () => {
  if (recognitionInstance) {
    recognitionInstance.stop();
    recognitionInstance = null;
  }
};