let allData = { links: [], seenLinks: [] };
let searchQuery = '';

document.addEventListener('DOMContentLoaded', init);

function init() {
  loadData();
  
  document.getElementById('search-input').addEventListener('input', (e) => {
    searchQuery = e.target.value.toLowerCase();
    render();
  });

  document.getElementById('seen-toggle').addEventListener('click', toggleSeenSection);
  document.getElementById('export-btn').addEventListener('click', exportData);
  document.getElementById('import-btn').addEventListener('click', () => {
    document.getElementById('import-file-input').click();
  });
  document.getElementById('import-file-input').addEventListener('change', importData);

  chrome.storage.onChanged.addListener(() => loadData());
}

async function loadData() {
  const data = await chrome.storage.local.get(['links', 'seenLinks']);
  allData = {
    links: data.links || [],
    seenLinks: data.seenLinks || []
  };
  render();
}

function render() {
  renderLinks();
  renderSeen();
}

function renderLinks() {
  const container = document.getElementById('links-container');
  container.innerHTML = '';

  const filteredLinks = filterLinks(allData.links);

  if (filteredLinks.length === 0) {
    container.innerHTML = '<div class="empty-state">No saved links yet.<br>Right-click any link and select "Later"</div>';
    return;
  }

  filteredLinks.forEach(link => {
    container.appendChild(createLinkElement(link, false));
  });
}

function renderSeen() {
  const container = document.getElementById('seen-container');
  container.innerHTML = '';

  const filteredSeenLinks = filterLinks(allData.seenLinks);

  if (filteredSeenLinks.length === 0) {
    container.innerHTML = '<div class="empty-state">No completed links yet</div>';
    return;
  }

  filteredSeenLinks.forEach(link => {
    container.appendChild(createLinkElement(link, true));
  });
}

function filterLinks(links) {
  if (!searchQuery) return links;
  return links.filter(link => link.title.toLowerCase().includes(searchQuery));
}

function createLinkElement(link, isSeen) {
  const linkDiv = document.createElement('div');
  linkDiv.className = 'link-item';

  const favicon = document.createElement('img');
  favicon.className = 'link-favicon';
  favicon.src = link.favicon;
  favicon.onerror = () => {
    favicon.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><text y="12" font-size="12">🔗</text></svg>';
  };

  const title = document.createElement('span');
  title.className = 'link-title';
  title.textContent = decodeHtml(link.title);

  const actions = document.createElement('div');
  actions.className = 'link-actions';

  if (isSeen) {
    const restoreBtn = document.createElement('button');
    restoreBtn.className = 'action-btn restore';
    restoreBtn.title = 'Restore';
    restoreBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
      </svg>
    `;
    restoreBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      restoreLink(link);
    });
    actions.appendChild(restoreBtn);
  }

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'action-btn delete';
  deleteBtn.title = 'Delete';
  deleteBtn.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  `;
  deleteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    deleteLink(link, isSeen);
  });
  actions.appendChild(deleteBtn);

  linkDiv.appendChild(favicon);
  linkDiv.appendChild(title);
  linkDiv.appendChild(actions);

  if (!isSeen) {
    linkDiv.addEventListener('click', () => {
      openLink(link);
    });
  }

  return linkDiv;
}

async function openLink(link) {
  chrome.tabs.create({ url: link.url });
  
  allData.links = allData.links.filter(l => l.url !== link.url || l.timestamp !== link.timestamp);
  allData.seenLinks.unshift(link);

  await chrome.storage.local.set({
    links: allData.links,
    seenLinks: allData.seenLinks
  });
}

async function deleteLink(link, isSeen) {
  if (isSeen) {
    allData.seenLinks = allData.seenLinks.filter(l => l.url !== link.url || l.timestamp !== link.timestamp);
    await chrome.storage.local.set({ seenLinks: allData.seenLinks });
  } else {
    allData.links = allData.links.filter(l => l.url !== link.url || l.timestamp !== link.timestamp);
    await chrome.storage.local.set({ links: allData.links });
  }
  render();
}

async function restoreLink(link) {
  allData.seenLinks = allData.seenLinks.filter(l => l.url !== link.url || l.timestamp !== link.timestamp);
  allData.links.unshift(link);

  await chrome.storage.local.set({
    links: allData.links,
    seenLinks: allData.seenLinks
  });
}

function toggleSeenSection() {
  const container = document.getElementById('seen-container');
  const icon = document.querySelector('.toggle-icon');
  
  if (container.style.display === 'none') {
    container.style.display = 'block';
    icon.classList.add('expanded');
  } else {
    container.style.display = 'none';
    icon.classList.remove('expanded');
  }
}

function exportData() {
  const dataStr = JSON.stringify(allData, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `later-backup-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

async function importData(e) {
  const file = e.target.files[0];
  if (!file) return;

  try {
    const text = await file.text();
    const data = JSON.parse(text);
    
    if (data.links || data.seenLinks) {
      await chrome.storage.local.set(data);
      loadData();
    } else {
      alert('Invalid backup file format');
    }
  } catch (error) {
    alert('Failed to import data: ' + error.message);
  }
  
  e.target.value = '';
}

function decodeHtml(html) {
  const txt = document.createElement('textarea');
  txt.innerHTML = html;
  return txt.value;
}
