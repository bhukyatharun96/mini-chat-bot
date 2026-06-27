/* -------------------------------------------------------------
 * AetherMind Chatbot Application Logic
 * Pure JS state management, UI controller & Gemini API Integration
 * ------------------------------------------------------------- */

// --- Global Application State ---
const state = {
  sessions: [],          // Array of chat sessions: { id, title, messages: [] }
  currentSessionId: null, // ID of active conversation
  apiKey: null,          // Gemini API Key
  theme: 'dark'          // Current active theme
};

// --- DOM Selectors ---
const DOM = {
  body: document.body,
  sidebar: document.getElementById('sidebar'),
  sidebarOverlay: document.getElementById('sidebar-overlay'),
  toggleSidebarBtn: document.getElementById('toggle-sidebar-btn'),
  closeSidebarBtn: document.getElementById('close-sidebar-btn'),
  newChatBtn: document.getElementById('new-chat-btn'),
  historyList: document.getElementById('history-list'),
  emptyHistory: document.getElementById('empty-history'),
  clearAllBtn: document.getElementById('clear-all-btn'),
  apiStatusWidget: document.getElementById('api-status-widget'),
  
  // Chat Header & Feed
  chatActiveTitle: document.getElementById('chat-active-title'),
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  apiConfigBtn: document.getElementById('api-config-btn'),
  chatFeed: document.getElementById('chat-feed'),
  welcomeScreen: document.getElementById('welcome-screen'),
  messageList: document.getElementById('message-list'),
  scrollAnchor: document.getElementById('scroll-anchor'),
  suggestionCards: document.querySelectorAll('.suggestion-card'),

  // Chat Input Controls
  chatForm: document.getElementById('chat-form'),
  userInput: document.getElementById('user-input'),
  clearInputBtn: document.getElementById('clear-input-btn'),
  sendBtn: document.getElementById('send-btn'),

  // API Config Modal
  apiModal: document.getElementById('api-modal'),
  closeModalBtn: document.getElementById('close-modal-btn'),
  apiKeyInput: document.getElementById('api-key-input'),
  togglePasswordBtn: document.getElementById('toggle-password-btn'),
  apiTestResult: document.getElementById('api-test-result'),
  testKeyBtn: document.getElementById('test-key-btn'),
  clearKeyBtn: document.getElementById('clear-key-btn'),
  saveKeyBtn: document.getElementById('save-key-btn')
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  loadThemePreference();
  loadAPIKey();
  loadSessions();
  setupEventListeners();
  updateAPIStatusUI();
  
  // Initial icons render
  lucide.createIcons();
});

// --- Theme Management ---
function loadThemePreference() {
  const savedTheme = localStorage.getItem('aether_mind_theme') || 'dark';
  state.theme = savedTheme;
  if (savedTheme === 'dark') {
    DOM.body.classList.add('dark-theme');
  } else {
    DOM.body.classList.remove('dark-theme');
  }
}

function toggleTheme() {
  if (state.theme === 'dark') {
    state.theme = 'light';
    DOM.body.classList.remove('dark-theme');
  } else {
    state.theme = 'dark';
    DOM.body.classList.add('dark-theme');
  }
  localStorage.setItem('aether_mind_theme', state.theme);
}

// --- API Key Management ---
function loadAPIKey() {
  state.apiKey = localStorage.getItem('gemini_api_key') || null;
  if (state.apiKey) {
    DOM.apiKeyInput.value = state.apiKey;
  }
}

function updateAPIStatusUI() {
  const dot = DOM.apiStatusWidget.querySelector('.status-dot');
  const text = DOM.apiStatusWidget.querySelector('.status-text');
  
  if (state.apiKey) {
    dot.className = 'status-dot active';
    text.textContent = 'Gemini API Connected';
  } else {
    dot.className = 'status-dot error';
    text.textContent = 'Gemini API Key Required';
  }
}

