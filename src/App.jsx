
import { useState, useRef } from "react";
import "./App.css";

function App() {
  const [mode, setMode] = useState("learning");
  const [connected, setConnected] = useState(false);
  const [status, setStatus] = useState("Ready to connect");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [listening, setListening] = useState(false);

  const isProcessingRef = useRef(false);
  const recognitionRef = useRef(null);
  const callActiveRef = useRef(false);

  // Start listening
  const startListening = (isCall = false) => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setStatus("Speech recognition is not supported");
      return;
    }

    if (isCall && !callActiveRef.current) return;
    if (isProcessingRef.current) return;

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    recognition.lang = "en-IN";
    recognition.maxAlternatives = 1;
    recognition.continuous = true;
  recognition.interimResults = true;

    recognition.onstart = () => {
      setListening(true);
      setStatus("Listening to you...");
    };

    recognition.onresult = (event) => {
      let spokenText = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          spokenText += event.results[i][0].transcript;
        }
      }

      if (spokenText.trim()) {
        recognition.stop();
        setMessage("");
        sendMessage(spokenText.trim());
      }
    };

    recognition.onerror = (event) => {
      console.error("Speech Recognition Error:", event.error);
      setListening(false);
      setStatus("Voice error: " + event.error);
    };

    recognition.onend = () => {
      setListening(false);
    };

    try {
      recognition.start();
    } catch (error) {
      setListening(false);
      setStatus("Please try again");
    }
  };

  // Start voice call
  const startCall = () => {
    callActiveRef.current = true;
    setConnected(true);
    setStatus("Starting conversation...");
    startListening(true);
  };

  // End voice call
  const endCall = () => {
    callActiveRef.current = false;

    if (recognitionRef.current) {
      recognitionRef.current.abort();
      recognitionRef.current = null;
    }

    window.speechSynthesis.cancel();
    isProcessingRef.current = false;

    setConnected(false);
    setListening(false);
    setStatus("Call disconnected");
  };

  // Send message to Gemini
  const sendMessage = async (spokenText) => {
    const text = (spokenText || message).trim();

    if (!text || isProcessingRef.current) return;

    isProcessingRef.current = true;

    setMessages((prev) => [...prev, "You: " + text]);
    setMessage("");
    setStatus("Thinking...");

    try {
      const response = await fetch(
        "https://zee-ai-3y50.onrender.com/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: text,
            mode: mode,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      const reply = (data.reply || "").trim();
      const formattedReply = reply
        ? reply.charAt(0).toUpperCase() + reply.slice(1)
        : "Sorry, I couldn't generate a reply.";

      setMessages((prev) => [
        ...prev,
        "Zee AI: " + formattedReply,
      ]);

      // Speak the AI response
      if ("speechSynthesis" in window) {
        const synth = window.speechSynthesis;
        synth.cancel();

        const speech = new SpeechSynthesisUtterance(formattedReply);
        const voices = synth.getVoices();

        const preferredVoice =
          voices.find((v) => v.lang.toLowerCase() === "en-in") ||
          voices.find((v) => v.lang.toLowerCase().startsWith("en-us")) ||
          voices.find((v) => v.lang.toLowerCase().startsWith("en-"));

        if (preferredVoice) {
          speech.voice = preferredVoice;
        }

        speech.lang = "en-IN";
        speech.rate = 1.12;
        speech.pitch = 1.03;
        speech.volume = 1;

        let finished = false;

        const finishSpeech = () => {
          if (finished) return;
          finished = true;

          isProcessingRef.current = false;

          if (callActiveRef.current) {
            setTimeout(() => {
              if (callActiveRef.current) {
                startListening(true);
              }
            }, 150);
          } else {
            setStatus("Ready to connect");
          }
        };

        speech.onend = finishSpeech;

        speech.onerror = (event) => {
          console.error("Speech error:", event.error);
          finishSpeech();
        };

        synth.speak(speech);
      } else {
        isProcessingRef.current = false;
        setStatus("Speech is not supported");
      }
    } catch (error) {
      isProcessingRef.current = false;

      setMessages((prev) => [
        ...prev,
        "Error: " + error.message,
      ]);

      if (callActiveRef.current) {
        setStatus("Please try speaking again");
        startListening(true);
      } else {
        setStatus("Ready to connect");
      }
    }
  };

  return (
    <div className="app">
      <header className="header">
        <div className="logo">
          Zee <span>AI</span>
        </div>
        <div className="online">● Your English Partner</div>
      </header>

      <main className="main">
        <section className="welcome">
          <div className="tag">YOUR PERSONAL ENGLISH COACH</div>
          <h1>
            Let's talk. <span>Let's grow.</span>
          </h1>
          <p>
            Practice English, build confidence and improve your speaking skills.
          </p>
        </section>

        <section className="call-card">
          <div className="avatar">AI</div>

          <h2>Hello! I'm your speaking partner.</h2>
          <p>I'm ready whenever you are. Let's have a conversation!</p>

          <div className="mode">
            <button
              className={mode === "normal" ? "active" : ""}
              onClick={() => setMode("normal")}
            >
              Normal Mode
            </button>

            <button
              className={mode === "learning" ? "active" : ""}
              onClick={() => setMode("learning")}
            >
              Learning Mode
            </button>
          </div>

          <button
            className={`call-button ${connected ? "active-call" : ""}`}
            onClick={connected ? endCall : startCall}
          >
            {connected ? "■" : "☎"}
          </button>

          <h3>
            {connected ? "Connected" : "Start a conversation"}
          </h3>

          <div className="status">{status}</div>

          <p className="mode-info">
            {mode === "normal"
              ? "Enjoy a natural conversation without interruptions."
              : "Get English suggestions after each speaking turn."}
          </p>
        </section>

        <section className="chat-card">
          <h3>Text Chat</h3>

          <div className="messages">
            {messages.map((msg, index) => (
              <p key={index}>{msg}</p>
            ))}
          </div>

          <input
            placeholder="Type your message here..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />

          <div className="chat-actions">
            <button
              className="chat-action-btn"
              onClick={() => startListening()}
            >
              {listening ? "Listening..." : "🎙️ Speak"}
            </button>

            <button
              className="chat-action-btn"
              onClick={() => sendMessage()}
            >
              Send
            </button>
          </div>
        </section>
      </main>

      <footer>Made for your English-speaking journey ❤️</footer>
    </div>
  );
}

export default App;
