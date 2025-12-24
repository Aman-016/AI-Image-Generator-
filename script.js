let currentImageUrl = '';
let currentPrompt = '';
let currentImageId = null;
let currentImages = [];
let gallery = [];
let history = [];

// Load data on page load
window.addEventListener('DOMContentLoaded', function() {
    loadGallery();
    loadHistory();
    updateGalleryDisplay();
    updateHistoryDisplay();
});

// Page Navigation
function showPage(pageName) {
    const pages = document.querySelectorAll('.page');
    const links = document.querySelectorAll('.nav-link');
    
    pages.forEach(page => page.classList.remove('active'));
    links.forEach(link => link.classList.remove('active'));
    
    document.getElementById(pageName + '-page').classList.add('active');
    event.target.classList.add('active');
    
    if (pageName === 'gallery') {
        updateGalleryDisplay();
    } else if (pageName === 'history') {
        updateHistoryDisplay();
    }
}

// Prompt Suggestions
function usePrompt(prompt) {
    document.getElementById('prompt').value = prompt;
}

// Toggle Advanced Options
function toggleAdvanced() {
    const content = document.getElementById('advanced-content');
    const icon = document.getElementById('toggle-icon');
    
    if (content.classList.contains('active')) {
        content.classList.remove('active');
        icon.textContent = '▼';
    } else {
        content.classList.add('active');
        icon.textContent = '▲';
    }
}

// Update Batch Label
function updateBatchLabel() {
    const count = document.getElementById('batch-count').value;
    document.getElementById('batch-label').textContent = `${count} image${count > 1 ? 's' : ''}`;
}

// Build Enhanced Prompt
function buildEnhancedPrompt() {
    let prompt = document.getElementById('prompt').value.trim();
    const style = document.getElementById('style').value;
    const mood = document.getElementById('mood').value;
    const quality = document.getElementById('quality').value;
    const negative = document.getElementById('negative-prompt').value.trim();
    
    // Add style, mood, quality to prompt
    if (style) prompt += `, ${style}`;
    if (mood) prompt += `, ${mood}`;
    if (quality) prompt += `, ${quality}`;
    
    return { prompt, negative };
}

