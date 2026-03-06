chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'later-save-link',
    title: 'Later',
    contexts: ['link']
  });

  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'later-save-link') {
    const title = await fetchTitle(info.linkUrl);
    const favicon = new URL(info.linkUrl).origin + '/favicon.ico';
    
    const link = {
      url: info.linkUrl,
      title: title || new URL(info.linkUrl).hostname,
      favicon: favicon,
      timestamp: Date.now()
    };

    const data = await chrome.storage.local.get(['links']);
    const links = data.links || [];
    links.unshift(link);
    
    await chrome.storage.local.set({ links });
    
    // Update badge to show count
    chrome.action.setBadgeText({ text: links.length.toString() });
    chrome.action.setBadgeBackgroundColor({ color: '#204735' });
    
    chrome.sidePanel.open({ windowId: tab.windowId });
  }
});

// Update badge when storage changes
chrome.storage.onChanged.addListener(async (changes) => {
  if (changes.links) {
    const count = changes.links.newValue?.length || 0;
    if (count > 0) {
      chrome.action.setBadgeText({ text: count.toString() });
      chrome.action.setBadgeBackgroundColor({ color: '#204735' });
    } else {
      chrome.action.setBadgeText({ text: '' });
    }
  }
});

// Initialize badge on startup
chrome.runtime.onStartup.addListener(async () => {
  const data = await chrome.storage.local.get(['links']);
  const count = data.links?.length || 0;
  if (count > 0) {
    chrome.action.setBadgeText({ text: count.toString() });
    chrome.action.setBadgeBackgroundColor({ color: '#204735' });
  }
});

async function fetchTitle(url) {
  try {
    const response = await fetch(url);
    const html = await response.text();
    const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    return match ? match[1].trim() : null;
  } catch {
    return null;
  }
}
