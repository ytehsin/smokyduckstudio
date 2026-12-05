/* =========================================================
   smokyDuck — SITE SETTINGS
   This is the ONLY file you need to edit to switch things on.
   Leave a value as "" and the related button/feature hides itself.
   ========================================================= */
window.SD_CONFIG = {
  email: "hello@smokyduckstudio.com",

  // WhatsApp Business number: country code + number, digits only.
  // Example for India: "919812345678"   (no +, no spaces)
  whatsapp: "918866666447",

  // smokyDuck AI chat backend (the Render web service URL, e.g. "https://smokyduck-chat.onrender.com").
  // Leave empty and the chat uses its built-in FAQ answers only.
  chatApi: "",

  // Where chatbot leads ("Book a demo", "Request a call") are sent.
  salesEmail: "sales@smokyduckstudio.com",

  // Paste your Google Apps Script "Web app" URL here (see automation/SETUP.md).
  // Until it is set, forms open the visitor's email app with everything pre-filled.
  formEndpoint: "https://script.google.com/macros/s/AKfycbxIJkkegfcl6_HYZ5eCyGjXnQwarw1Th9mix9rZcXny0qE6uall4o1wSbalaFr7xXQd/exec",

  // Google Analytics 4 measurement ID, e.g. "G-ABC123XYZ".
  // Loads ONLY after the visitor accepts analytics cookies.
  ga4: "",

  // Social profile URLs. Empty = link hidden.
  social: {
    instagram: "https://www.instagram.com/smokyduckstudio/",
    linkedin: "https://www.linkedin.com/in/smokyduck-studio-887451443/",
    youtube: "https://www.youtube.com/@smokyDuckStudio",
    facebook: "",
    x: ""
  }
};
