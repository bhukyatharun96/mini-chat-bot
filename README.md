# AetherMind - Premium AI Chatbot Web Application

AetherMind is a modern, responsive, client-side AI Chatbot web application built from scratch using pure HTML, CSS, and JavaScript. It connects directly to the Google Gemini API (`gemini-2.5-flash`) and features local storage conversation history, dual-theme support (light/dark modes), dynamic markdown parsing, and code copy utilities.

---

## 📂 Project Structure

The project is structured simply and cleanly, separating visual structure, styles, logic, and configuration:

```text
workspace/
├── index.html       # Application layout and modal overlays
├── style.css        # Responsive layouts, animations, design variables, and themes
├── script.js        # Logic, API connection, markdown parser, and localStorage managers
└── README.md        # Setup, file details, and deployment guide
```

---

## 🛠️ Step-by-Step Setup Instructions

You do not need to install any heavy packages or build tools to run this application. You can load it directly in any modern browser.

### Option A: Local Dev Server (Recommended)
Running through a local web server solves browser security restrictions with standard file routing and enables proper local storage access:

1. **Using VS Code Live Server**:
   - Open this folder in VS Code.
   - Install the **Live Server** extension (by Ritwick Dey) if you haven't already.
   - Click the **Go Live** button in the bottom-right corner of the editor.
   - Your browser will open the app automatically at `http://127.0.0.1:5500/index.html`.

2. **Using Python (built-in)**:
   - Open a terminal/command prompt in this folder.
   - Run the following command:
     ```bash
     python -m http.server 8000
     ```
   - Open your browser and navigate to `http://localhost:8000`.

3. **Using Node.js (`http-server`)**:
   - Open your terminal in this folder.
   - Run:
     ```bash
     npx http-server -p 8000
     ```
   - Open `http://localhost:8000` in your browser.

### Option B: Direct File Loading
- Simply double-click `index.html` or drag it into your browser window (e.g., Chrome, Edge, Safari, Firefox).
- *Note: Some browsers restrict certain clipboard APIs or advanced localStorage functionality when loaded via `file://` protocols. A local server (Option A) is highly recommended for full feature verification.*

---

## 🔑 Getting and Configuring Your Gemini API Key

To get replies from the chatbot, you need a Gemini API Key:

1. Navigate to [Google AI Studio](https://aistudio.google.com/).
2. Log in with your standard Google Account.
3. Click the blue **Get API Key** button in the top left header.
4. Click **Create API Key**, choose a project, and copy the generated key.
5. In the **AetherMind** web app:
   - Click the gear settings icon (`⚙️`) in the top right header.
   - Paste your key in the input field.
   - Click **Test Connection** to verify it connects to Google servers.
   - Click **Save Settings**.
   - Your key is now securely stored in your browser's local sandbox (`localStorage`) and will not be sent to any third-party servers.

---

## 📄 Explanation of Every File

### 1. `index.html`
Defines the structure of the dashboard-style chat interface using semantic HTML5 elements:
* **`<aside class="sidebar">`**: Holds the history list of previous chats, a "New Chat" button, a "Clear All" button, and an API status monitor.
* **`<main class="chat-workspace">`**: Contains the active chat window, featuring:
  - Header: active conversation title, responsive sidebar toggle, light/dark mode switch, and settings gear.
  - Chat Feed: houses the greetings section with quick suggestions cards or the scrollable list of conversation bubbles.
  - Form & Textarea: a responsive text area that expands as you type, alongside a clean circular submit button.
* **`<div class="modal-wrapper" id="api-modal">`**: A popup dialog with a background blur overlay that allows secure API key configuration.

### 2. `style.css`
Declares variables and governs the modern visual aesthetics:
* **CSS Custom Properties (Variables)**: Configures global parameters (shadows, fonts, spacing) and holds dual-theme colors (`body.dark-theme` and default light options) to switch themes in a single click.
* **Glassmorphism**: Leverages `backdrop-filter: blur(...)` combined with translucent borders and colors for a premium, floating glass effect.
* **Animations**: Defines `@keyframes` for smooth message slide-ups, typing indicators with bouncing dots, and glowing logo pulses.
* **Responsive Layout**: Uses CSS Grid for suggestions cards and Flexbox to transition the sidebar from a permanent left panel on desktop to a sliding drawer overlay on mobile.
* **Markdown Elements**: Formats tables, lists, paragraph spacing, code boxes, and custom scrollbars to blend beautifully with the application container.

### 3. `script.js`
Serves as the application's engine, executing the following systems:
* **State Manager (`state`)**: Stores the active conversation pointer, the list of threads, the user's theme choice, and the API key.
* **LocalStorage Manager**: Serializes and retrieves the `state.sessions` list and `theme` choices so conversations persist across page refreshes.
* **Custom Markdown Parser (`formatMessageText`)**:
  - Automatically separates code blocks (between triple backticks ` ``` `) from regular text.
  - Escapes raw HTML to protect against Cross-Site Scripting (XSS) injections.
  - Converts bold (`**text**`), italics (`*text*`), inline code (`` `code` ``), and standard bullet points into formatted HTML tags.
  - Inserts custom headers with language tags and Copy to Clipboard buttons above code blocks.
* **Gemini API Integration (`fetchGeminiChatResponse`)**: Handles standard `POST` HTTP requests with headers to the Gemini endpoint, formatting the message history correctly as required by the API, and handling connection and key errors gracefully.

---

## 🚀 Deployment Steps (Production Setup)

Since AetherMind is a static frontend website, you can host it completely for free in under two minutes:

### 1. Netlify (Drag & Drop)
* Go to [Netlify](https://www.netlify.com/).
* Sign in and go to the **Sites** dashboard.
* Scroll to the bottom and drag your local folder containing `index.html`, `style.css`, and `script.js` directly into the web dropzone.
* Netlify will compile and publish your site with a custom URL in seconds.

### 2. GitHub Pages
* Create a new repository on [GitHub](https://github.com/).
* Push these files to your repository's main branch.
* Go to your repository's **Settings** -> **Pages** (under Code and automation sidebar).
* Under **Build and deployment**, select **Deploy from a branch** and choose `main` `/ (root)` as the source.
* Click **Save**. Your site will be live at `https://<your-username>.github.io/<your-repo-name>/`.

### 3. Vercel CLI
* Open terminal in this folder and run:
  ```bash
  npm i -g vercel
  vercel
  ```
* Log in, accept defaults, and follow the CLI prompts to deploy instantly.
