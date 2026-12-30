// Default videos from the markdown file
const DEFAULT_VIDEOS = [
  {
    id: 'video-1',
    name: 'Rover 2 Cam',
    url: 'https://www.youtube.com/watch?v=wgfhuOYhRoU',
    enabled: true,
    defaultLayout: { x: 0, y: 0, w: 4, h: 3 },
  },
  {
    id: 'video-2',
    name: 'NSF Live',
    url: 'https://www.youtube.com/watch?v=mhJRzQsLZGg',
    enabled: true,
    defaultLayout: { x: 4, y: 0, w: 4, h: 3 },
  },
  {
    id: 'video-3',
    name: 'Rover Cam',
    url: 'https://www.youtube.com/watch?v=inCQ49QGmqQ',
    enabled: true,
    defaultLayout: { x: 8, y: 0, w: 4, h: 3 },
  },
  {
    id: 'video-4',
    name: 'Lab Cam',
    url: 'https://www.youtube.com/watch?v=1_XLpEKtW8Y',
    enabled: true,
    defaultLayout: { x: 0, y: 3, w: 4, h: 3 },
  },
  {
    id: 'video-6',
    name: 'Sentinel Cam',
    url: 'https://www.youtube.com/watch?v=IQV0DlS1Ew0',
    enabled: true,
    defaultLayout: { x: 4, y: 3, w: 4, h: 3 },
  },
  {
    id: 'video-7',
    name: 'Nerdle Cam',
    url: 'https://www.youtube.com/watch?v=B89oRmywnJo',
    enabled: true,
    defaultLayout: { x: 8, y: 3, w: 4, h: 3 },
  },
  {
    id: 'video-12',
    name: 'Rover 3 Cam',
    url: 'https://www.youtube.com/watch?v=IeDnWM9ZW_E',
    enabled: true,
    defaultLayout: { x: 0, y: 6, w: 4, h: 2 },
  },
  {
    id: 'video-10',
    name: 'Rocket Ranch Cam',
    url: 'https://www.youtube.com/watch?v=qw3uaLRrYNY',
    enabled: true,
    defaultLayout: { x: 4, y: 6, w: 4, h: 2 },
  },
  {
    id: 'video-5',
    name: 'Multiplex Cam',
    url: 'https://www.youtube.com/watch?v=gef6Hf6l2O4',
    enabled: false,
  },
  {
    id: 'video-8',
    name: 'Gator Cam',
    url: 'https://www.youtube.com/watch?v=tqO3cQELieE',
    enabled: false,
  },
  {
    id: 'video-9',
    name: 'Cape Cam',
    url: 'https://www.youtube.com/watch?v=XTNRGKHiZNg',
    enabled: false,
  },
  {
    id: 'video-11',
    name: 'Sapphire Cam',
    url: 'https://www.youtube.com/watch?v=WLyUCY2lh0M',
    enabled: false,
  },
];

let grid = null;
let videos = [];
let presets = [];

// Default settings
let settings = {
  showClock: true,
  use24Hour: true,
};

// Extract YouTube video ID from URL
function getYouTubeId(url) {
  const regExp =
    /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|live\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
}

// Get default layout coordinates/size for a default video
function getDefaultLayout(videoId) {
  const defaultVideo = DEFAULT_VIDEOS.find((v) => v.id === videoId);
  return defaultVideo ? defaultVideo.defaultLayout || null : null;
}

// Migrate preset references when a custom video is promoted to a default video
function migratePresetVideoId(oldId, newId) {
  const savedPresets = localStorage.getItem('argent-presets');
  if (!savedPresets) return;

  const parsedPresets = JSON.parse(savedPresets);
  let presetsUpdated = false;

  parsedPresets.forEach((preset) => {
    if (Array.isArray(preset.enabledVideos)) {
      const mapped = preset.enabledVideos.map((id) => {
        if (id === oldId) {
          presetsUpdated = true;
          return newId;
        }
        return id;
      });
      preset.enabledVideos = [...new Set(mapped)];
    }
    if (Array.isArray(preset.layout)) {
      preset.layout.forEach((item) => {
        if (item.videoId === oldId) {
          item.videoId = newId;
          presetsUpdated = true;
        }
      });
    }
  });

  if (presetsUpdated) {
    localStorage.setItem('argent-presets', JSON.stringify(parsedPresets));
  }
}