// Generate Image
async function generateImage() {
    const basePrompt = document.getElementById('prompt').value.trim();
    const size = document.getElementById('size').value;
    const batchCount = parseInt(document.getElementById('batch-count').value);
    const loading = document.querySelector('.loading');
    const resultSection = document.querySelector('.result-section');
    const errorDiv = document.querySelector('.error');
    const generateBtn = document.querySelector('.generate-btn');

    errorDiv.classList.remove('active');
    resultSection.classList.remove('active');

    if (!basePrompt) {
        showError('Please enter a description for your image.');
        return;
    }

    // Save to history
    addToHistory(basePrompt);

    loading.classList.add('active');
    generateBtn.disabled = true;
    currentImages = [];

    try {
        const { prompt } = buildEnhancedPrompt();
        currentPrompt = basePrompt;

        // Generate multiple images
        for (let i = 0; i < batchCount; i++) {
            document.getElementById('progress-text').textContent = `(${i + 1}/${batchCount})`;
            
            const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${size.split('x')[0]}&height=${size.split('x')[1]}&nologo=true&seed=${Date.now() + i}`;
            
            await new Promise((resolve, reject) => {
                const img = new Image();
                img.onload = function() {
                    currentImages.push({
                        url: imageUrl,
                        prompt: basePrompt
                    });
                    resolve();
                };
                img.onerror = reject;
                img.src = imageUrl;
            });
        }

        displayResults();
        loading.classList.remove('active');
        resultSection.classList.add('active');
        generateBtn.disabled = false;

    } catch (error) {
        loading.classList.remove('active');
        generateBtn.disabled = false;
        showError('Failed to generate image. Please try again.');
        console.error('Error:', error);
    }
}

// Display Results
function displayResults() {
    const resultsGrid = document.getElementById('results-grid');
    resultsGrid.innerHTML = '';

    currentImages.forEach((imageData, index) => {
        const resultItem = document.createElement('div');
        resultItem.className = 'result-item';
        
        resultItem.innerHTML = `
            <img src="${imageData.url}" alt="Generated image ${index + 1}">
            <div class="result-actions">
                <button class="result-btn download" onclick="downloadSingleImage(${index})">📥</button>
                <button class="result-btn save" onclick="saveSingleImage(${index})">💾</button>
            </div>
        `;
        
        resultsGrid.appendChild(resultItem);
    });

    // Show batch actions only if multiple images
    const batchActions = document.getElementById('batch-actions');
    if (currentImages.length > 1) {
        batchActions.style.display = 'grid';
    } else {
        batchActions.style.display = 'none';
    }
}

// Download Single Image
async function downloadSingleImage(index) {
    try {
        const imageUrl = currentImages[index].url;
        const response = await fetch(imageUrl);
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ai-image-${Date.now()}-${index + 1}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    } catch (error) {
        showError('Failed to download image.');
        console.error('Download error:', error);
    }
}

// Save Single Image
function saveSingleImage(index) {
    const imageData = {
        id: Date.now() + index,
        url: currentImages[index].url,
        prompt: currentImages[index].prompt,
        date: new Date().toLocaleString()
    };

    gallery.push(imageData);
    saveGallery();
    
    showSuccess('Image saved to gallery!');
}

// Download All Images
async function downloadAllImages() {
    for (let i = 0; i < currentImages.length; i++) {
        await downloadSingleImage(i);
        await new Promise(resolve => setTimeout(resolve, 500)); // Delay between downloads
    }
}

// Save All to Gallery
function saveAllToGallery() {
    currentImages.forEach((imageData, index) => {
        const galleryItem = {
            id: Date.now() + index,
            url: imageData.url,
            prompt: imageData.prompt,
            date: new Date().toLocaleString()
        };
        gallery.push(galleryItem);
    });
    
    saveGallery();
    showSuccess(`${currentImages.length} image${currentImages.length > 1 ? 's' : ''} saved to gallery!`);
}

// Gallery Management
function loadGallery() {
    const stored = localStorage.getItem('aiImageGallery');
    if (stored) {
        gallery = JSON.parse(stored);
    }
}

function saveGallery() {
    localStorage.setItem('aiImageGallery', JSON.stringify(gallery));
}

function filterGallery() {
    const searchTerm = document.getElementById('search-gallery').value.toLowerCase();
    const items = document.querySelectorAll('.gallery-item');
    
    items.forEach(item => {
        const prompt = item.querySelector('.gallery-item-prompt').textContent.toLowerCase();
        if (prompt.includes(searchTerm)) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

function updateGalleryDisplay() {
    const galleryGrid = document.getElementById('gallery-grid');
    const galleryCount = document.querySelector('.gallery-count');
    const sortOrder = document.getElementById('sort-gallery').value;
    
    galleryCount.textContent = `${gallery.length} image${gallery.length !== 1 ? 's' : ''}`;
    
    if (gallery.length === 0) {
        galleryGrid.innerHTML = `
            <div class="empty-gallery">
                <p>📭 No images yet</p>
                <p class="empty-text">Generate and save images to see them here</p>
            </div>
        `;
        return;
    }
    
    galleryGrid.innerHTML = '';
    
    // Sort gallery
    let sortedGallery = [...gallery];
    if (sortOrder === 'newest') {
        sortedGallery.reverse();
    }
    
    sortedGallery.forEach(item => {
        const galleryItem = document.createElement('div');
        galleryItem.className = 'gallery-item';
        galleryItem.onclick = () => openModal(item);
        
        galleryItem.innerHTML = `
            <img src="${item.url}" alt="${item.prompt}">
            <div class="gallery-item-info">
                <div class="gallery-item-prompt">${item.prompt}</div>
            </div>
        `;
        
        galleryGrid.appendChild(galleryItem);
    });
}

function clearGallery() {
    if (gallery.length === 0) return;
    
    if (confirm('Are you sure you want to delete all images from the gallery?')) {
        gallery = [];
        saveGallery();
        updateGalleryDisplay();
    }
}

// History Management
function loadHistory() {
    const stored = localStorage.getItem('aiImageHistory');
    if (stored) {
        history = JSON.parse(stored);
    }
}

function saveHistory() {
    localStorage.setItem('aiImageHistory', JSON.stringify(history));
}

function addToHistory(prompt) {
    // Check if prompt already exists
    const exists = history.find(item => item.prompt === prompt);
    if (exists) {
        exists.date = new Date().toLocaleString();
        exists.count = (exists.count || 1) + 1;
    } else {
        history.push({
            id: Date.now(),
            prompt: prompt,
            date: new Date().toLocaleString(),
            count: 1
        });
    }
    saveHistory();
}

function updateHistoryDisplay() {
    const historyList = document.getElementById('history-list');
    const historyCount = document.querySelector('.history-count');
    
    historyCount.textContent = `${history.length} prompt${history.length !== 1 ? 's' : ''}`;
    
    if (history.length === 0) {
        historyList.innerHTML = `
            <div class="empty-history">
                <p>📝 No history yet</p>
                <p class="empty-text">Your generation history will appear here</p>
            </div>
        `;
        return;
    }
    
    historyList.innerHTML = '';
    
    // Show newest first
    const sortedHistory = [...history].reverse();
    
    sortedHistory.forEach(item => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        
        historyItem.innerHTML = `
            <div class="history-prompt">${item.prompt}</div>
            <div class="history-meta">
                <span class="history-date">
                    ${item.date}${item.count > 1 ? ` • Generated ${item.count} times` : ''}
                </span>
                <div class="history-actions">
                    <button class="history-btn regenerate" onclick="regenerateFromHistory(${item.id})">
                        🔄 Regenerate
                    </button>
                    <button class="history-btn delete" onclick="deleteHistory(${item.id})">
                        🗑️
                    </button>
                </div>
            </div>
        `;
        
        historyList.appendChild(historyItem);
    });
}

function regenerateFromHistory(id) {
    const item = history.find(h => h.id === id);
    if (item) {
        document.getElementById('prompt').value = item.prompt;
        showPage('generator');
        document.querySelector('.nav-link').classList.add('active');
        generateImage();
    }
}

function deleteHistory(id) {
    history = history.filter(item => item.id !== id);
    saveHistory();
    updateHistoryDisplay();
}

function clearHistory() {
    if (history.length === 0) return;
    
    if (confirm('Are you sure you want to clear all history?')) {
        history = [];
        saveHistory();
        updateHistoryDisplay();
    }
}

// Modal Functions
function openModal(imageData) {
    currentImageId = imageData.id;
    const modal = document.getElementById('image-modal');
    const modalImage = document.getElementById('modal-image');
    const modalPrompt = document.getElementById('modal-prompt');
    
    modalImage.src = imageData.url;
    modalPrompt.textContent = imageData.prompt;
    modal.classList.add('active');
    
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    const modal = document.getElementById('image-modal');
    modal.classList.remove('active');
    currentImageId = null;
    document.body.style.overflow = 'auto';
}

function downloadModalImage() {
    const modalImage = document.getElementById('modal-image');
    const link = document.createElement('a');
    link.href = modalImage.src;
    link.download = `ai-image-${currentImageId}.png`;
    link.click();
}

function regenerateFromModal() {
    const modalPrompt = document.getElementById('modal-prompt').textContent;
    document.getElementById('prompt').value = modalPrompt;
    closeModal();
    showPage('generator');
    document.querySelector('.nav-link').classList.add('active');
    generateImage();
}

function deleteModalImage() {
    if (confirm('Are you sure you want to delete this image?')) {
        gallery = gallery.filter(item => item.id !== currentImageId);
        saveGallery();
        updateGalleryDisplay();
        closeModal();
    }
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('image-modal');
    if (event.target === modal) {
        closeModal();
    }
}

// Show Success Message
function showSuccess(message) {
    const errorDiv = document.querySelector('.error');
    errorDiv.textContent = message;
    errorDiv.style.background = '#e8f5e9';
    errorDiv.style.color = '#2e7d32';
    errorDiv.style.borderLeft = '4px solid #4caf50';
    errorDiv.classList.add('active');
    
    setTimeout(() => {
        errorDiv.classList.remove('active');
        errorDiv.style.background = '#ffebee';
        errorDiv.style.color = '#c62828';
        errorDiv.style.borderLeft = '4px solid #c62828';
    }, 3000);
}

// Show Error Message
function showError(message) {
    const errorDiv = document.querySelector('.error');
    errorDiv.textContent = message;
    errorDiv.classList.add('active');
    
    setTimeout(() => {
        errorDiv.classList.remove('active');
    }, 5000);
}

// Keyboard shortcuts
document.getElementById('prompt').addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        generateImage();
    }
});

// Escape key to close modal
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        closeModal();
    }
});