// --- Session & History Management ---
function loadSessions() {
  const savedSessions = localStorage.getItem('aether_mind_sessions');
  const savedCurrentId = localStorage.getItem('aether_mind_current_session_id');

  if (savedSessions) {
    state.sessions = JSON.parse(savedSessions);
  } else {
    state.sessions = [];
  }

  if (state.sessions.length > 0) {
    // Resume previous or default to first
    state.currentSessionId = savedCurrentId && state.sessions.find(s => s.id === savedCurrentId)
      ? savedCurrentId
      : state.sessions[0].id;
  } else {
    // Create initial session
    createNewSession();
  }
  
  renderSessions();
  switchSession(state.currentSessionId);
}

function saveSessionsToStorage() {
  localStorage.setItem('aether_mind_sessions', JSON.stringify(state.sessions));
  localStorage.setItem('aether_mind_current_session_id', state.currentSessionId);
}

function createNewSession() {
  const id = 'session_' + Date.now();
  const newSession = {
    id: id,
    title: 'New Conversation',
    messages: [],
    timestamp: Date.now()
  };
  
  state.sessions.unshift(newSession); // Add to beginning of array
  state.currentSessionId = id;
  saveSessionsToStorage();
  
  renderSessions();
  switchSession(id);
}

function switchSession(sessionId) {
  state.currentSessionId = sessionId;
  localStorage.setItem('aether_mind_current_session_id', sessionId);
  
  // Highlight active session in list
  document.querySelectorAll('.history-item').forEach(item => {
    if (item.dataset.id === sessionId) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  const session = state.sessions.find(s => s.id === sessionId);
  if (session) {
    DOM.chatActiveTitle.textContent = session.title;
    renderMessages(session.messages);
  }
}

function deleteSession(sessionId, event) {
  if (event) event.stopPropagation(); // Avoid triggering switchSession on click
  
  const index = state.sessions.findIndex(s => s.id === sessionId);
  if (index !== -1) {
    state.sessions.splice(index, 1);
    
    if (state.sessions.length === 0) {
      createNewSession();
    } else if (state.currentSessionId === sessionId) {
      // If deleted active session, switch to the first remaining one
      state.currentSessionId = state.sessions[0].id;
    }
    
    saveSessionsToStorage();
    renderSessions();
    switchSession(state.currentSessionId);
  }
}

function clearAllSessions() {
  if (confirm('Are you sure you want to permanently delete all conversation history?')) {
    state.sessions = [];
    state.currentSessionId = null;
    localStorage.removeItem('aether_mind_sessions');
    localStorage.removeItem('aether_mind_current_session_id');
    
    createNewSession();
  }
}

function updateSessionTitle(sessionId, firstUserPrompt) {
  const session = state.sessions.find(s => s.id === sessionId);
  if (session && session.title === 'New Conversation') {
    // Generate a title based on the first prompt (max 26 characters)
    let cleanPrompt = firstUserPrompt.trim();
    if (cleanPrompt.length > 26) {
      cleanPrompt = cleanPrompt.substring(0, 24) + '...';
    }
    session.title = cleanPrompt;
    saveSessionsToStorage();
    DOM.chatActiveTitle.textContent = cleanPrompt;
    renderSessions();
  }
}

// --- Render Operations ---
function renderSessions() {
  // Clear lists
  const items = DOM.historyList.querySelectorAll('.history-item');
  items.forEach(el => el.remove());
  
  if (state.sessions.length === 0) {
    DOM.emptyHistory.style.display = 'flex';
    return;
  }
  
  DOM.emptyHistory.style.display = 'none';
  
  state.sessions.forEach(session => {
    const activeClass = session.id === state.currentSessionId ? 'active' : '';
    const itemHTML = `
      <div class="history-item ${activeClass}" data-id="${session.id}">
        <div class="history-item-left">
          <i data-lucide="message-square"></i>
          <span class="history-item-title">${escapeHTML(session.title)}</span>
        </div>
        <button class="delete-chat-btn" title="Delete conversation">
          <i data-lucide="trash-2"></i>
        </button>
      </div>
    `;
    DOM.historyList.insertAdjacentHTML('beforeend', itemHTML);
  });

  // Attach dynamic event listeners to history items
  DOM.historyList.querySelectorAll('.history-item').forEach(item => {
    const id = item.dataset.id;
    item.addEventListener('click', () => switchSession(id));
    
    const deleteBtn = item.querySelector('.delete-chat-btn');
    deleteBtn.addEventListener('click', (e) => deleteSession(id, e));
  });

  lucide.createIcons();
}

function renderMessages(messages) {
  DOM.messageList.innerHTML = '';
  
  if (messages.length === 0) {
    DOM.welcomeScreen.style.display = 'flex';
    DOM.messageList.style.display = 'none';
    return;
  }
  
  DOM.welcomeScreen.style.display = 'none';
  DOM.messageList.style.display = 'flex';
  
  messages.forEach(msg => {
    appendMessageDOM(msg.role, msg.content, msg.timestamp);
  });
  
  scrollToBottom();
}

function appendMessageDOM(role, content, timestamp) {
  DOM.welcomeScreen.style.display = 'none';
  DOM.messageList.style.display = 'flex';

  const timeString = new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const formattedContent = role === 'user' ? escapeHTML(content) : formatMessageText(content);
  const avatarIcon = role === 'user' ? 'user' : 'bot';
  
  const messageHTML = `
    <div class="message-item ${role}">
      <div class="avatar">
        <i data-lucide="${avatarIcon === 'user' ? 'user' : 'sparkles'}"></i>
      </div>
      <div class="message-box-wrapper">
        <div class="message-box">${formattedContent}</div>
        <div class="message-info">${role === 'user' ? 'You' : 'AetherMind'} • ${timeString}</div>
      </div>
    </div>
  `;
  
  DOM.messageList.insertAdjacentHTML('beforeend', messageHTML);
  
  // Attach listeners to code-block copy buttons inside this message
  const lastMsgElement = DOM.messageList.lastElementChild;
  lastMsgElement.querySelectorAll('.copy-code-btn').forEach(btn => {
    btn.addEventListener('click', () => copyCodeToClipboard(btn));
  });
  
  lucide.createIcons();
}

function showTypingIndicator() {
  const indicatorHTML = `
    <div class="message-item bot" id="typing-indicator-container">
      <div class="avatar">
        <i data-lucide="sparkles"></i>
      </div>
      <div class="message-box-wrapper">
        <div class="message-box">
          <div class="typing-indicator">
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
          </div>
        </div>
      </div>
    </div>
  `;
  DOM.messageList.insertAdjacentHTML('beforeend', indicatorHTML);
  lucide.createIcons();
  scrollToBottom();
}

function hideTypingIndicator() {
  const indicator = document.getElementById('typing-indicator-container');
  if (indicator) {
    indicator.remove();
  }
}

function scrollToBottom() {
  DOM.scrollAnchor.scrollIntoView({ behavior: 'smooth' });
}

// --- Text Processing & Markdown Parser ---
function formatMessageText(rawText) {
  const codeBlocks = [];
  
  // 1. Extract and save code blocks to avoid modification by inner text replacements
  let tempText = rawText.replace(/```(\w*)\n([\s\S]*?)```/g, (match, lang, code) => {
    const index = codeBlocks.length;
    codeBlocks.push({ lang: lang || 'code', code: code });
    return `___CODE_BLOCK_PLACEHOLDER_${index}___`;
  });
  
  // 2. Split into lines to perform structural transformations (lists, paragraphs)
  const lines = tempText.split('\n');
  let resultLines = [];
  let inList = false;
  
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    
    // Check if line is a code block placeholder
    if (line.trim().startsWith('___CODE_BLOCK_PLACEHOLDER_')) {
      if (inList) {
        resultLines.push('</ul>');
        inList = false;
      }
      resultLines.push(line);
      continue;
    }
    
    // Escape HTML on structural lines to prevent XSS
    line = escapeHTML(line);
    
    // Inline bold formatting: **text**
    line = line.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    
    // Inline italic formatting: *text*
    line = line.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    
    // Inline code formatting: `code`
    line = line.replace(/`([^`]+)`/g, '<code>$1</code>');
    
    // Unordered list item match: starts with * or - or +
    const listMatch = line.match(/^(\s*)(?:\*|-|\+)\s+(.+)$/);
    if (listMatch) {
      if (!inList) {
        resultLines.push('<ul>');
        inList = true;
      }
      resultLines.push(`<li>${listMatch[2]}</li>`);
    } else {
      if (inList) {
        resultLines.push('</ul>');
        inList = false;
      }
      
      // Empty lines or regular text spacing
      if (line.trim() === '') {
        resultLines.push('<br>');
      } else {
        resultLines.push(`<p>${line}</p>`);
      }
    }
  }
  
  // Close open list tag if text ends during list
  if (inList) {
    resultLines.push('</ul>');
  }
  
  let html = resultLines.join('\n');
  
  // 3. Restore and wrap code blocks with copy utilities
  for (let idx = 0; idx < codeBlocks.length; idx++) {
    const block = codeBlocks[idx];
    const escapedCode = escapeHTML(block.code.trim());
    const uniqueId = `code-block-${idx}-${Math.random().toString(36).substring(2, 7)}`;
    const container = `
      <div class="code-container">
        <div class="code-header">
          <span class="lang">${block.lang}</span>
          <button class="copy-code-btn" data-target-id="${uniqueId}">
            <i data-lucide="copy" style="width:12px; height:12px;"></i>
            <span>Copy</span>
          </button>
        </div>
        <pre><code id="${uniqueId}">${escapedCode}</code></pre>
      </div>
    `;
    html = html.replace(`___CODE_BLOCK_PLACEHOLDER_${idx}___`, container);
  }
  
  return html;
}

function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

async function copyCodeToClipboard(button) {
  const targetId = button.dataset.targetId;
  const codeEl = document.getElementById(targetId);
  
  if (!codeEl) return;
  
  const codeText = codeEl.textContent;
  
  try {
    await navigator.clipboard.writeText(codeText);
    
    // Visual feedback
    const label = button.querySelector('span');
    const icon = button.querySelector('i');
    
    label.textContent = 'Copied!';
    button.classList.add('copied');
    
    // Change icon temporarily
    button.innerHTML = '<i data-lucide="check" style="width:12px; height:12px; color:var(--color-success)"></i><span style="color:var(--color-success)">Copied!</span>';
    lucide.createIcons();

    setTimeout(() => {
      button.innerHTML = '<i data-lucide="copy" style="width:12px; height:12px;"></i><span>Copy</span>';
      button.classList.remove('copied');
      lucide.createIcons();
    }, 2000);
    
  } catch (err) {
    console.error('Failed to copy text: ', err);
    alert('Failed to copy to clipboard.');
  }
}

// --- Gemini API Call Integration ---
async function fetchGeminiChatResponse(sessionId) {
  const session = state.sessions.find(s => s.id === sessionId);
  if (!session) return;

  if (!state.apiKey) {
    throw new Error('API_KEY_MISSING');
  }

  // Map local message formats to Gemini API expected conversation format
  // Gemini expect roles 'user' and 'model'
  const contents = session.messages.map(msg => ({
    role: msg.role === 'user' ? 'user' : 'model',
    parts: [{ text: msg.content }]
  }));

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${state.apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2048
      }
    })
  });

  if (!response.ok) {
    const errPayload = await response.json().catch(() => ({}));
    const message = errPayload.error?.message || `HTTP status ${response.status}`;
    throw new Error(message);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  
  if (!text) {
    throw new Error('Empty response returned from Gemini API engine');
  }
  
  return text;
}

// Testing keys helper in modal
async function testAPIConnection(key) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: 'Respond with the word "Connected" and nothing else.' }] }]
    })
  });

  if (!response.ok) {
    const errorDetails = await response.json().catch(() => ({}));
    throw new Error(errorDetails.error?.message || `HTTP status ${response.status}`);
  }
  
  const resData = await response.json();
  const text = resData.candidates?.[0]?.content?.parts?.[0]?.text;
  
  if (!text || !text.toLowerCase().includes('connected')) {
    throw new Error('API key matches but response format was invalid.');
  }

  return true;
}

// --- Event Handlers & Submissions ---
function setupEventListeners() {
  
  // Theme Toggle click
  DOM.themeToggleBtn.addEventListener('click', toggleTheme);
  
  // Collapsible Sidebar events (mobile & desktop toggle)
  DOM.toggleSidebarBtn.addEventListener('click', () => {
    DOM.sidebar.classList.toggle('active');
    DOM.sidebarOverlay.classList.toggle('active');
  });
  DOM.closeSidebarBtn.addEventListener('click', () => {
    DOM.sidebar.classList.remove('active');
    DOM.sidebarOverlay.classList.remove('active');
  });
  DOM.sidebarOverlay.addEventListener('click', () => {
    DOM.sidebar.classList.remove('active');
    DOM.sidebarOverlay.classList.remove('active');
  });

  // Session creation & deletion
  DOM.newChatBtn.addEventListener('click', () => {
    createNewSession();
    // Close sidebar on mobile after clicking new chat
    DOM.sidebar.classList.remove('active');
    DOM.sidebarOverlay.classList.remove('active');
  });
  DOM.clearAllBtn.addEventListener('click', clearAllSessions);
  DOM.apiStatusWidget.addEventListener('click', openModal);

  // Input Field adjustments and submissions
  DOM.userInput.addEventListener('input', () => {
    DOM.userInput.style.height = 'auto';
    DOM.userInput.style.height = (DOM.userInput.scrollHeight - 4) + 'px';
    DOM.sendBtn.disabled = DOM.userInput.value.trim() === '';
    DOM.clearInputBtn.style.display = DOM.userInput.value === '' ? 'none' : 'flex';
  });

  DOM.clearInputBtn.addEventListener('click', () => {
    DOM.userInput.value = '';
    DOM.userInput.style.height = 'auto';
    DOM.sendBtn.disabled = true;
    DOM.clearInputBtn.style.display = 'none';
    DOM.userInput.focus();
  });

  DOM.userInput.addEventListener('keydown', (e) => {
    // Submit on Enter without shift key
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      DOM.chatForm.requestSubmit();
    }
  });

  DOM.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    submitUserMessage();
  });

  // Suggestion Card triggers
  DOM.suggestionCards.forEach(card => {
    card.addEventListener('click', () => {
      const prompt = card.dataset.prompt;
      DOM.userInput.value = prompt;
      DOM.userInput.style.height = 'auto';
      DOM.userInput.style.height = (DOM.userInput.scrollHeight - 4) + 'px';
      DOM.sendBtn.disabled = false;
      DOM.clearInputBtn.style.display = 'flex';
      DOM.userInput.focus();
      
      // Auto-submit prompt card
      submitUserMessage();
    });
  });

  // --- Modal Event Listeners ---
  DOM.apiConfigBtn.addEventListener('click', openModal);
  DOM.closeModalBtn.addEventListener('click', closeModal);
  DOM.apiModal.querySelector('.modal-backdrop').addEventListener('click', closeModal);

  DOM.togglePasswordBtn.addEventListener('click', () => {
    const isPass = DOM.apiKeyInput.type === 'password';
    DOM.apiKeyInput.type = isPass ? 'text' : 'password';
    
    const icon = DOM.togglePasswordBtn.querySelector('i');
    if (isPass) {
      icon.setAttribute('data-lucide', 'eye-off');
    } else {
      icon.setAttribute('data-lucide', 'eye');
    }
    lucide.createIcons();
  });

  DOM.testKeyBtn.addEventListener('click', async () => {
    const key = DOM.apiKeyInput.value.trim();
    if (!key) {
      showTestResult('Please enter an API Key to test.', 'error');
      return;
    }
    
    showTestResult('Testing connection. Please wait...', '');
    DOM.testKeyBtn.disabled = true;
    
    try {
      await testAPIConnection(key);
      showTestResult('Connection Successful! Gemini API key is valid.', 'success');
    } catch (err) {
      showTestResult(`Connection Failed: ${err.message}`, 'error');
    } finally {
      DOM.testKeyBtn.disabled = false;
    }
  });

  DOM.clearKeyBtn.addEventListener('click', () => {
    if (confirm('Clear the saved API Key?')) {
      localStorage.removeItem('gemini_api_key');
      DOM.apiKeyInput.value = '';
      state.apiKey = null;
      updateAPIStatusUI();
      showTestResult('API Key deleted.', 'error');
    }
  });

  DOM.saveKeyBtn.addEventListener('click', () => {
    const key = DOM.apiKeyInput.value.trim();
    if (!key) {
      alert('Please enter a key or click "Delete Key" to clear.');
      return;
    }
    
    localStorage.setItem('gemini_api_key', key);
    state.apiKey = key;
    updateAPIStatusUI();
    closeModal();
  });
}

// --- Submit workflow ---
async function submitUserMessage() {
  const content = DOM.userInput.value.trim();
  if (!content) return;
  
  const currentSession = state.sessions.find(s => s.id === state.currentSessionId);
  if (!currentSession) return;
  
  // 1. Reset input state
  DOM.userInput.value = '';
  DOM.userInput.style.height = 'auto';
  DOM.sendBtn.disabled = true;
  DOM.clearInputBtn.style.display = 'none';

  // 2. Save user message in state
  const timestamp = Date.now();
  const userMsg = { role: 'user', content: content, timestamp: timestamp };
  currentSession.messages.push(userMsg);
  
  // Update title if this is the first message
  const isFirstMessage = currentSession.messages.length === 1;
  if (isFirstMessage) {
    updateSessionTitle(state.currentSessionId, content);
  }
  
  saveSessionsToStorage();
  
  // 3. Render in message list
  appendMessageDOM('user', content, timestamp);
  scrollToBottom();
  
  // 4. Handle API processing
  if (!state.apiKey) {
    // Key is missing, append standard warning bubble with a shortcut trigger
    showAPIKeyWarning();
    return;
  }
  
  showTypingIndicator();
  
  try {
    const responseText = await fetchGeminiChatResponse(state.currentSessionId);
    hideTypingIndicator();
    
    // Save model response to state
    const botMsg = { role: 'model', content: responseText, timestamp: Date.now() };
    currentSession.messages.push(botMsg);
    saveSessionsToStorage();
    
    // Render bot bubble
    appendMessageDOM('model', responseText, botMsg.timestamp);
    scrollToBottom();
    
  } catch (err) {
    hideTypingIndicator();
    console.error('Gemini Fetch Error:', err);
    
    let userFriendlyError = `Oops! I encountered an error. <code>${escapeHTML(err.message)}</code>`;
    if (err.message === 'API_KEY_MISSING') {
      showAPIKeyWarning();
      return;
    }
    
    // Add error message to state history to show user continuity
    const errorMsg = { 
      role: 'model', 
      content: `⚠️ Error occurred: ${err.message}. Please verify your API Key and network connection.`, 
      timestamp: Date.now() 
    };
    currentSession.messages.push(errorMsg);
    saveSessionsToStorage();
    
    appendMessageDOM('model', errorMsg.content, errorMsg.timestamp);
    scrollToBottom();
  }
}

function showAPIKeyWarning() {
  const timestamp = Date.now();
  const botWarning = {
    role: 'model',
    content: `⚠️ **API Key Missing!** 

To chat with me, you need to configure a Gemini API key. 
Please click the link below or the settings cog icon in the header to enter your key.

[⚙️ Click here to open API Settings](#open-settings-modal)`,
    timestamp: timestamp
  };
  
  const currentSession = state.sessions.find(s => s.id === state.currentSessionId);
  currentSession.messages.push(botWarning);
  saveSessionsToStorage();
  
  // Custom append logic for warning to attach instant click trigger to the warning link
  appendMessageDOM('model', botWarning.content, timestamp);
  
  // Select the link in the newly added message
  const warningLinks = DOM.messageList.querySelectorAll('a[href="#open-settings-modal"]');
  warningLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      openModal();
    });
  });
  
  scrollToBottom();
}

// --- Modal Controls ---
function openModal() {
  DOM.apiModal.classList.add('active');
  DOM.apiTestResult.style.display = 'none';
  DOM.apiTestResult.className = 'api-test-result';
  DOM.apiKeyInput.value = state.apiKey || '';
  DOM.apiKeyInput.focus();
}

function closeModal() {
  DOM.apiModal.classList.remove('active');
}

function showTestResult(text, type) {
  DOM.apiTestResult.textContent = text;
  DOM.apiTestResult.className = 'api-test-result'; // Reset
  
  if (type === 'success') {
    DOM.apiTestResult.classList.add('success');
  } else if (type === 'error') {
    DOM.apiTestResult.classList.add('error');
  } else {
    DOM.apiTestResult.style.display = 'block'; // standard info display
  }
}
