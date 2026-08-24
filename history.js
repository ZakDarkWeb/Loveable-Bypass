// history.js - Premium Prompt History Feature for Lovable
document.addEventListener('DOMContentLoaded', () => {
  // We'll observe the body for the injection of our target elements
  const observer = new MutationObserver((mutations) => {
    const promptInput = document.getElementById('sp-msg');
    
    // Check if the input exists and we haven't already attached our history UI
    if (promptInput && !document.getElementById('sp-history-btn')) {
      attachHistoryFeature(promptInput);
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });
});

function attachHistoryFeature(inputEl) {
  // 1. Create the History Button
  const historyBtn = document.createElement('button');
  historyBtn.id = 'sp-history-btn';
  historyBtn.className = 'sp-icon-btn';
  historyBtn.title = 'View Prompt History';
  historyBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>';
  
  // Find a place to put it. We want it in the sp-header-actions if possible
  const headerActions = document.querySelector('.sp-header-actions');
  if (headerActions) {
    headerActions.insertBefore(historyBtn, headerActions.firstChild);
  } else {
    inputEl.parentElement.appendChild(historyBtn);
  }

  // 2. Setup the History Modal (Append to body)
  const modalHTML = `
    <div class="sp-profile-modal" id="sp-history-modal" style="display:none; z-index: 9999;">
      <div class="sp-profile-modal-header">
        <span>Prompt History</span>
        <button class="sp-profile-modal-close" id="sp-history-modal-close">✕</button>
      </div>
      <div class="sp-profile-modal-content" id="sp-history-list" style="max-height: 300px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px;">
      </div>
      <div style="padding: 10px; border-top: 1px solid var(--ql-border); text-align: center;">
         <button id="sp-history-clear" style="background: transparent; color: var(--ql-danger); border: none; cursor: pointer; font-size: 12px;">Clear History</button>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modalHTML);

  const historyModal = document.getElementById('sp-history-modal');
  const historyList = document.getElementById('sp-history-list');

  // 3. Event Listeners
  historyBtn.addEventListener('click', () => {
    loadHistory();
    historyModal.style.display = 'block';
  });

  document.getElementById('sp-history-modal-close').addEventListener('click', () => {
    historyModal.style.display = 'none';
  });

  document.getElementById('sp-history-clear').addEventListener('click', () => {
    chrome.storage.local.set({ 'ql_prompt_history': [] }, () => {
      loadHistory();
    });
  });

  // Intercept Sends
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      savePrompt(inputEl.value);
    }
  });

  function savePrompt(text) {
    text = text.trim();
    if (!text) return;
    chrome.storage.local.get(['ql_prompt_history'], (result) => {
      let history = result.ql_prompt_history || [];
      // Remove duplicates
      history = history.filter(p => p !== text);
      history.unshift(text);
      if (history.length > 30) history.pop(); // keep last 30
      chrome.storage.local.set({ 'ql_prompt_history': history });
    });
  }

  function loadHistory() {
    chrome.storage.local.get(['ql_prompt_history'], (result) => {
      let history = result.ql_prompt_history || [];
      historyList.innerHTML = '';
      if (history.length === 0) {
        historyList.innerHTML = '<p style="color: var(--ql-text-muted); text-align: center; font-size: 12px;">No history yet</p>';
        return;
      }
      
      history.forEach(promptText => {
        const item = document.createElement('div');
        item.style.padding = '8px';
        item.style.background = 'var(--ql-bg-surface)';
        item.style.borderRadius = 'var(--ql-radius-xs)';
        item.style.fontSize = '12px';
        item.style.cursor = 'pointer';
        item.style.border = '1px solid var(--ql-border)';
        item.style.color = 'var(--ql-text-primary)';
        item.textContent = promptText.length > 80 ? promptText.substring(0, 80) + '...' : promptText;
        
        item.addEventListener('mouseenter', () => item.style.borderColor = 'var(--ql-accent)');
        item.addEventListener('mouseleave', () => item.style.borderColor = 'var(--ql-border)');
        
        item.addEventListener('click', () => {
          inputEl.value = promptText;
          historyModal.style.display = 'none';
          inputEl.focus();
        });
        
        historyList.appendChild(item);
      });
    });
  }
}