// Load videos from localStorage or use defaults
function loadVideos() {
  const saved = localStorage.getItem('argent-videos');
  if (saved) {
    videos = JSON.parse(saved);
    let updated = false;

    // Sync updated default URLs for existing default videos
    videos.forEach((video) => {
      const defaultVideo = DEFAULT_VIDEOS.find((v) => v.id === video.id);
      if (defaultVideo && video.url !== defaultVideo.url) {
        video.url = defaultVideo.url;
        updated = true;
      }
    });

    // Merge any custom videos whose YouTube ID matches a default video,
    // and add any missing default videos.
    const defaultIds = new Set(DEFAULT_VIDEOS.map((v) => v.id));
    DEFAULT_VIDEOS.forEach((defaultVideo) => {
      const defaultYtId = getYouTubeId(defaultVideo.url);
      const matchingCustoms = videos.filter(
        (v) =>
          !defaultIds.has(v.id) &&
          getYouTubeId(v.url) === defaultYtId,
      );
      const existingDefault = videos.find((v) => v.id === defaultVideo.id);

      if (matchingCustoms.length > 0) {
        const anyCustomEnabled = matchingCustoms.some((c) => c.enabled);
        if (existingDefault) {
          if (anyCustomEnabled && !existingDefault.enabled) {
            existingDefault.enabled = true;
          }
        } else {
          videos.push({
            id: defaultVideo.id,
            name: defaultVideo.name,
            url: defaultVideo.url,
            enabled: anyCustomEnabled,
          });
        }

        const customIdsToRemove = new Set(matchingCustoms.map((c) => c.id));
        matchingCustoms.forEach((c) => {
          migratePresetVideoId(c.id, defaultVideo.id);
        });
        videos = videos.filter((v) => !customIdsToRemove.has(v.id));
        updated = true;
      } else if (!existingDefault) {
        videos.push({
          id: defaultVideo.id,
          name: defaultVideo.name,
          url: defaultVideo.url,
          enabled: defaultVideo.enabled,
        });
        updated = true;
      }
    });

    // Keep default videos in DEFAULT_VIDEOS order while preserving custom videos
    const orderedDefaults = DEFAULT_VIDEOS.map((d) =>
      videos.find((v) => v.id === d.id),
    ).filter(Boolean);
    const customVideos = videos.filter((v) => !defaultIds.has(v.id));
    const reordered = [...orderedDefaults, ...customVideos];
    if (reordered.some((v, i) => videos[i]?.id !== v.id)) {
      videos = reordered;
      updated = true;
    }

    if (updated) {
      saveVideos();
      console.log('🔄 Synced default videos in localStorage');
    }
    console.log(`✅ Loaded ${videos.length} video(s) from localStorage`);
  } else {
    videos = DEFAULT_VIDEOS.map(({ id, name, url, enabled }) => ({
      id,
      name,
      url,
      enabled,
    }));
    saveVideos();
    console.log('📦 Initialized with default videos');
  }
}

// Save videos to localStorage
function saveVideos() {
  localStorage.setItem('argent-videos', JSON.stringify(videos));
  console.log(`💾 Saved ${videos.length} video(s) to localStorage`);
}

// Load presets from localStorage
function loadPresets() {
  const saved = localStorage.getItem('argent-presets');
  if (saved) {
    presets = JSON.parse(saved);
    console.log(`✅ Loaded ${presets.length} preset(s) from localStorage`);
  } else {
    presets = [];
    console.log('📦 No presets found, starting fresh');
  }
}

// Save presets to localStorage
function savePresets() {
  localStorage.setItem('argent-presets', JSON.stringify(presets));
  console.log(`💾 Saved ${presets.length} preset(s) to localStorage`);
}

// Load settings from localStorage
function loadSettings() {
  const saved = localStorage.getItem('argent-settings');
  if (saved) {
    settings = { ...settings, ...JSON.parse(saved) };
    console.log('✅ Loaded settings from localStorage');
  } else {
    console.log('📦 Using default settings');
  }
}

// Save settings to localStorage
function saveSettings() {
  localStorage.setItem('argent-settings', JSON.stringify(settings));
  console.log('💾 Saved settings to localStorage');
}

