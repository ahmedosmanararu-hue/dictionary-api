// Dictionary App - Complete JavaScript Implementation
// Using Free Dictionary API: https://api.dictionaryapi.dev/api/v2/entries/en/

// DOM Elements
const searchForm = document.getElementById('searchForm');
const wordInput = document.getElementById('wordInput');
const loadingIndicator = document.getElementById('loadingIndicator');
const errorMessage = document.getElementById('errorMessage');
const resultsSection = document.getElementById('resultsSection');
const wordTitle = document.getElementById('wordTitle');
const pronunciationSpan = document.getElementById('pronunciation');
const audioPlayBtn = document.getElementById('audioPlayBtn');
const audioPlayer = document.getElementById('audioPlayer');
const definitionsList = document.getElementById('definitionsList');
const synonymsList = document.getElementById('synonymsList');
const recentSearchesDiv = document.getElementById('recentSearches');
const clearRecentBtn = document.getElementById('clearRecentBtn');

// Store current audio URL
let currentAudioUrl = null;

// Recent searches array
let recentSearches = [];

// Load recent searches from localStorage
function loadRecentSearches() {
    const saved = localStorage.getItem('dictionaryRecentSearches');
    if (saved) {
        recentSearches = JSON.parse(saved);
        displayRecentSearches();
    }
}

// Save recent searches to localStorage
function saveRecentSearches() {
    localStorage.setItem('dictionaryRecentSearches', JSON.stringify(recentSearches));
}

// Add word to recent searches
function addToRecentSearches(word) {
    // Remove if already exists
    recentSearches = recentSearches.filter(w => w !== word);
    // Add to beginning
    recentSearches.unshift(word);
    // Keep only last 10
    recentSearches = recentSearches.slice(0, 10);
    saveRecentSearches();
    displayRecentSearches();
}

// Display recent searches
function displayRecentSearches() {
    if (recentSearches.length === 0) {
        recentSearchesDiv.innerHTML = '<p class="placeholder">No recent searches</p>';
        clearRecentBtn.classList.add('hidden');
        return;
    }
    
    clearRecentBtn.classList.remove('hidden');
    recentSearchesDiv.innerHTML = '';
    recentSearches.forEach(word => {
        const wordTag = document.createElement('span');
        wordTag.className = 'recent-word';
        wordTag.textContent = word;
        wordTag.addEventListener('click', () => {
            wordInput.value = word;
            searchWord(word);
        });
        recentSearchesDiv.appendChild(wordTag);
    });
}

// Clear recent searches
function clearRecentSearches() {
    recentSearches = [];
    saveRecentSearches();
    displayRecentSearches();
}

// Show/hide loading
function showLoading() {
    loadingIndicator.classList.remove('hidden');
    resultsSection.classList.add('hidden');
    errorMessage.classList.add('hidden');
}

function hideLoading() {
    loadingIndicator.classList.add('hidden');
}

// Show error message
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.remove('hidden');
    resultsSection.classList.add('hidden');
}

// Hide error
function hideError() {
    errorMessage.classList.add('hidden');
}

