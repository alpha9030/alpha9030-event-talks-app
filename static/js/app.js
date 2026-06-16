// State Management
let releaseNotes = [];
let selectedItems = new Set();
let activeFilter = 'all';
let searchQuery = '';

// DOM Elements
const notesContainer = document.getElementById('notes-container');
const refreshBtn = document.getElementById('refresh-btn');
const refreshSpinner = document.getElementById('refresh-spinner');
const lastUpdatedEl = document.getElementById('last-updated-time');
const searchInput = document.getElementById('search-input');
const filterPills = document.querySelectorAll('.pill');
const selectionDrawer = document.getElementById('selection-drawer');
const drawerCount = document.getElementById('drawer-count');
const btnDrawerTweet = document.getElementById('btn-drawer-tweet');
const btnDrawerClear = document.getElementById('btn-drawer-clear');

// Theme & Export elements
const themeToggleBtn = document.getElementById('theme-toggle');
const exportCsvBtn = document.getElementById('export-csv-btn');

// Twitter Composer Modal DOM Elements
const composerModal = document.getElementById('composer-modal');
const tweetTextarea = document.getElementById('tweet-textarea');
const charCountNumber = document.getElementById('char-count-number');
const circleProgress = document.getElementById('circle-progress');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnCancelTweet = document.getElementById('btn-cancel-tweet');
const btnPostTweet = document.getElementById('btn-post-tweet');
const modalBackdrop = document.getElementById('modal-backdrop');

let currentTweetLink = "";

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  fetchNotes();
  setupEventListeners();
});