// Save current layout as a preset
function saveLayoutPreset(name) {
  if (!grid) {
    console.error('Grid not initialized');
    return false;
  }

  // Get current grid items and their layout data
  const items = grid.getGridItems();
  const layout = Array.from(items).map((item) => {
    // GridStack stores node data in the element itself
    const gsX = parseInt(item.getAttribute('gs-x')) || 0;
    const gsY = parseInt(item.getAttribute('gs-y')) || 0;
    const gsW = parseInt(item.getAttribute('gs-w')) || 4;
    const gsH = parseInt(item.getAttribute('gs-h')) || 1;

    return {
      videoId: item.getAttribute('data-video-id'),
      x: gsX,
      y: gsY,
      w: gsW,
      h: gsH,
    };
  });

  const preset = {
    id: 'preset-' + Date.now(),
    name: name,
    layout: layout,
    enabledVideos: videos.filter((v) => v.enabled).map((v) => v.id),
    timestamp: new Date().toISOString(),
  };

  presets.push(preset);
  savePresets();
  console.log(`Saved layout preset: "${name}"`);
  return true;
}

// Load a preset layout
function loadLayoutPreset(presetId) {
  const preset = presets.find((p) => p.id === presetId);
  if (!preset || !grid) {
    console.error('Preset not found or grid not initialized');
    return false;
  }

  console.log(`Loading layout preset: "${preset.name}"`);

  try {
    // First, update which videos are enabled
    videos.forEach((video) => {
      video.enabled = preset.enabledVideos.includes(video.id);
    });
    saveVideos();
    renderVideoList();

    // Clear the grid
    grid.removeAll();

    // Add videos in the saved positions
    preset.layout.forEach((layoutItem) => {
      const video = videos.find((v) => v.id === layoutItem.videoId);
      if (video && video.enabled) {
        const videoHTML = createVideoItem(video);
        if (videoHTML) {
          const tempDiv = document.createElement('div');
          tempDiv.innerHTML = videoHTML.trim();
          const newItem = tempDiv.firstChild;

          // Add with specific position and size
          grid.addWidget(newItem, {
            x: layoutItem.x,
            y: layoutItem.y,
            w: layoutItem.w,
            h: layoutItem.h,
          });
        }
      }
    });

    console.log('✅ Preset loaded successfully:', preset.name);

    // Auto-close the video manager
    const manager = document.getElementById('videoManager');
    if (manager) {
      manager.classList.remove('open');
    }

    return true;
  } catch (error) {
    console.error('Error loading preset:', error);
    alert('Error loading preset: ' + error.message);
    return false;
  }
}

// Delete a preset
function deletePreset(presetId) {
  if (confirm('Are you sure you want to delete this preset?')) {
    presets = presets.filter((p) => p.id !== presetId);
    savePresets();
    renderPresetList();
  }
}

// Create video grid item HTML
function createVideoItem(video, useDefaultLayout = false) {
  const videoId = getYouTubeId(video.url);
  if (!videoId) return null;

  const layout = useDefaultLayout ? getDefaultLayout(video.id) : null;
  const gsAttrs = layout
    ? `gs-x="${layout.x}" gs-y="${layout.y}" gs-w="${layout.w}" gs-h="${layout.h}"`
    : 'gs-w="4" gs-h="2"';

  return `
    <div class="grid-stack-item" data-video-id="${video.id}" ${gsAttrs}>
      <div class="grid-stack-item-content">
        <div class="video-wrapper">
          <div class="video-title">
            <span class="video-title-text">${video.name}</span>
            <button class="video-close-btn" onclick="closeVideo('${video.id}', event)" title="Close video">×</button>
          </div>
          <div class="video-embed">
            <iframe
              src="https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&modestbranding=1"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowfullscreen
            ></iframe>
          </div>
        </div>
      </div>
    </div>
  `;
}