// Fetch data from API
async function fetchWordData(word) {
    const apiUrl = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`;
    
    try {
        const response = await fetch(apiUrl);
        
        if (!response.ok) {
            if (response.status === 404) {
                throw new Error(`"${word}" not found. Please check spelling or try another word.`);
            }
            throw new Error(`API error: ${response.status}`);
        }
        
        const data = await response.json();
        return data;
        
    } catch (error) {
        console.error('Fetch error:', error);
        throw error;
    }
}

// Parse and display definitions
function displayDefinitions(meanings) {
    if (!meanings || meanings.length === 0) {
        definitionsList.innerHTML = '<p class="placeholder">No definitions available</p>';
        return;
    }
    
    definitionsList.innerHTML = '';
    
    meanings.forEach(meaning => {
        const partOfSpeech = meaning.partOfSpeech || 'Unknown';
        const definitions = meaning.definitions || [];
        
        definitions.forEach((def, index) => {
            const definitionItem = document.createElement('div');
            definitionItem.className = 'definition-item';
            
            const definitionText = def.definition || 'No definition available';
            const exampleText = def.example || '';
            
            definitionItem.innerHTML = `
                <div class="definition-part">${partOfSpeech} ${index + 1}</div>
                <div class="definition-text">${escapeHtml(definitionText)}</div>
                ${exampleText ? `<div class="definition-example">💡 "${escapeHtml(exampleText)}"</div>` : ''}
            `;
            
            definitionsList.appendChild(definitionItem);
        });
    });
}

// Parse and display synonyms
function displaySynonyms(meanings) {
    // Collect all synonyms from all meanings
    let allSynonyms = [];
    
    if (meanings && meanings.length > 0) {
        meanings.forEach(meaning => {
            const definitions = meaning.definitions || [];
            definitions.forEach(def => {
                if (def.synonyms && def.synonyms.length > 0) {
                    allSynonyms = [...allSynonyms, ...def.synonyms];
                }
            });
        });
    }
    
    // Remove duplicates
    allSynonyms = [...new Set(allSynonyms)];
    
    if (allSynonyms.length === 0) {
        synonymsList.innerHTML = '<p class="placeholder">No synonyms available for this word</p>';
        return;
    }
    
    synonymsList.innerHTML = '';
    allSynonyms.slice(0, 20).forEach(synonym => {
        const synonymTag = document.createElement('span');
        synonymTag.className = 'synonym-tag';
        synonymTag.textContent = synonym;
        synonymTag.addEventListener('click', () => {
            wordInput.value = synonym;
            searchWord(synonym);
        });
        synonymsList.appendChild(synonymTag);
    });
}

// Extract pronunciation and audio URL
function extractPronunciationAndAudio(data) {
    let phoneticText = '';
    let audioUrl = null;
    
    if (data[0] && data[0].phonetics) {
        const phonetics = data[0].phonetics;
        
        // Find first phonetic text
        const textPhonetic = phonetics.find(p => p.text);
        if (textPhonetic) {
            phoneticText = textPhonetic.text;
        }
        
        // Find first audio URL
        const audioPhonetic = phonetics.find(p => p.audio && p.audio !== '');
        if (audioPhonetic) {
            audioUrl = audioPhonetic.audio;
        }
    }
    
    return { phoneticText, audioUrl };
}

// Setup audio playback
function setupAudioPlayback(audioUrl) {
    currentAudioUrl = audioUrl;
    
    if (audioUrl) {
        audioPlayer.src = audioUrl;
        audioPlayBtn.disabled = false;
        audioPlayBtn.classList.remove('disabled');
        
        // Remove old event listeners and add new one
        audioPlayBtn.replaceWith(audioPlayBtn.cloneNode(true));
        const newAudioBtn = document.getElementById('audioPlayBtn');
        newAudioBtn.addEventListener('click', () => {
            audioPlayer.play().catch(err => {
                console.error('Audio playback failed:', err);
                showError('Unable to play pronunciation audio');
            });
        });
    } else {
        audioPlayBtn.disabled = true;
    }
}

// Escape HTML to prevent XSS
function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// Main function to search for a word
async function searchWord(word) {
    // Trim and validate input
    const trimmedWord = word.trim().toLowerCase();
    
    if (!trimmedWord) {
        showError('Please enter a word to search.');
        return;
    }
    
    // Reset UI
    hideError();
    showLoading();
    resultsSection.classList.add('hidden');
    
    try {
        // Fetch data from API
        const data = await fetchWordData(trimmedWord);
        
        if (!data || data.length === 0) {
            throw new Error('No data received from API');
        }
        
        const wordData = data[0];
        const wordName = wordData.word || trimmedWord;
        const meanings = wordData.meanings || [];
        
        // Extract pronunciation and audio
        const { phoneticText, audioUrl } = extractPronunciationAndAudio(data);
        
        // Update word title
        wordTitle.textContent = wordName.charAt(0).toUpperCase() + wordName.slice(1);
        pronunciationSpan.textContent = phoneticText || 'Pronunciation not available';
        
        // Setup audio
        setupAudioPlayback(audioUrl);
        
        // Display definitions
        displayDefinitions(meanings);
        
        // Display synonyms
        displaySynonyms(meanings);
        
        // Show results section
        resultsSection.classList.remove('hidden');
        
        // Add to recent searches
        addToRecentSearches(wordName);
        
        // Scroll to results
        resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        
    } catch (error) {
        console.error('Search error:', error);
        showError(error.message || 'Failed to fetch word data. Please try again.');
        resultsSection.classList.add('hidden');
    } finally {
        hideLoading();
    }
}

// Handle form submission
function handleSubmit(event) {
    event.preventDefault();
    const word = wordInput.value;
    searchWord(word);
}

// Event listeners
searchForm.addEventListener('submit', handleSubmit);
clearRecentBtn.addEventListener('click', clearRecentSearches);

// Allow Enter key to submit (already handled by form)
wordInput.addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
        event.preventDefault();
        searchWord(wordInput.value);
    }
});

// Load recent searches on page load
loadRecentSearches();

// Focus on input on page load
wordInput.focus();

// Console log for testing
console.log('Dictionary App initialized. Search for a word to begin!');