// Setup Listeners
function setupEventListeners() {
  // Refresh Button
  refreshBtn.addEventListener('click', () => {
    fetchNotes(true);
  });

  // Search Input
  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value.toLowerCase();
    renderFeed();
  });

  // Filter Pills
  filterPills.forEach(pill => {
    pill.addEventListener('click', () => {
      filterPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      activeFilter = pill.dataset.filter;
      renderFeed();
    });
  });

  // Drawer Action: Clear
  btnDrawerClear.addEventListener('click', clearSelection);

  // Drawer Action: Tweet Compilation
  btnDrawerTweet.addEventListener('click', tweetSelection);

  // Export to CSV Action
  exportCsvBtn.addEventListener('click', exportToCSV);

  // Theme Toggle Actions
  const savedTheme = localStorage.getItem('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcons(savedTheme);

  themeToggleBtn.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcons(newTheme);
    showToast(`Swapped to ${newTheme} mode!`);
  });

  // Composer Modal Actions
  btnCloseModal.addEventListener('click', closeComposer);
  btnCancelTweet.addEventListener('click', closeComposer);
  modalBackdrop.addEventListener('click', closeComposer);
  tweetTextarea.addEventListener('input', updateCharCount);

  // Post Tweet Button Action
  btnPostTweet.addEventListener('click', () => {
    const text = tweetTextarea.value;
    if (text.length > 280) {
      showToast("Tweet exceeds the 280-character limit!", "error");
      return;
    }
    const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(currentTweetLink)}`;
    window.open(tweetUrl, '_blank', 'noopener,noreferrer');
    closeComposer();
  });
}

// Fetch Data from API
async function fetchNotes(refresh = false) {
  try {
    setLoading(true);
    let url = '/api/notes';
    if (refresh) {
      url += '?refresh=true';
    }
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    if (data.status === 'success') {
      releaseNotes = data.notes;
      lastUpdatedEl.textContent = data.last_updated;
      clearSelection();
      renderFeed();
      if (refresh) {
        showToast('Release notes refreshed successfully!');
      }
    } else {
      throw new Error(data.message || 'Unknown backend error');
    }
  } catch (error) {
    console.error('Fetch error:', error);
    showToast('Failed to load release notes. Please try again.', 'error');
    renderError(error.message);
  } finally {
    setLoading(false);
  }
}

// Render feed grouping notes by Date
function renderFeed() {
  notesContainer.innerHTML = '';
  
  if (releaseNotes.length === 0) {
    renderEmptyState();
    return;
  }

  let visibleEntriesCount = 0;

  releaseNotes.forEach((entry, entryIndex) => {
    // Filter items inside the entry
    const filteredItems = entry.items.filter(item => {
      const typeMatches = activeFilter === 'all' || item.type.toLowerCase() === activeFilter;
      const searchMatches = searchQuery === '' || 
                            item.text.toLowerCase().includes(searchQuery) || 
                            item.type.toLowerCase().includes(searchQuery) ||
                            entry.date.toLowerCase().includes(searchQuery);
      return typeMatches && searchMatches;
    });

    if (filteredItems.length === 0) return;
    
    visibleEntriesCount++;

    // Create Date Group Element
    const dateGroup = document.createElement('div');
    dateGroup.className = 'date-group';
    dateGroup.style.animationDelay = `${visibleEntriesCount * 0.05}s`;

    // Group Header
    const groupHeader = document.createElement('div');
    groupHeader.className = 'date-header';
    groupHeader.innerHTML = `
      <span>${entry.date}</span>
      <div class="date-line"></div>
      <a href="${entry.link}" target="_blank" rel="noopener noreferrer" class="date-source-link">
        Source
        <svg viewBox="0 0 24 24"><path d="M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/></svg>
      </a>
    `;
    dateGroup.appendChild(groupHeader);

    // Group List
    const listContainer = document.createElement('div');
    listContainer.className = 'notes-list';

    filteredItems.forEach((item, itemIndex) => {
      const itemId = `item-${entryIndex}-${itemIndex}`;
      const isSelected = selectedItems.has(itemId);
      
      const card = document.createElement('div');
      card.className = `note-card ${isSelected ? 'selected' : ''}`;
      card.dataset.id = itemId;
      
      const badgeClass = `badge-${item.type.toLowerCase()}`;
      
      card.innerHTML = `
        <div class="select-wrapper">
          <label class="custom-checkbox">
            <input type="checkbox" data-id="${itemId}" ${isSelected ? 'checked' : ''}>
            <span class="checkmark"></span>
          </label>
        </div>
        <div class="note-content-wrapper">
          <div class="note-meta">
            <span class="badge ${badgeClass}">${item.type}</span>
          </div>
          <div class="note-description">
            ${item.html}
          </div>
          <div class="card-actions">
            <button class="btn-card-action btn-copy" data-id="${itemId}">
              <svg viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
              Copy
            </button>
            <button class="btn-card-action btn-tweet" data-id="${itemId}">
              <svg viewBox="0 0 24 24"><path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/></svg>
              Tweet
            </button>
            <a href="${entry.link}" target="_blank" rel="noopener noreferrer" class="btn-card-action">
              <svg viewBox="0 0 24 24"><path d="M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/></svg>
              Link
            </a>
          </div>
        </div>
      `;

      // Event listener for checking the item
      const checkbox = card.querySelector('input[type="checkbox"]');
      checkbox.addEventListener('change', (e) => {
        handleItemSelect(itemId, e.target.checked);
      });

      // Click card border/body to toggle check (except when clicking a link or button)
      card.addEventListener('click', (e) => {
        if (e.target.tagName !== 'A' && e.target.tagName !== 'BUTTON' && !e.target.closest('a') && !e.target.closest('button') && e.target.tagName !== 'INPUT') {
          const newChecked = !checkbox.checked;
          checkbox.checked = newChecked;
          handleItemSelect(itemId, newChecked);
        }
      });

      // Individual Tweet button
      const tweetBtn = card.querySelector('.btn-tweet');
      tweetBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        tweetSingleItem(entry.date, item, entry.link);
      });

      // Individual Copy button
      const copyBtn = card.querySelector('.btn-copy');
      copyBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        navigator.clipboard.writeText(item.text).then(() => {
          showToast("Copied to clipboard!");
        }).catch(err => {
          console.error("Copy failed:", err);
          showToast("Failed to copy", "error");
        });
      });

      listContainer.appendChild(card);
    });

    dateGroup.appendChild(listContainer);
    notesContainer.appendChild(dateGroup);
  });

  if (visibleEntriesCount === 0) {
    renderEmptyState();
  }
}

// Handle Single Checkbox Select
function handleItemSelect(id, isChecked) {
  if (isChecked) {
    selectedItems.add(id);
    document.querySelector(`.note-card[data-id="${id}"]`)?.classList.add('selected');
  } else {
    selectedItems.delete(id);
    document.querySelector(`.note-card[data-id="${id}"]`)?.classList.remove('selected');
  }
  updateSelectionDrawer();
}

// Update bottom selection drawer visibility and count
function updateSelectionDrawer() {
  if (selectedItems.size > 0) {
    drawerCount.textContent = selectedItems.size;
    selectionDrawer.classList.add('active');
  } else {
    selectionDrawer.classList.remove('active');
  }
}

// Clear all selection
function clearSelection() {
  selectedItems.clear();
  document.querySelectorAll('.note-card').forEach(card => card.classList.remove('selected'));
  document.querySelectorAll('.note-card input[type="checkbox"]').forEach(cb => cb.checked = false);
  updateSelectionDrawer();
}

// Get Object by ID
function getItemById(id) {
  const [_, entryIndex, itemIndex] = id.split('-');
  const entry = releaseNotes[parseInt(entryIndex)];
  const item = entry.items[parseInt(itemIndex)];
  return { entry, item };
}

// Tweet Single Update Helper
function tweetSingleItem(date, item, link) {
  const maxLength = 280;
  const urlSpace = 23; // Twitter counts links as 23 chars
  const hashtags = ' #BigQuery #GoogleCloud';
  const prefix = `BigQuery Update (${date}): `;
  
  // Calculate remaining characters for the description text
  const remaining = maxLength - prefix.length - urlSpace - hashtags.length - 4; // 4 for spacing and ellipses
  
  let snippet = item.text;
  if (snippet.length > remaining) {
    snippet = snippet.substring(0, remaining) + '...';
  }
  
  const text = `${prefix}${snippet}${hashtags}`;
  openComposer(text, link);
}

// Tweet Multi-Selection Compilation
function tweetSelection() {
  if (selectedItems.size === 0) return;
  
  const hashtags = ' #BigQuery #GoogleCloud';
  let text = '';
  let link = 'https://docs.cloud.google.com/bigquery/docs/release-notes';
  
  if (selectedItems.size === 1) {
    const id = Array.from(selectedItems)[0];
    const { entry, item } = getItemById(id);
    tweetSingleItem(entry.date, item, entry.link);
    return;
  }
  
  // Multi-item compilation
  const dateSet = new Set();
  const types = new Set();
  
  selectedItems.forEach(id => {
    const { entry, item } = getItemById(id);
    dateSet.add(entry.date);
    types.add(item.type);
  });
  
  const datesStr = Array.from(dateSet).slice(0, 2).join(', ') + (dateSet.size > 2 ? ' etc.' : '');
  const typesStr = Array.from(types).map(t => t.toLowerCase() + 's').join(', ');
  
  const prefix = `Multiple new BigQuery updates (${datesStr}) featuring ${typesStr}! \n\nCheck them out here:`;
  text = `${prefix}${hashtags}`;
  
  openComposer(text, link);
}

// Composer Modal Management Functions
function openComposer(text, link) {
  tweetTextarea.value = text;
  currentTweetLink = link;
  composerModal.classList.add('active');
  updateCharCount();
  
  // Auto-resize height & focus
  tweetTextarea.style.height = 'auto';
  tweetTextarea.style.height = (tweetTextarea.scrollHeight) + 'px';
  setTimeout(() => tweetTextarea.focus(), 100);
}

function closeComposer() {
  composerModal.classList.remove('active');
}

function updateCharCount() {
  const text = tweetTextarea.value;
  const len = text.length;
  const max = 280;
  const remaining = max - len;
  
  charCountNumber.textContent = remaining;
  
  // Highlight when nearing or exceeding limit
  if (remaining <= 20 && remaining >= 0) {
    charCountNumber.className = 'char-count-number warn';
  } else if (remaining < 0) {
    charCountNumber.className = 'char-count-number danger';
  } else {
    charCountNumber.className = 'char-count-number';
  }
  
  // Circular Progress (circumference = 2 * PI * r = 2 * 3.14159 * 10 = 62.83)
  const circumference = 62.83;
  const percentage = Math.min(len / max, 1);
  const offset = circumference - (percentage * circumference);
  
  circleProgress.style.strokeDashoffset = offset;
  
  if (len > max) {
    circleProgress.style.stroke = 'var(--color-breaking)';
    btnPostTweet.disabled = true;
    btnPostTweet.style.opacity = '0.5';
    btnPostTweet.style.cursor = 'not-allowed';
  } else {
    if (remaining <= 20) {
      circleProgress.style.stroke = 'var(--color-issue)';
    } else {
      circleProgress.style.stroke = 'var(--twitter-blue)';
    }
    btnPostTweet.disabled = false;
    btnPostTweet.style.opacity = '1';
    btnPostTweet.style.cursor = 'pointer';
  }
}

// Loading indicator controller
function setLoading(isLoading) {
  if (isLoading) {
    refreshSpinner.classList.add('spinner');
    refreshBtn.disabled = true;
    if (releaseNotes.length === 0) {
      notesContainer.innerHTML = `
        <div class="loading-state">
          <div class="loading-spinner"></div>
          <p>Fetching latest BigQuery release notes...</p>
        </div>
      `;
    }
  } else {
    refreshSpinner.classList.remove('spinner');
    refreshBtn.disabled = false;
  }
}

// Render Empty State
function renderEmptyState() {
  notesContainer.innerHTML = `
    <div class="empty-state">
      <svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
      <h3>No release notes found</h3>
      <p>Try refining your search query or selecting a different filter.</p>
    </div>
  `;
}

// Render Error State
function renderError(message) {
  notesContainer.innerHTML = `
    <div class="empty-state" style="border-color: var(--color-breaking);">
      <svg viewBox="0 0 24 24" style="fill: var(--color-breaking);"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
      <h3 style="color: var(--color-breaking);">Failed to load updates</h3>
      <p>${message}</p>
      <button onclick="fetchNotes(true)" class="btn-primary" style="margin-top: 1rem; border-color: var(--color-breaking);">
        Try Again
      </button>
    </div>
  `;
}

// Toast notification helper
function showToast(message, type = 'success') {
  // Remove existing toasts
  document.querySelectorAll('.toast').forEach(t => t.remove());
  
  const toast = document.createElement('div');
  toast.className = 'toast';
  if (type === 'error') {
    toast.style.backgroundColor = 'var(--color-breaking)';
  }
  toast.textContent = message;
  
  document.body.appendChild(toast);
  
  // Trigger animation
  setTimeout(() => {
    toast.classList.add('show');
  }, 10);
  
  // Hide and remove
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3500);
}

// Theme Toggle helper
function updateThemeIcons(theme) {
  const sunIcon = themeToggleBtn.querySelector('.sun-icon');
  const moonIcon = themeToggleBtn.querySelector('.moon-icon');
  if (theme === 'dark') {
    sunIcon.style.display = 'block';
    moonIcon.style.display = 'none';
  } else {
    sunIcon.style.display = 'none';
    moonIcon.style.display = 'block';
  }
}

// Export visible or selected notes to CSV
function exportToCSV() {
  let itemsToExport = [];
  
  if (selectedItems.size > 0) {
    selectedItems.forEach(id => {
      const { entry, item } = getItemById(id);
      itemsToExport.push({
        date: entry.date,
        type: item.type,
        text: item.text,
        link: entry.link
      });
    });
  } else {
    releaseNotes.forEach((entry) => {
      entry.items.forEach((item) => {
        const typeMatches = activeFilter === 'all' || item.type.toLowerCase() === activeFilter;
        const searchMatches = searchQuery === '' || 
                              item.text.toLowerCase().includes(searchQuery) || 
                              item.type.toLowerCase().includes(searchQuery) ||
                              entry.date.toLowerCase().includes(searchQuery);
        if (typeMatches && searchMatches) {
          itemsToExport.push({
            date: entry.date,
            type: item.type,
            text: item.text,
            link: entry.link
          });
        }
      });
    });
  }
  
  if (itemsToExport.length === 0) {
    showToast("No release notes to export!", "error");
    return;
  }
  
  const headers = ['Date', 'Type', 'Description', 'Link'];
  const csvRows = [headers.join(',')];
  
  itemsToExport.forEach(row => {
    const values = [
      escapeCSV(row.date),
      escapeCSV(row.type),
      escapeCSV(row.text),
      escapeCSV(row.link)
    ];
    csvRows.push(values.join(','));
  });
  
  const csvString = csvRows.join('\n');
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `bigquery_release_notes_${new Date().toISOString().slice(0,10)}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  showToast(`Exported ${itemsToExport.length} entries to CSV!`);
}

function escapeCSV(str) {
  if (str === null || str === undefined) return '';
  let escaped = str.toString().replace(/"/g, '""');
  if (escaped.includes(',') || escaped.includes('"') || escaped.includes('\n') || escaped.includes('\r')) {
    escaped = `"${escaped}"`;
  }
  return escaped;
}
