/**
 * Updated handleAIGeneration with full AI integration
 */
async function handleAIGeneration() {
    const aiData = getAIPromptData();
    const jsonPrompt = generateJSONPrompt();

    if (!aiData || !jsonPrompt) {
        alert('Lütfen önce fotoğraf yükleyin ve cinsiyetinizi seçin');
        return;
    }

    // Show loading UI on the bottom button
    const generateBtn = document.getElementById('continue-btn');
    if (!generateBtn) {
        console.error('Continue button not found');
        return;
    }

    const originalBtnText = generateBtn.textContent;
    generateBtn.disabled = true;
    generateBtn.textContent = '⏳ Hazırlanıyor...';
    generateBtn.style.opacity = '0.7';

    try {
        // Prepare payload
        generateBtn.textContent = '📸 Görsel yakalanıyor...';
        const payload = await prepareAIPayload();

        // Call API
        generateBtn.textContent = '🤖 AI işliyor (30-40 sn)...';
        const result = await callAIGenerationAPI(payload);

        // Show result
        showGenerationResult(result);

        console.log('=== AI GENERATION COMPLETE ===');
        console.log('Result:', result);

    } catch (error) {
        console.error('AI Generation Error:', error);
        alert('AI görsel üretimi sırasında bir hata oluştu:\n' + error.message);
    } finally {
        generateBtn.disabled = false;
        generateBtn.textContent = originalBtnText;
        generateBtn.style.opacity = '1';
    }
}

/**
 * Show generation result in UI
 */
function showGenerationResult(result) {
    const container = document.getElementById('ai-result-container');
    if (!container) return;

    container.innerHTML = `
        <div class="ai-result-content">
            <h2>🎨 AI Görsel Üretildi!</h2>
            <img src="${result.imageUrl}" alt="Generated Image" class="ai-result-image">
            <div class="ai-result-info">
                <h3 class="prompt-toggle" onclick="this.nextElementSibling.classList.toggle('expanded')">
                    📋 Kullanılan Prompt <span class="toggle-icon">▼</span>
                </h3>
                <p class="ai-result-prompt">${result.optimizedPrompt}</p>
            </div>
            <div class="ai-result-actions">
                <a href="${result.imageUrl}" download="koklab-ai-result.png" class="btn-download">
                    💾 İndir
                </a>
                <button onclick="goToStage(1)" class="btn-restart">
                    🔄 Başa Dön
                </button>
            </div>
        </div>
    `;

    // Activate Stage 6 correctly
    const stage6Step = document.querySelector('.stage-step[data-stage="6"]');
    if (stage6Step) {
        stage6Step.classList.remove('disabled');
        stage6Step.title = "Sonuç";
    }

    // Use global navigation to switch to stage 6
    if (window.goToStage) {
        window.goToStage(6);
    }
}

// Export to window to override placeholder in script.js
window.handleAIGeneration = handleAIGeneration;
