/**
 * Airway Clinic Chatbot Widget
 * Embeddable chat widget for airwayclinic.se
 * Usage: <script src="https://nemoaiassistant-hue.github.io/airway-clinic-widget/widget.js"></script>
 */
(function() {
  'use strict';

  const WORKER_URL = 'https://airway-clinic-chatbot.airwayclinicproxy.workers.dev';
  const WELCOME_MSG = 'Welcome to Airway Clinic! 👋\nWe speak English and Swedish.\nHow can we help you today?\n\nTap an option below or type your message.';
  const CHAT_NAME = 'Airway Clinic';
  const AVATAR_EMOJI = '🦷';
  const QUICK_REPLIES = ['Sömnproblem?', 'Barn', 'Boka konsultation', 'Käksmärta'];

  let chatOpen = false;
  let messages = [];

  // ─── Inject Font ─────────────────────────────────────────────
  const fontLink = document.createElement('link');
  fontLink.rel = 'stylesheet';
  fontLink.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap';
  document.head.appendChild(fontLink);

  // ─── Inject Styles ───────────────────────────────────────────
  const style = document.createElement('style');
  style.textContent = `
    /* Airway Clinic Chat Widget — all scoped under #ac-chat */
    #ac-chat * { margin: 0; padding: 0; box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    #ac-chat { font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; }

    /* Chat Bubble Button */
    #ac-chat .ac-bubble {
      position: fixed; bottom: 24px; right: 24px;
      width: 60px; height: 60px;
      background: linear-gradient(135deg, #1a6b8a, #4db8c9);
      border-radius: 50%; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 20px rgba(77, 184, 201, 0.4);
      z-index: 999999;
      transition: transform 0.2s, box-shadow 0.2s, opacity 0.3s;
      animation: ac-pulse 2s infinite;
    }
    #ac-chat .ac-bubble:hover {
      transform: scale(1.08);
      box-shadow: 0 6px 28px rgba(77, 184, 201, 0.6);
    }
    #ac-chat .ac-bubble svg { width: 28px; height: 28px; fill: #fff; }
    #ac-chat .ac-bubble.hidden { opacity: 0; pointer-events: none; transform: scale(0.5); }
    @keyframes ac-pulse {
      0%, 100% { box-shadow: 0 4px 20px rgba(77, 184, 201, 0.4); }
      50% { box-shadow: 0 4px 30px rgba(77, 184, 201, 0.7); }
    }

    /* Chat Overlay */
    #ac-chat .ac-overlay {
      position: fixed; left: 0; right: 0; top: 0;
      height: 100vh; height: 100dvh;
      background: #0e1621;
      z-index: 1000000;
      display: flex; flex-direction: column;
      transform: translateY(100%);
      transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1);
      will-change: transform; overflow: hidden;
    }
    #ac-chat .ac-overlay.open { transform: translateY(0); }

    /* Desktop: constrained window */
    @media (min-width: 481px) {
      #ac-chat .ac-overlay {
        left: auto; top: auto;
        right: 24px; bottom: 24px;
        width: 400px; height: 600px;
        max-height: calc(100vh - 48px);
        border-radius: 16px;
        transform: translateY(20px); opacity: 0;
        pointer-events: none;
        transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease;
        box-shadow: 0 12px 48px rgba(0,0,0,0.6);
        border: 1px solid #1e2a3a;
      }
      #ac-chat .ac-overlay.open {
        transform: translateY(0); opacity: 1; pointer-events: auto;
      }
    }

    /* Header */
    #ac-chat .ac-header {
      display: flex; align-items: center;
      padding: 0 12px; height: 56px;
      background: #1a2736; border-bottom: 1px solid #0d1520;
      flex-shrink: 0;
    }
    #ac-chat .ac-back {
      width: 40px; height: 40px;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer; border: none; background: none;
      color: #4db8c9; font-size: 22px; border-radius: 50%;
      transition: background 0.15s;
    }
    #ac-chat .ac-back:hover { background: rgba(255,255,255,0.05); }
    #ac-chat .ac-avatar {
      width: 38px; height: 38px;
      background: linear-gradient(135deg, #1a6b8a, #4db8c9);
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-size: 18px; margin-left: 4px; flex-shrink: 0;
    }
    #ac-chat .ac-header-text { margin-left: 12px; flex: 1; }
    #ac-chat .ac-header-name { font-size: 15px; font-weight: 600; color: #fff; }
    #ac-chat .ac-header-status { font-size: 12px; color: #6d8aab; }
    #ac-chat .ac-header-status.online { color: #4dd964; }

    /* Messages area */
    #ac-chat .ac-messages {
      flex: 1; overflow-y: auto;
      padding: 12px 12px 8px;
      display: flex; flex-direction: column; gap: 4px;
      background: #0e1621;
    }
    #ac-chat .ac-messages::-webkit-scrollbar { width: 6px; }
    #ac-chat .ac-messages::-webkit-scrollbar-thumb { background: #2b3e50; border-radius: 3px; }
    #ac-chat .ac-messages::-webkit-scrollbar-track { background: transparent; }

    /* Date separator */
    #ac-chat .ac-date-sep { text-align: center; padding: 8px 0; }
    #ac-chat .ac-date-sep span {
      background: #182533; color: #5a7a96;
      font-size: 12px; font-weight: 500;
      padding: 4px 12px; border-radius: 12px;
    }

    /* Message bubbles */
    #ac-chat .ac-msg {
      max-width: 85%; padding: 7px 10px 6px;
      font-size: 15px; line-height: 1.45;
      position: relative; word-wrap: break-word;
    }
    #ac-chat .ac-msg.bot {
      align-self: flex-start;
      background: #182533; color: #f5f5f5;
      border-radius: 12px 12px 12px 4px;
    }
    #ac-chat .ac-msg.user {
      align-self: flex-end;
      background: #2b5278; color: #f5f5f5;
      border-radius: 12px 12px 4px 12px;
    }
    #ac-chat .ac-msg .time {
      float: right; margin: 6px 0 -4px 12px;
      font-size: 11px; color: rgba(255,255,255,0.35);
    }
    #ac-chat .ac-msg.user .time { color: rgba(255,255,255,0.45); }
    #ac-chat .ac-msg.bot strong { color: #4db8c9; font-weight: 600; }
    #ac-chat .ac-msg.bot em { color: #b8c4d0; font-style: italic; }
    #ac-chat .ac-msg.bot ul { margin: 0; padding-left: 18px; list-style: none; }
    #ac-chat .ac-msg.bot li { margin: 3px 0; position: relative; }
    #ac-chat .ac-msg.bot li::before {
      content: '•'; position: absolute; left: -14px; color: #1a6b8a;
    }
    #ac-chat .ac-msg.bot a {
      color: #4db8c9; text-decoration: underline;
      text-underline-offset: 2px; cursor: pointer;
    }
    #ac-chat .ac-msg.bot a:hover { color: #a0e8f0; }
    #ac-chat .ac-msg.typing { color: #6d8aab; font-style: italic; }
    #ac-chat .ac-msg.typing .typing-dots span {
      display: inline-block; animation: ac-blink 1.4s infinite both;
    }
    #ac-chat .ac-msg.typing .typing-dots span:nth-child(2) { animation-delay: 0.2s; }
    #ac-chat .ac-msg.typing .typing-dots span:nth-child(3) { animation-delay: 0.4s; }
    @keyframes ac-blink {
      0%, 80%, 100% { opacity: 0.3; }
      40% { opacity: 1; }
    }

    /* Quick replies */
    #ac-chat .ac-quick-replies {
      display: flex; gap: 6px; flex-wrap: wrap;
      padding: 4px 12px 8px; flex-shrink: 0; background: #0e1621;
    }
    #ac-chat .ac-quick-btn {
      padding: 7px 14px; background: #1a2736;
      border: 1px solid #2b3e50; border-radius: 18px;
      color: #4db8c9; font-size: 13px; font-weight: 500;
      cursor: pointer; transition: all 0.15s;
      white-space: nowrap; font-family: inherit;
    }
    #ac-chat .ac-quick-btn:hover, #ac-chat .ac-quick-btn:active {
      background: #1a6b8a; color: #fff; border-color: #1a6b8a;
    }

    /* Input bar */
    #ac-chat .ac-input-bar {
      display: flex; align-items: flex-end;
      padding: 8px 10px; background: #1a2736;
      border-top: 1px solid #0d1520; flex-shrink: 0; gap: 8px;
    }
    #ac-chat .ac-input {
      flex: 1; background: #0e1621; border: none;
      border-radius: 20px; padding: 10px 16px;
      color: #f5f5f5; font-size: 15px; font-family: inherit;
      outline: none; max-height: 120px; resize: none; line-height: 1.4;
    }
    #ac-chat .ac-input::placeholder { color: #4a6478; }
    #ac-chat .ac-send {
      width: 40px; height: 40px; background: none; border: none;
      cursor: pointer; display: flex; align-items: center; justify-content: center;
      color: #6d8aab; transition: color 0.15s; border-radius: 50%; flex-shrink: 0;
    }
    #ac-chat .ac-send.active { color: #1a6b8a; }
    #ac-chat .ac-send:hover { background: rgba(255,255,255,0.05); }
    #ac-chat .ac-send svg { width: 22px; height: 22px; }

    /* Safe area for notched phones */
    @supports (padding-bottom: env(safe-area-inset-bottom)) {
      #ac-chat .ac-input-bar { padding-bottom: calc(8px + env(safe-area-inset-bottom)); }
    }
  `;
  document.head.appendChild(style);

  // ─── Build DOM ───────────────────────────────────────────────
  const container = document.createElement('div');
  container.id = 'ac-chat';

  // Chat bubble
  const bubble = document.createElement('div');
  bubble.className = 'ac-bubble';
  bubble.innerHTML = '<svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/></svg>';

  // Chat overlay
  const overlay = document.createElement('div');
  overlay.className = 'ac-overlay';

  const quickBtnsHtml = QUICK_REPLIES.map(q =>
    '<button class="ac-quick-btn">' + q + '</button>'
  ).join('');

  overlay.innerHTML = `
    <div class="ac-header">
      <button class="ac-back">←</button>
      <div class="ac-avatar">${AVATAR_EMOJI}</div>
      <div class="ac-header-text">
        <div class="ac-header-name">${CHAT_NAME}</div>
        <div class="ac-header-status online">online</div>
      </div>
    </div>
    <div class="ac-messages">
      <div class="ac-date-sep"><span>Idag</span></div>
    </div>
    <div class="ac-quick-replies">${quickBtnsHtml}</div>
    <div class="ac-input-bar">
      <input class="ac-input" placeholder="Skriv ett meddelande...">
      <button class="ac-send">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
      </button>
    </div>
  `;

  container.appendChild(bubble);
  container.appendChild(overlay);
  document.body.appendChild(container);

  // ─── References ──────────────────────────────────────────────
  const chatMessages = overlay.querySelector('.ac-messages');
  const chatInput = overlay.querySelector('.ac-input');
  const sendBtn = overlay.querySelector('.ac-send');
  const quickReplies = overlay.querySelector('.ac-quick-replies');

  // ─── Show welcome message ────────────────────────────────────
  addMessage(WELCOME_MSG, 'bot');

  // ─── Event Listeners ─────────────────────────────────────────
  bubble.addEventListener('click', toggleChat);
  overlay.querySelector('.ac-back').addEventListener('click', toggleChat);
  chatInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') sendMessage();
  });
  chatInput.addEventListener('input', function() {
    sendBtn.classList.toggle('active', chatInput.value.trim().length > 0);
  });
  sendBtn.addEventListener('click', sendMessage);
  quickReplies.addEventListener('click', function(e) {
    if (e.target.classList.contains('ac-quick-btn')) {
      sendMessage(e.target.textContent);
    }
  });

  // ─── Keyboard Handling (iOS) ─────────────────────────────────
  if (window.innerWidth <= 480 && window.visualViewport) {
    function adjustViewport() {
      if (!chatOpen) return;
      const vv = window.visualViewport;
      overlay.style.position = 'fixed';
      overlay.style.top = vv.offsetTop + 'px';
      overlay.style.left = '0';
      overlay.style.right = '0';
      overlay.style.height = vv.height + 'px';
      requestAnimationFrame(function() {
        chatMessages.scrollTop = chatMessages.scrollHeight;
      });
    }
    window.visualViewport.addEventListener('resize', adjustViewport);
    window.visualViewport.addEventListener('scroll', adjustViewport);
    chatInput.addEventListener('focus', function() {
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.width = '100%';
      setTimeout(adjustViewport, 50);
      setTimeout(adjustViewport, 150);
      setTimeout(adjustViewport, 300);
    });
    chatInput.addEventListener('blur', function() {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
      setTimeout(function() {
        if (!chatOpen) return;
        var vv = window.visualViewport;
        if (vv) {
          overlay.style.top = vv.offsetTop + 'px';
          overlay.style.height = vv.height + 'px';
        }
      }, 100);
    });
  }

  // ─── Functions ───────────────────────────────────────────────
  function toggleChat() {
    chatOpen = !chatOpen;
    if (chatOpen) {
      overlay.classList.add('open');
      bubble.classList.add('hidden');
      if (window.innerWidth <= 480) {
        setTimeout(function() { chatInput.focus(); }, 350);
      }
    } else {
      overlay.classList.remove('open');
      bubble.classList.remove('hidden');
      overlay.style.opacity = '';
      overlay.style.transform = '';
      overlay.style.height = '';
      overlay.style.top = '';
    }
  }

  function getTime() {
    var d = new Date();
    return d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0');
  }

  function parseMarkdown(text) {
    return text
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>')
      .replace(/^[\-\*]\s+(.+)$/gm, '<li>$1</li>')
      .replace(/(<li>[\s\S]*?<\/li>(\n|<br>)?)+/g, function(match) {
        return '<br><ul>' + match.replace(/\n/g, '').replace(/<br>/g, '') + '</ul><br>';
      })
      .replace(/\n\n/g, '<br><br>')
      .replace(/\n/g, '<br>');
  }

  function addMessage(text, type) {
    var div = document.createElement('div');
    div.className = 'ac-msg ' + type;
    var time = '<span class="time">' + getTime() + '</span>';
    var formatted = type === 'bot' ? parseMarkdown(text) : text;
    div.innerHTML = formatted + time;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function showTyping() {
    var div = document.createElement('div');
    div.className = 'ac-msg bot typing';
    div.id = 'ac-typing';
    div.innerHTML = '<span class="typing-dots"><span>●</span> <span>●</span> <span>●</span></span>';
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function hideTyping() {
    var el = document.getElementById('ac-typing');
    if (el) el.remove();
  }

  function sendMessage(text) {
    var msg = text || chatInput.value.trim();
    if (!msg) return;
    chatInput.value = '';
    sendBtn.classList.remove('active');
    quickReplies.style.display = 'none';

    addMessage(msg, 'user');
    messages.push({ role: 'user', content: msg });
    showTyping();

    fetch(WORKER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: messages })
    })
    .then(function(res) { return res.json(); })
    .then(function(data) {
      hideTyping();
      var reply = data.response || 'Tyvärr kunde jag inte bearbeta det. Ring oss gärna på Sveavägen 91, Stockholm.';
      addMessage(reply, 'bot');
      messages.push({ role: 'assistant', content: reply });
    })
    .catch(function() {
      hideTyping();
      addMessage('Jag har problem med att ansluta. Ring oss gärna på Sveavägen 91, Stockholm.', 'bot');
    });
  }
})();
