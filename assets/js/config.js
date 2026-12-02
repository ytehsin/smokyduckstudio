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

  // tawk.to chat (property id / widget id). Leave empty to use the built-in sample assistant.
  // Switched off until smokyDuck is set up in the tawk.to dashboard (colours, name, AI Assist).
  // To turn tawk.to back on, use: tawk: "6b102edc3b76c13cfae34061/1k8rje537",
  tawk: "",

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
