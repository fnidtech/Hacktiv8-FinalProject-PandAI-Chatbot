document.addEventListener('DOMContentLoaded', () => {
  let userName = '';
  let userEmail = '';

  const form = document.getElementById('chat-form');
  const input = document.getElementById('user-input');
  const chatBox = document.getElementById('chat-box');
  const widgetLauncher = document.getElementById('widget-launcher');
  const widgetContainer = document.getElementById('widget-container');
  const typingIndicator = document.getElementById('typing-indicator');
  const chatInputArea = document.getElementById('chat-input-area');
  const preChatOverlay = document.getElementById('pre-chat-overlay');
  const preChatForm = document.getElementById('pre-chat-form-element');
  const preChatName = document.getElementById('pre-chat-name');
  const preChatEmail = document.getElementById('pre-chat-email');
  const sendBtn = document.getElementById('send-btn');
  const navbar = widgetContainer?.querySelector('.widget-navbar');
  if (navbar) navbar.style.display = 'none';

  let unreadCount = 0;
  let isWidgetOpen = false;

  let badgeElement = widgetLauncher.querySelector('.widget-badge');
  if (!badgeElement) {
    badgeElement = document.createElement('span');
    badgeElement.className = 'widget-badge';
    widgetLauncher.appendChild(badgeElement);
  }

  const notificationSound = new Audio('/sounds/notification.mp3');

  function updateNotificationBadge() {
    if (unreadCount > 0) {
      badgeElement.textContent = unreadCount;
      badgeElement.style.display = 'flex';
      document.title = `(${unreadCount}) Pesan Baru - Yasama Konsultan`;
    } else {
      badgeElement.style.display = 'none';
      document.title = 'Yasama Konsultan';
    }
  }

  function playNotificationSound() {
    if (Notification.permission === 'granted' || Notification.permission === 'default') {
      notificationSound.play().catch(e => console.warn('Gagal memutar suara:', e));
    }
  }

  function triggerNotification() {
    if (!isWidgetOpen || document.hidden) {
      unreadCount++;
      updateNotificationBadge();
      playNotificationSound();
    }
  }

  function resetNotification() {
    unreadCount = 0;
    updateNotificationBadge();
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && isWidgetOpen) {
      resetNotification();
    }
  });

  let isFirstOpen = true;

  widgetLauncher?.addEventListener('click', () => {
    const isActive = widgetContainer.classList.toggle('active');
    widgetLauncher.classList.toggle('active');

    if (isActive) {
      isWidgetOpen = true;
      resetNotification();

      setTimeout(() => {
        if (userName) {
          input.focus();
          if (navbar) navbar.style.display = 'flex';
        } else {
          preChatName?.focus();
        }
      }, 400);

      if (isFirstOpen) {
        isFirstOpen = false;
      }
    } else {
      isWidgetOpen = false;
    }
  });

  if (chatInputArea) chatInputArea.style.display = 'none';

  preChatForm?.addEventListener('submit', function (e) {
    e.preventDefault();
    const name = preChatName?.value.trim();
    const email = preChatEmail?.value.trim();
    if (!name || !email) return;

    userName = name;
    userEmail = email;

    if (preChatOverlay) preChatOverlay.style.display = 'none';
    if (chatInputArea) chatInputArea.style.display = 'block';
    if (navbar) navbar.style.display = 'flex';

    appendMessage('bot', `Hi ${userName}! 👋 Is there anything I can help you with regarding licensing today?`);
    input.focus();
  });

  const resetChatBtn = document.getElementById('reset-chat');
  const closeWidgetBtn = document.getElementById('close-widget');
  const confirmModal = document.getElementById('confirm-modal');
  const cancelResetBtn = document.getElementById('cancel-reset');
  const confirmResetBtn = document.getElementById('confirm-reset');

  function closeModal() {
    confirmModal.classList.add('closing');
    setTimeout(() => {
      confirmModal.hidden = true;
      confirmModal.classList.remove('closing');
    }, 300);
  }

  resetChatBtn?.addEventListener('click', () => {
    confirmModal.hidden = false;
  });

  cancelResetBtn?.addEventListener('click', closeModal);

  confirmResetBtn?.addEventListener('click', () => {
    const messages = chatBox.querySelectorAll('.message');
    messages.forEach(msg => msg.remove());
    attachedFile = null;
    if (fileInput) fileInput.value = '';
    if (filePreview) filePreview.hidden = true;
    closeModal();

    input.focus();
    appendMessage('bot', `Hello again ${userName}! How can I help you?`);
  });

  closeWidgetBtn?.addEventListener('click', () => {
    widgetLauncher.click();
  });

  function appendMessage(role, text, isHtml = false) {
    const msg = document.createElement('div');
    msg.className = `message ${role}`;

    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const avatar = document.createElement('div');
    avatar.className = `avatar ${role}-avatar`;

    const icon = document.createElement('iconify-icon');
    icon.setAttribute('icon', role === 'bot' ? 'ph:robot-bold' : 'ph:user-bold');
    avatar.appendChild(icon);

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';

    const content = document.createElement(isHtml ? 'div' : 'p');
    content.className = isHtml ? 'message-text' : '';
    if (isHtml) {
      content.innerHTML = text;
    } else {
      content.textContent = text;
    }

    const timestamp = document.createElement('span');
    timestamp.className = 'message-time';
    timestamp.textContent = timeString;

    bubble.appendChild(content);
    bubble.appendChild(timestamp);

    const messageContent = document.createElement('div');
    messageContent.className = 'message-content';
    messageContent.appendChild(avatar);
    messageContent.appendChild(bubble);

    msg.appendChild(messageContent);
    chatBox.appendChild(msg);
    chatBox.scrollTop = chatBox.scrollHeight;
    return msg;
  }

  function parseMarkdown(text) {
    let html = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
    const lines = html.split('\n');
    let inList = false;
    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (/^[-*]\s/.test(trimmed)) {
        if (!inList) {
          lines[i] = '<ul>' + lines[i].replace(/^[-*]\s/, '<li>') + '</li>';
          inList = true;
        } else {
          lines[i] = lines[i].replace(/^[-*]\s/, '<li>') + '</li>';
        }
      } else {
        if (inList) {
          lines[i] = '</ul>' + lines[i];
          inList = false;
        }
      }
    }
    if (inList) lines.push('</ul>');
    html = lines.join('\n');
    return html;
  }

  function linkify(text) {
    let html = text;
    html = html.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
    html = html.replace(/(\+62\s?8\d{2,4}[\s-]?\d{3,4}[\s-]?\d{3,4})/g, (match) => {
      const clean = match.replace(/[\s-]/g, '');
      return `<a href="https://wa.me/${clean}" target="_blank" rel="noopener noreferrer">${match}</a>`;
    });
    return html;
  }

  function renderBotMessage(text) {
    const targetNumbers = ['6281111836335', '08111836335', '+6281111836335', '+62 811-1183-6335'];
    const isTarget = targetNumbers.some(num => text.includes(num));
    const hasEnoughContent = text.trim().length > 150;

    let formattedText = parseMarkdown(text);

    if (isTarget && hasEnoughContent) {
      targetNumbers.forEach(num => {
        const escapedNum = num.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escapedNum.replace(/\s/g, '\\s*'), 'g');
        formattedText = formattedText.replace(regex, '');
      });

      formattedText = linkify(formattedText);

      const msgAdmin1 = encodeURIComponent(
        `Halo Admin 1, saya ${userName || 'Pengunjung'} dari website Yasama Konsultan. Setelah berdiskusi dengan Pand AI, saya direkomendasikan untuk menghubungi Anda. Saya ingin berkonsultasi tentang perizinan.`
      );
      const msgAdmin2 = encodeURIComponent(
        `Halo Admin 2, saya ${userName || 'Pengunjung'} dari website Yasama Konsultan. Pand AI menyarankan saya untuk menghubungi tim bantuan teknis. Saya butuh bantuan lebih lanjut terkait perizinan.`
      );

      return `
        <p>${formattedText}</p>
        <div class="whatsapp-buttons">
          <a href="https://wa.me/6281111836335?text=${msgAdmin1}" target="_blank" class="wa-button">
            <iconify-icon icon="ri:whatsapp-line" width="20" height="20"></iconify-icon>
            Admin 1
          </a>
          <a href="https://wa.me/6281222333444?text=${msgAdmin2}" target="_blank" class="wa-button">
            <iconify-icon icon="ri:whatsapp-line" width="20" height="20"></iconify-icon>
            Admin 2
          </a>
        </div>
      `;
    } else {
      formattedText = linkify(formattedText);
      return `<p>${formattedText}</p>`;
    }
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    const userMessage = input.value.trim();
    if (!userMessage && !attachedFile) return;

    input.disabled = true;
    sendBtn.disabled = true;

    if (userMessage) {
      appendMessage('user', userMessage);
    } else if (attachedFile) {
      appendMessage('user', `Sent a file: ${attachedFile.name}`);
    }

    input.value = '';

    typingIndicator.hidden = false;
    chatBox.scrollTop = chatBox.scrollHeight;

    const messages = Array.from(chatBox.querySelectorAll('.message')).map(msg => {
      const isBot = msg.classList.contains('bot');
      const textEl = msg.querySelector('p') || msg.querySelector('.message-text');
      const text = textEl?.textContent || '';
      return { role: isBot ? 'model' : 'user', text };
    });

    let fileData = null;
    if (attachedFile) {
      try {
        fileData = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve({
            mimeType: attachedFile.type,
            data: e.target.result.split(',')[1]
          });
          reader.onerror = reject;
          reader.readAsDataURL(attachedFile);
        });
      } catch (fileErr) {
        console.error('File reading failed:', fileErr);
      }
    }

    const payload = { 
      conversation: messages,
      file: fileData,
      userName: userName 
    };

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server returned ${response.status}`);
      }

      const data = await response.json();

      if (data && typeof data.result === 'string' && data.result.trim() !== '') {
        const botHtml = renderBotMessage(data.result);
        appendMessage('bot', botHtml, true);
        triggerNotification();
      } else {
        appendMessage('bot', 'Sorry, no response received.');
      }

    } catch (err) {
      console.error('Chat request failed:', err);

      let userFriendlyMessage = '';
      const errorMsgFromServer = err.message || '';

      if (errorMsgFromServer.includes('500') || errorMsgFromServer.includes('INTERNAL')) {
        userFriendlyMessage = `
          <p>Maaf, saat ini terjadi antrian pengunjung atau gangguan teknis dari server. Tim kami sedang menanganinya. Silakan coba kembali dalam beberapa menit.</p>
          <p>Namun, jika Anda membutuhkan bantuan segera, jangan ragu untuk menghubungi kami langsung melalui WhatsApp:</p>
        `;
        const msgAdmin1 = encodeURIComponent(
          `Halo Admin 1, saya ${userName || 'Pengunjung'} dari website Yasama Konsultan. Saya mengalami kendala teknis saat chat di website dan ingin berkonsultasi langsung.`
        );
        appendMessage('bot', `
          ${userFriendlyMessage}
          <div class="whatsapp-buttons">
            <a href="https://wa.me/6281111836335?text=${msgAdmin1}" target="_blank" class="wa-button">💬 Hubungi Admin</a>
          </div>
        `, true);
        triggerNotification();
      } else {
        appendMessage('bot', `Maaf, terjadi kendala teknis: ${errorMsgFromServer}. Silakan coba lagi nanti.`, false);
      }
    } finally {
      typingIndicator.hidden = true;
      input.disabled = false;
      sendBtn.disabled = false;
      input.focus();

      if (attachedFile) {
        attachedFile = null;
        fileInput.value = '';
        filePreview.hidden = true;
      }
    }
  });

  const fileInput = document.getElementById('file-input');
  const filePreview = document.getElementById('file-preview');
  const previewName = document.getElementById('preview-name');
  const previewRemove = document.getElementById('preview-remove');

  let attachedFile = null;

  fileInput?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      attachedFile = file;
      previewName.textContent = file.name;
      filePreview.hidden = false;
    }
  });

  previewRemove?.addEventListener('click', () => {
    attachedFile = null;
    fileInput.value = '';
    filePreview.hidden = true;
  });

  const observer = new MutationObserver(() => {
    chatBox.scrollTo({
      top: chatBox.scrollHeight,
      behavior: 'smooth'
    });
  });

  observer.observe(chatBox, { childList: true, subtree: true });

  window.addEventListener('beforeunload', () => {
    observer.disconnect();
  });

  const title = document.querySelector('.hero-title');
  const lines = title.querySelectorAll('.line');
  const allChars = []; 

  lines.forEach(line => {
    const text = line.textContent.trim();
    line.innerHTML = ''; 
    const words = text.split(' ');
    words.forEach((word, w_idx) => {
      const wordSpan = document.createElement('span');
      wordSpan.className = 'word';
      word.split('').forEach(char => {
        const charSpan = document.createElement('span');
        charSpan.className = 'char';
        charSpan.textContent = char;
        wordSpan.appendChild(charSpan);
        allChars.push(charSpan); 
      });
      line.appendChild(wordSpan);
      if (w_idx < words.length - 1) {
        const space = document.createElement('span');
        space.innerHTML = '&nbsp;';
        line.appendChild(space);
      }
    });
  });

  let currentCharIndex = 0;
  const typingSpeed = 40; 

  function typeNextChar() {
    if (currentCharIndex < allChars.length) {
      allChars[currentCharIndex].classList.add('typed');
      currentCharIndex++;
      setTimeout(typeNextChar, typingSpeed);
    }
  }
  setTimeout(typeNextChar, 600);

  function startProofAnimation() {
    const proof = document.querySelector('.hero-proof');
    const stars = document.querySelectorAll('.star');
    proof.classList.add('visible');
    setTimeout(() => {
      proof.classList.add('shifted');
      stars.forEach((star, index) => {
        setTimeout(() => {
          star.classList.add('pop');
        }, 100 + (index * 100)); 
      });
    }, 1500);
  }

  setTimeout(startProofAnimation, 3400);

  const revealElements = document.querySelectorAll('.reveal');
  const observerOptions = {
    root: null,
    rootMargin: '0px 0px -10% 0px',
    threshold: 0.1
  };
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);
  revealElements.forEach(el => {
    revealObserver.observe(el);
  });

  const newsletterForm = document.getElementById('newsletter-form');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = newsletterForm.querySelector('.newsletter-input');
      if (input.value) {
        alert('Thank you for subscribing! (Demo)');
        input.value = '';
      }
    });
  }
});