// Initialize or refresh the grid
function initializeGrid() {
  const gridContainer = document.querySelector('.grid-stack');
  const emptyState = document.getElementById('emptyState');

  // Add enabled videos to grid
  const enabledVideos = videos.filter((v) => v.enabled);

  // Show/hide empty state
  if (enabledVideos.length === 0) {
    emptyState.classList.add('show');
    if (grid) {
      grid.removeAll();
    }
    console.log('No videos selected - showing empty state');
    return;
  } else {
    emptyState.classList.remove('show');
  }

  // Initialize GridStack if not already initialized
  if (!grid) {
    const positionedVideos = enabledVideos
      .filter((v) => getDefaultLayout(v.id))
      .sort((a, b) => {
        const la = getDefaultLayout(a.id);
        const lb = getDefaultLayout(b.id);
        return la.y - lb.y || la.x - lb.x;
      });
    const unpositionedVideos = enabledVideos.filter(
      (v) => !getDefaultLayout(v.id),
    );
    const gridHTML = [...positionedVideos, ...unpositionedVideos]
      .map((v) => createVideoItem(v, true))
      .filter(Boolean)
      .join('');
    gridContainer.innerHTML = gridHTML;

    grid = GridStack.init({
      cellHeight: 150,
      margin: 0,
      column: 12,
      float: false,
      animate: true,
      disableOneColumnMode: true,
      resizable: {
        handles: 'e, se, s, sw, w',
      },
      draggable: {
        handle: '.video-title',
        appendTo: 'body',
        scroll: false,
      },
    });

    // No need for 24-column class
    gridContainer.classList.remove('grid-stack-24');
  } else {
    // Grid already exists, update items
    // Get current items in the grid
    const currentItems = grid.getGridItems();
    const currentVideoIds = Array.from(currentItems).map((item) =>
      item.getAttribute('data-video-id'),
    );

    const enabledVideoIds = enabledVideos.map((v) => v.id);

    // Remove items that should no longer be visible
    currentItems.forEach((item) => {
      const videoId = item.getAttribute('data-video-id');
      if (!enabledVideoIds.includes(videoId)) {
        grid.removeWidget(item);
      }
    });

    // Add new items that should be visible
    enabledVideos.forEach((video) => {
      if (!currentVideoIds.includes(video.id)) {
        const videoHTML = createVideoItem(video);
        if (videoHTML) {
          const tempDiv = document.createElement('div');
          tempDiv.innerHTML = videoHTML.trim();
          const newItem = tempDiv.firstChild;
          grid.addWidget(newItem);
        }
      }
    });
  }

  console.log('GridStack initialized with', enabledVideos.length, 'videos');
}

// Render preset list in manager
function renderPresetList() {
  const presetList = document.getElementById('presetList');
  if (!presetList) {
    console.error('presetList element not found!');
    return;
  }

  if (presets.length === 0) {
    presetList.innerHTML =
      '<p style="color: #666; font-size: 12px; text-align: center; margin: 10px 0;">No saved presets yet</p>';
    return;
  }

  presetList.innerHTML = presets
    .map((preset) => {
      const date = new Date(preset.timestamp).toLocaleString();
      return `
      <div class="preset-item">
        <div class="preset-info">
          <div class="preset-name">${preset.name}</div>
          <div class="preset-date">${date}</div>
        </div>
        <div class="preset-actions">
          <button class="load-btn" onclick="loadLayoutPreset('${preset.id}')">Load</button>
          <button class="delete-btn" onclick="deletePreset('${preset.id}')">Delete</button>
        </div>
      </div>
    `;
    })
    .join('');
}

// Render video list in manager
function renderVideoList() {
  const videoList = document.getElementById('videoList');
  videoList.innerHTML = videos
    .map(
      (video) => `
    <div class="video-item">
      <input type="checkbox" id="${video.id}" ${video.enabled ? 'checked' : ''}
             onchange="toggleVideo('${video.id}')">
      <label for="${video.id}">${video.name}</label>
      ${!DEFAULT_VIDEOS.find((v) => v.id === video.id)
          ? `<button class="delete-btn" onclick="deleteVideo('${video.id}')">Delete</button>`
          : ''
        }
    </div>
  `,
    )
    .join('');
}

// Toggle video enabled/disabled
function toggleVideo(videoId) {
  const video = videos.find((v) => v.id === videoId);
  if (video) {
    video.enabled = !video.enabled;
    saveVideos();
    initializeGrid();
  }
}

// Close video from the X button
function closeVideo(videoId, event) {
  if (event) {
    event.stopPropagation(); // Prevent drag from triggering
  }
  const video = videos.find((v) => v.id === videoId);
  if (video) {
    video.enabled = false;
    saveVideos();
    renderVideoList(); // Update checkboxes in manager
    initializeGrid(); // Remove from grid
  }
}

// Delete custom video
function deleteVideo(videoId) {
  videos = videos.filter((v) => v.id !== videoId);
  saveVideos();
  renderVideoList();
  initializeGrid();
}

// Add new video
function addVideo(name, url) {
  const videoId = getYouTubeId(url);
  if (!videoId) {
    console.error('Invalid YouTube URL:', url);
    return false;
  }

  const newVideo = {
    id: 'custom-' + Date.now(),
    name: name,
    url: url,
    enabled: true,
  };

  videos.push(newVideo);
  saveVideos();
  renderVideoList();
  initializeGrid();
  return true;
}

// Set up staggered auto-refresh to prevent Chromium OOM crashes
function setupAutoRefresh() {
  const REFRESH_INTERVAL = 2 * 60 * 60 * 1000; // 2 hours
  const STAGGER_DELAY = 5000; // 5 seconds

  setInterval(() => {
    console.log('🔄 Initiating scheduled auto-refresh of videos to free memory...');
    const iframes = document.querySelectorAll('.video-embed iframe');
    
    iframes.forEach((iframe, index) => {
      setTimeout(() => {
        console.log(`Refreshing video ${index + 1}/${iframes.length}...`);
        const currentSrc = iframe.src;
        // Temporarily clear src to force garbage collection
        iframe.src = 'about:blank';
        setTimeout(() => {
          iframe.src = currentSrc;
        }, 100);
      }, index * STAGGER_DELAY);
    });
  }, REFRESH_INTERVAL);
}

// Make functions globally available
window.toggleVideo = toggleVideo;
window.closeVideo = closeVideo;
window.deleteVideo = deleteVideo;
window.loadLayoutPreset = loadLayoutPreset;
window.deletePreset = deletePreset;

// Initialize on page load
document.addEventListener('DOMContentLoaded', function () {
  console.log('🚀 Argent Monitor initializing...');
  console.log('📍 Current URL:', window.location.href);

  loadVideos();
  loadPresets();
  loadSettings();
  initializeGrid();
  renderVideoList();
  renderPresetList();

  // Initialize clock
  const showClockCheckbox = document.getElementById('showClock');
  const use24HourCheckbox = document.getElementById('use24Hour');

  if (showClockCheckbox) {
    showClockCheckbox.checked = settings.showClock;
  }
  if (use24HourCheckbox) {
    use24HourCheckbox.checked = settings.use24Hour;
  }

  // Initialize clock from clock module
  initializeClock(settings);

  // Load and display version from server
  fetch('/api/version')
    .then((response) => response.json())
    .then((data) => {
      const versionElement = document.querySelector('.toolbar-version');
      if (versionElement && data.version) {
        versionElement.textContent = `v${data.version}`;
      }
    })
    .catch((err) => {
      console.warn('Could not load version:', err);
    });

  console.log('✨ Initialization complete');
  console.log('💡 Tip: Your videos and presets are saved to localStorage');
  console.log('💡 They will persist across normal refreshes (F5)');
  console.log(
    '⚠️  Hard refresh (Ctrl+Shift+R) may clear localStorage in some browsers',
  );

  // Start the background refresher
  setupAutoRefresh();

  // Toggle manager visibility
  const toggleBtn = document.getElementById('toggleManager');
  const manager = document.getElementById('videoManager');
  const closeBtn = document.getElementById('closeManager');

  toggleBtn.addEventListener('click', () => {
    manager.classList.toggle('open');
  });

  closeBtn.addEventListener('click', () => {
    manager.classList.remove('open');
  });

  // Add video form
  const addForm = document.getElementById('addVideoForm');
  addForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('videoName').value.trim();
    const url = document.getElementById('videoUrl').value.trim();

    if (addVideo(name, url)) {
      addForm.reset();
    }
  });

  // Save layout preset form
  const savePresetForm = document.getElementById('savePresetForm');
  if (savePresetForm) {
    savePresetForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('presetName').value.trim();

      if (name && saveLayoutPreset(name)) {
        renderPresetList();
        savePresetForm.reset();
      }
    });
  }

  // Settings event listeners
  if (showClockCheckbox) {
    showClockCheckbox.addEventListener('change', (e) => {
      toggleClock(e.target.checked, saveSettings);
    });
  }

  if (use24HourCheckbox) {
    use24HourCheckbox.addEventListener('change', (e) => {
      toggle24Hour(e.target.checked, saveSettings);
    });
  }

  // Click clock to toggle format
  const clockElement = document.getElementById('toolbarClock');
  if (clockElement) {
    clockElement.addEventListener('click', () => {
      toggle24Hour(!settings.use24Hour, saveSettings);
      // Update checkbox to match
      if (use24HourCheckbox) {
        use24HourCheckbox.checked = settings.use24Hour;
      }
    });
  }

  // Close manager when clicking outside
  document.addEventListener('click', (e) => {
    if (
      !manager.contains(e.target) &&
      !toggleBtn.contains(e.target) &&
      manager.classList.contains('open')
    ) {
      manager.classList.remove('open');
    }
  });

  // Close manager when pressing Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && manager.classList.contains('open')) {
      manager.classList.remove('open');
    }
  });
});
