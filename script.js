/**
 * KÖKLAB - Uyghur Home Design
 * Clean JavaScript - All Functions Global
 */

// === STATE ===
const appState = {
    currentStage: 1,
    activeTextures: {
        zemin: null,
        duvar: null,
        tavan: null,
        supa: null,
        kapi: null,
        sutun: null,
        pencere: null
    },
    activeDecorations: {
        hali: null,
        dutar: null,
        rawap: null,
        tembur: null,
        sofra: null,
        meyve: null,
        uploadedPhoto: null
    },
    theme: 'light',
    userGender: null, // For AI prompt generation
    timeOfDay: null, // For environment: 'morning', 'noon', 'evening', 'night'
    weather: null // For environment: 'sunny', 'cloudy', 'rainy', 'snowy'
};

// === CONSTANTS ===
const TEXTURE_LABELS = {
    zemin: '🟫 Zemin',
    duvar: '🏛️ Duvar',
    tavan: '🏘️ Tavan',
    supa: '📐 Süpa',
    kapi: '🚪 Kapı',
    sutun: '🪵 Sütun',
    pencere: '🪟 Pencere'
};

const DECORATION_LABELS = {
    hali: '🎨 Halı',
    dutar: '🎸 Dutar',
    rawap: '🎸 Rawap',
    tembur: '🎸 Tembur',
    sofra: '🍽️ Sofra',
    meyve: '🍎 Meyve'
};

const TIME_LABELS = {
    morning: '🌅 Sabah',
    noon: '☀️ Öğlen',
    evening: '🌆 Akşam',
    night: '🌙 Gece'
};

const WEATHER_LABELS = {
    sunny: '☀️ Güneşli',
    cloudy: '☁️ Bulutlu',
    rainy: '🌧️ Yağmurlu',
    snowy: '❄️ Karlı'
};

const TIME_DESCRIPTIONS = {
    morning: 'sabah ışığında',
    noon: 'öğlen güneşinde',
    evening: 'akşam ışığında',
    night: 'gece aydınlatmasında'
};

const WEATHER_DESCRIPTIONS = {
    sunny: 'güneşli havada',
    cloudy: 'bulutlu havada',
    rainy: 'yağmurlu bir günde',
    snowy: 'karlı bir günde'
};


// === STAGE NAVIGATION ===
function goToStage(stageNumber) {
    console.log('goToStage called:', stageNumber);

    // Hide all stages
    document.querySelectorAll('.stage-panel').forEach(panel => {
        panel.classList.remove('active');
    });

    // Show target stage
    const targetStage = document.querySelector(`#stage-${stageNumber}`);
    if (targetStage) {
        targetStage.classList.add('active');
    }

    // Update progress indicators
    document.querySelectorAll('.stage-step').forEach((step, index) => {
        step.classList.remove('active', 'completed');
        const stepNum = index + 1;
        if (stepNum === stageNumber) {
            step.classList.add('active');
        } else if (stepNum < stageNumber) {
            step.classList.add('completed');
        }
    });

    // Update state
    appState.currentStage = stageNumber;
    localStorage.setItem('koklab-stage', stageNumber);

    // Update navigation buttons
    updateNavigation(stageNumber);

    // Special handling for Stage 5 - update AI summary
    if (stageNumber === 5) {
        updateStage5Summary();
    }

    // Stage 6 special handling: Hide sketch, show only result
    const stageWrapper = document.querySelector('.stage-wrapper');
    const appContainer = document.querySelector('.app-container');

    if (stageNumber === 6) {
        if (stageWrapper) stageWrapper.style.display = 'none';
        if (appContainer) appContainer.classList.add('result-mode');
    } else {
        if (stageWrapper) stageWrapper.style.display = 'block';
        if (appContainer) appContainer.classList.remove('result-mode');
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateNavigation(stageNumber) {
    // Only continue button remains
    const continueBtn = document.getElementById('continue-btn');

    if (!continueBtn) return;

    // Reset button state
    continueBtn.style.visibility = 'visible';
    continueBtn.style.pointerEvents = 'auto';
    continueBtn.style.opacity = '1';
    continueBtn.disabled = false;

    if (stageNumber === 1) {
        continueBtn.textContent = 'Dekorasyona Geç ›';
        continueBtn.onclick = () => goToStage(2);
    } else if (stageNumber === 2) {
        continueBtn.textContent = 'Profile Geç ›';
        continueBtn.onclick = () => goToStage(3);
    } else if (stageNumber === 3) {
        // Only allow continue if photo is uploaded
        if (appState.activeDecorations.uploadedPhoto) {
            continueBtn.textContent = 'Ortama Geç ›';
            continueBtn.onclick = () => goToStage(4);
        } else {
            // If no photo, allow navigation but maybe warn? 
            continueBtn.textContent = 'Fotoğrafsız Devam Et ›';
            continueBtn.onclick = () => goToStage(4);
        }
    } else if (stageNumber === 4) {
        continueBtn.textContent = 'AI Özete Geç ›';
        continueBtn.onclick = () => goToStage(5);
    } else if (stageNumber === 5) {
        // In stage 5, the main action is the "Generate AI" button
        // Now we move this action to the bottom button as requested
        continueBtn.textContent = '🤖 AI ile Oluştur';
        continueBtn.onclick = () => window.handleAIGeneration();

        // Initial state logic will be handled by updateStage5Summary
    } else if (stageNumber === 6) {
        continueBtn.style.visibility = 'hidden';
    }
}

// === THEME ===
function toggleTheme() {
    const newTheme = appState.theme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    appState.theme = newTheme;
    localStorage.setItem('koklab-theme', newTheme);

    const btn = document.getElementById('theme-toggle');
    if (btn) {
        btn.textContent = newTheme === 'dark' ? '☀️' : '🌙';
    }
}

function initTheme() {
    const saved = localStorage.getItem('koklab-theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    appState.theme = saved;

    const btn = document.getElementById('theme-toggle');
    if (btn) {
        btn.textContent = saved === 'dark' ? '☀️' : '🌙';
    }
}

// === TEXTURES ===
function setTex(layerId, textureUrl, type, cardElement) {
    console.log('setTex called:', layerId, textureUrl);

    const layer = document.querySelector(`#layer-${layerId}`);
    if (!layer) {
        console.error('Layer not found:', layerId);
        return;
    }

    // Apply texture
    layer.style.backgroundImage = `url('${textureUrl}')`;
    layer.style.backgroundColor = 'transparent';
    layer.style.backgroundBlendMode = 'normal';

    // Special handling for windows - make texture repeat for both windows
    if (layerId === 'pencere') {
        layer.style.backgroundSize = '15% auto';
        layer.style.backgroundRepeat = 'repeat-x';
        layer.style.backgroundPosition = 'center';
    } else if (layerId === 'kapi') {
        layer.style.backgroundSize = '20%';
        // Move Ahşap 1 and Modern doors down
        if (textureUrl.includes('tex_kapi_1.png') || textureUrl.includes('tex_kapi_4.png')) {
            layer.style.backgroundPosition = 'center 60%';
        } else {
            layer.style.backgroundPosition = 'center';
        }
    } else {
        layer.style.backgroundSize = 'cover';
        layer.style.backgroundPosition = 'center';
    }

    // Update state
    appState.activeTextures[layerId] = textureUrl;

    // Update card selection
    if (cardElement) {
        const parent = cardElement.parentElement;
        if (parent) {
            parent.querySelectorAll('.option-card').forEach(card => {
                card.classList.remove('selected');
            });
            cardElement.classList.add('selected');
        }
    }

    // Haptic feedback
    if (navigator.vibrate) {
        navigator.vibrate(10);
    }
}

// === DECORATIONS ===
function toggleDecor(decorId, cardElement, variant, imageSrc) {
    console.log('toggleDecor called:', decorId, variant);

    const decor = document.querySelector(`#decor-${decorId}`);
    if (!decor) {
        console.error('Decoration not found:', decorId);
        return;
    }

    // Music instruments - only one can be active at a time
    const musicInstruments = ['dutar', 'rawap', 'tembur'];
    if (musicInstruments.includes(decorId)) {
        // Turn off other music instruments
        musicInstruments.forEach(id => {
            if (id !== decorId) {
                const otherInstrument = document.querySelector(`#decor-${id}`);
                if (otherInstrument) {
                    otherInstrument.classList.remove('active');
                    otherInstrument.style.opacity = '0';
                    appState.activeDecorations[id] = null;
                }
            }
        });

        // Clear selection from other instrument cards
        document.querySelectorAll('.option-card').forEach(card => {
            const onclick = card.getAttribute('onclick') || '';
            musicInstruments.forEach(id => {
                if (id !== decorId && onclick.includes(`toggleDecor('${id}'`)) {
                    card.classList.remove('selected');
                }
            });
        });
    }

    const currentVariant = appState.activeDecorations[decorId];

    // If same variant clicked, turn off
    if (currentVariant === variant) {
        decor.classList.remove('active');
        decor.style.opacity = '0';
        appState.activeDecorations[decorId] = null;
        if (cardElement) cardElement.classList.remove('selected');
        if (navigator.vibrate) navigator.vibrate(10);
        return;
    }

    // Turn on new variant
    decor.classList.add('active');
    decor.style.opacity = '1';
    appState.activeDecorations[decorId] = variant || decorId;

    // Update image if provided
    if (imageSrc) {
        decor.src = imageSrc;
    }

    // Special sizing for Atles carpet (hali1)
    if (decorId === 'hali') {
        if (imageSrc && imageSrc.includes('dekor_hali_1.jpg')) {
            decor.style.width = '10%';  // Atles halı - küçük
            decor.style.left = '80%';
            decor.style.rotate = '90deg';
        } else {
            decor.style.width = '15%';  // Diğer halılar - normal
        }
    }

    // Update card selection
    if (cardElement) {
        const parent = cardElement.parentElement;
        if (parent) {
            parent.querySelectorAll('.option-card').forEach(card => {
                const onclick = card.getAttribute('onclick') || '';
                if (onclick.includes(`toggleDecor('${decorId}'`)) {
                    card.classList.remove('selected');
                }
            });
            cardElement.classList.add('selected');
        }
    }

    if (navigator.vibrate) navigator.vibrate(15);
}

// === INFO TOOLTIP ===
let infoTooltip = null;

function toggleInfo() {
    if (infoTooltip) {
        infoTooltip.remove();
        infoTooltip = null;
        return;
    }

    infoTooltip = document.createElement('div');
    infoTooltip.className = 'info-tooltip';
    infoTooltip.innerHTML = `
        <div class="info-tooltip-content">
            <button class="info-close" onclick="toggleInfo()">×</button>
            <h3>🏛️ KÖKLAB</h3>
            <p><strong>Geleneksel Uygur Ev Mimarisi</strong> dijital tasarım ve AI görselleştirme aracı</p>
            <h4>✨ Özellikler:</h4>
            <ul>
                <li>🎨 Temel yapı özelleştirme</li>
                <li>🖼️ Geleneksel dekorasyonlar</li>
                <li>🤖 <strong>Google Gemini</strong> ile sahne analizi</li>
                <li>✨ <strong>Flux AI</strong> ile fotorealistik üretim</li>
                <li>👤 Kişiselleştirilmiş karakter ekleme</li>
            </ul>
            <p class="info-footer">
                v2.0 (AI Edition) © 2026 KÖKLAB<br>
                <strong>Ömer Faruk Gül</strong>
            </p>
        </div>
    `;
    document.body.appendChild(infoTooltip);

    setTimeout(() => {
        document.addEventListener('click', function closeTooltip(e) {
            if (!e.target.closest('.info-tooltip') && !e.target.closest('[aria-label="Bilgi"]')) {
                toggleInfo();
                document.removeEventListener('click', closeTooltip);
            }
        });
    }, 100);
}

// === INITIALIZATION ===
document.addEventListener('DOMContentLoaded', () => {
    console.log('🏗️ KÖKLAB Initializing...');

    // Initialize theme
    initTheme();

    // Initialize navigation
    updateNavigation(1);

    // Make stage steps clickable
    document.querySelectorAll('.stage-step').forEach((step, index) => {
        const stageNum = index + 1;
        if (stageNum <= 5) {
            step.style.cursor = 'pointer';
            step.addEventListener('click', () => goToStage(stageNum));
        }
    });

    // Setup horizontal scroll for options
    document.querySelectorAll('.options-scroller').forEach(scroller => {
        let isDown = false;
        let startX, scrollLeft;

        scroller.addEventListener('mousedown', (e) => {
            isDown = true;
            startX = e.pageX - scroller.offsetLeft;
            scrollLeft = scroller.scrollLeft;
        });

        scroller.addEventListener('mouseleave', () => isDown = false);
        scroller.addEventListener('mouseup', () => isDown = false);

        scroller.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - scroller.offsetLeft;
            const walk = (x - startX) * 2;
            scroller.scrollLeft = scrollLeft - walk;
        });
    });

    console.log('✅ KÖKLAB Ready!');
    console.log('Functions available:', {
        goToStage: typeof goToStage,
        toggleTheme: typeof toggleTheme,
        setTex: typeof setTex,
        toggleDecor: typeof toggleDecor,
        toggleInfo: typeof toggleInfo
    });

    // Setup photo upload on Stage 3
    setupPhotoUpload();
});

// === PHOTO UPLOAD (STAGE 3) ===
function setupPhotoUpload() {
    const uploadZone = document.getElementById('upload-zone');
    const photoInput = document.getElementById('photo-input');

    if (!uploadZone || !photoInput) return;

    // Click to upload
    uploadZone.addEventListener('click', () => {
        photoInput.click();
    });

    // File input change
    photoInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            handlePhotoUpload(file);
        }
    });

    // Drag and drop
    uploadZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadZone.classList.add('dragover');
    });

    uploadZone.addEventListener('dragleave', () => {
        uploadZone.classList.remove('dragover');
    });

    uploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadZone.classList.remove('dragover');
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            handlePhotoUpload(file);
        }
    });
}

async function handlePhotoUpload(file) {
    console.log('Photo upload started:', file.name);

    // Show loading state
    document.getElementById('upload-zone').style.display = 'none';
    document.getElementById('upload-loading').style.display = 'block';
    document.getElementById('upload-preview').style.display = 'none';

    try {
        // Read file as image
        const img = await loadImage(file);

        // Remove background (simple threshold-based removal)
        const processedImage = await removeBackground(img);

        // Update preview ONLY (not in scene)
        const previewImg = document.getElementById('preview-image');
        previewImg.src = processedImage;

        // Store in state for AI prompt generation
        appState.activeDecorations.uploadedPhoto = processedImage;

        // Show preview
        document.getElementById('upload-loading').style.display = 'none';
        document.getElementById('upload-preview').style.display = 'block';

        console.log('✅ Photo processed and stored for AI');

    } catch (error) {
        console.error('Photo upload error:', error);
        alert('Fotoğraf yüklenirken bir hata oluştu. Lütfen tekrar deneyin.');
        resetUploadUI();
    }
}

function loadImage(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

async function removeBackground(img) {
    // Create canvas
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    // Set canvas size
    const maxSize = 800;
    let width = img.width;
    let height = img.height;

    if (width > maxSize || height > maxSize) {
        if (width > height) {
            height = (height / width) * maxSize;
            width = maxSize;
        } else {
            width = (width / height) * maxSize;
            height = maxSize;
        }
    }

    canvas.width = width;
    canvas.height = height;

    // Draw image
    ctx.drawImage(img, 0, 0, width, height);

    // Get image data
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;

    // Simple background removal: make white/light pixels transparent
    // This works well for photos with light backgrounds
    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        // Calculate brightness
        const brightness = (r + g + b) / 3;

        // If pixel is bright (likely background), make it transparent
        if (brightness > 200) {
            const edge = Math.abs(r - g) + Math.abs(g - b) + Math.abs(b - r);
            if (edge < 30) {
                data[i + 3] = 0; // Set alpha to 0 (transparent)
            }
        }
    }

    // Put processed image back
    ctx.putImageData(imageData, 0, 0);

    // Return as data URL
    return canvas.toDataURL('image/png');
}

function setGender(gender) {
    appState.userGender = gender;
    console.log('Gender set:', gender);

    // Visual feedback
    if (navigator.vibrate) navigator.vibrate(10);
}

function removeUploadedPhoto() {
    appState.activeDecorations.uploadedPhoto = null;
    appState.userGender = null;

    // Reset gender selection
    document.querySelectorAll('input[name="gender"]').forEach(radio => {
        radio.checked = false;
    });

    resetUploadUI();

    if (navigator.vibrate) navigator.vibrate(10);
}

function resetUploadUI() {
    document.getElementById('upload-zone').style.display = 'block';
    document.getElementById('upload-loading').style.display = 'none';
    document.getElementById('upload-preview').style.display = 'none';
    document.getElementById('photo-input').value = '';
}

// === AI PROMPT HELPER ===
function getAIPromptData() {
    // This function prepares data for AI integration
    // Returns all necessary information for generating AI prompt

    if (!appState.activeDecorations.uploadedPhoto) {
        // No photo uploaded - return minimal data for environment-only generation
        const environmentText = [
            appState.timeOfDay ? TIME_DESCRIPTIONS[appState.timeOfDay] : '',
            appState.weather ? WEATHER_DESCRIPTIONS[appState.weather] : ''
        ].filter(Boolean).join(', ');

        return {
            photoData: null,
            gender: null,
            genderText: null,
            clothingPrompt: null,
            sceneData: {
                textures: appState.activeTextures,
                decorations: appState.activeDecorations
            },
            environment: {
                timeOfDay: appState.timeOfDay,
                weather: appState.weather,
                description: environmentText
            },
            // Simplified prompt without person
            promptSuggestion: `Geleneksel Uygur evinin avlusunu göster${environmentText ? `, ${environmentText}` : ''}. İnsan veya karakter olmasın, sadece mimari ve atmosfer.`
        };
    }

    if (!appState.userGender) {
        // If photo exists but no gender, ask for gender
        console.warn('Gender not selected yet');
        return null;
    }

    const genderText = appState.userGender === 'male' ? 'erkek' : 'kadın';
    const clothingPrompt = appState.userGender === 'male'
        ? 'geleneksel Uygur erkek kıyafetleri (doppa şapka ve döpilik ceket)'
        : 'geleneksel Uygur kadın kıyafetleri (atlas elbise ve başörtüsü)';

    // Build environment description using constants
    const timeText = appState.timeOfDay ? TIME_DESCRIPTIONS[appState.timeOfDay] : '';
    const weatherText = appState.weather ? WEATHER_DESCRIPTIONS[appState.weather] : '';
    const environmentText = [timeText, weatherText].filter(Boolean).join(', ');

    return {
        photoData: appState.activeDecorations.uploadedPhoto,
        gender: appState.userGender,
        genderText: genderText,
        clothingPrompt: clothingPrompt,
        sceneData: {
            textures: appState.activeTextures,
            decorations: appState.activeDecorations
        },
        environment: {
            timeOfDay: appState.timeOfDay,
            weather: appState.weather,
            description: environmentText
        },
        promptSuggestion: `Bu fotoğraftaki ${genderText} kişiyi ${clothingPrompt} ile birlikte geleneksel Uygur evinin içinde göster${environmentText ? `, ${environmentText}` : ''}. Arka planı kaldır, sadece kişiyi ekle.`
    };
}

// === GENERATE JSON PROMPT ===
function generateJSONPrompt() {
    // Only return null if crucial generic data is missing, checking photo is now optional

    let clothingInstructions = null;
    let gender = null;
    let photoIncluded = false;

    if (appState.activeDecorations.uploadedPhoto) {
        if (!appState.userGender) {
            return null; // Gender required if photo is present
        }

        photoIncluded = true;
        gender = appState.userGender;

        // Gender-specific clothing instructions (ONLY if photo exists)
        clothingInstructions = appState.userGender === 'male'
            ? {
                type: "Erkek Geleneksel Uygur Kıyafeti",
                items: ["Doppa (geleneksel şapka)", "Döpilik (işlemeli ceket)", "Geleneksel pantolon"],
                colors: ["Lacivert", "Bordo", "Altın rengi işlemeler"]
            }
            : {
                type: "Kadın Geleneksel Uygur Kıyafeti",
                items: ["Atlas elbise", "Başörtüsü (atlas kumaş)", "İşlemeli yelek"],
                colors: ["Parlak renkler", "Gökkuşağı tonları", "Altın işlemeler"]
            };
    } else {
        // No photo - No people
        photoIncluded = false;
        clothingInstructions = null;
    }

    // Build texture descriptions
    const textureDescriptions = {};
    Object.entries(appState.activeTextures).forEach(([key, value]) => {
        if (value) {
            // Extract texture name from file path
            const fileName = value.split('/').pop();
            const textureName = fileName.replace('tex_', '').replace(/\.(jpg|png)/, '').replace(/_/g, ' ');
            textureDescriptions[TEXTURE_LABELS[key] || key] = textureName;
        }
    });

    // Build decoration list
    const decorationList = [];
    Object.entries(appState.activeDecorations).forEach(([key, value]) => {
        if (value && key !== 'uploadedPhoto') {
            decorationList.push(DECORATION_LABELS[key] || key);
        }
    });

    // Environment settings
    const environmentSettings = {
        timeOfDay: appState.timeOfDay ? {
            value: appState.timeOfDay,
            label: TIME_LABELS[appState.timeOfDay],
            description: TIME_DESCRIPTIONS[appState.timeOfDay]
        } : null,
        weather: appState.weather ? {
            value: appState.weather,
            label: WEATHER_LABELS[appState.weather],
            description: WEATHER_DESCRIPTIONS[appState.weather]
        } : null
    };

    // Create comprehensive JSON prompt
    const jsonPrompt = {
        version: "1.0",
        type: "Uyghur_Home_Design_AI_Generation",
        timestamp: new Date().toISOString(),
        user: {
            gender: gender,
            photoIncluded: photoIncluded,
            clothing: clothingInstructions
        },
        instructions: {
            primary: photoIncluded
                ? `Yüklenen fotoğraftaki kişiyi ${clothingInstructions.type} ile giydirin ve geleneksel Uygur evinin AVLUSUNA yerleştirin.`
                : "Geleneksel bir Uygur evi AVLUSU (courtyard) oluşturun. İnsan veya karakter KULLANMAYIN.",
            personPlacement: photoIncluded ? "Kişiyi resmin ortasında, avlunun merkezinde konumlandır" : "N/A (No person)",
            backgroundRemoval: photoIncluded ? "Orijinal fotoğrafın arka planını kaldır" : "N/A",
            clothingDetail: photoIncluded ? `Kişiye ${clothingInstructions.items.join(', ')} giydirin` : "N/A",
            clothingColors: photoIncluded ? clothingInstructions.colors.join(', ') : "N/A",
            architecturalContext: "This is a traditional Uyghur COURTYARD (avlu), an open-air space surrounded by walls with the sky visible above",
            negativePrompt: photoIncluded
                ? "distorted face, bad hands, blurry, low quality"
                : "people, human, person, man, woman, child, character, crowded, face, body"
        },
        scene: {
            architecture: {
                style: "Geleneksel Uygur Evi - Avlu (Courtyard)",
                setting: "Open-air courtyard with sky above, traditional Uyghur architectural elements",
                textures: textureDescriptions
            },
            decorations: decorationList,
            environment: environmentSettings
        },
        generation: {
            style: "Photorealistic",
            quality: "High",
            lighting: environmentSettings.timeOfDay ? environmentSettings.timeOfDay.description : "natural lighting",
            atmosphere: environmentSettings.weather ? environmentSettings.weather.description : "clear atmosphere"
        },
        finalPrompt: buildFinalPrompt(clothingInstructions, textureDescriptions, decorationList, environmentSettings, photoIncluded)
    };

    return jsonPrompt;
}


// === BUILD FINAL TEXT PROMPT ===
function buildFinalPrompt(clothing, textures, decorations, environment, photoIncluded) {
    let prompt = `Photorealistic scene of a traditional Uyghur courtyard (avlu), an open-air space surrounded by walls with the blue sky visible above. `;

    // Person with traditional clothing (ONLY if photo included)
    if (photoIncluded && clothing) {
        prompt += `In the center of the image, place a person wearing ${clothing.type} (${clothing.items.join(', ')}) `;
        prompt += `in ${clothing.colors.join(', ')} colors. `;
    } else {
        prompt += `NO PEOPLE, NO HUMANS, architecture and atmosphere focus only. `;
    }

    // Architecture details
    if (Object.keys(textures).length > 0) {
        prompt += `The room features: `;
        Object.entries(textures).forEach(([key, value]) => {
            prompt += `${key} with ${value} texture, `;
        });
    }

    // Decorations
    if (decorations.length > 0) {
        prompt += `Traditional decorations including ${decorations.join(', ')}. `;
    }

    // Environment and lighting
    if (environment.timeOfDay) {
        prompt += `Scene captured ${environment.timeOfDay.description}. `;
    }

    if (environment.weather) {
        prompt += `Weather: ${environment.weather.description}. `;
    }

    prompt += `High detail, cultural accuracy, warm and inviting atmosphere.`;

    return prompt;
}

// === STAGE 4: ENVIRONMENT SETTINGS ===
function setTimeOfDay(time, cardElement) {
    appState.timeOfDay = time;
    console.log('Time of day set:', time);

    // Update card selection
    if (cardElement) {
        const parent = cardElement.parentElement;
        if (parent) {
            parent.querySelectorAll('.option-card').forEach(card => {
                card.classList.remove('selected');
            });
            cardElement.classList.add('selected');
        }
    }

    if (navigator.vibrate) navigator.vibrate(10);
}

function setWeather(weather, cardElement) {
    appState.weather = weather;
    console.log('Weather set:', weather);

    // Update card selection
    if (cardElement) {
        const parent = cardElement.parentElement;
        if (parent) {
            parent.querySelectorAll('.option-card').forEach(card => {
                card.classList.remove('selected');
            });
            cardElement.classList.add('selected');
        }
    }

    if (navigator.vibrate) navigator.vibrate(10);
}

// === STAGE 5: SUMMARY UPDATE ===
function updateStage5Summary() {
    // Update photo summary
    const summaryPhoto = document.getElementById('summary-photo');
    const noPhotoMsg = document.getElementById('no-photo-msg');

    if (appState.activeDecorations.uploadedPhoto) {
        summaryPhoto.src = appState.activeDecorations.uploadedPhoto;
        summaryPhoto.style.display = 'block';
        noPhotoMsg.style.display = 'none';
    } else {
        summaryPhoto.style.display = 'none';
        noPhotoMsg.style.display = 'block';
    }

    // Update gender summary
    const summaryGender = document.getElementById('summary-gender');
    if (appState.userGender) {
        const genderText = appState.userGender === 'male' ? '👨 Erkek' : '👩 Kadın';
        summaryGender.textContent = genderText;
        summaryGender.classList.remove('warning-msg');
        summaryGender.style.color = 'var(--accent-gold)';
        summaryGender.style.fontWeight = '700';
    } else {
        summaryGender.textContent = '⚠️ Henüz cinsiyet seçilmedi';
        summaryGender.className = 'warning-msg';
    }

    // Update textures summary
    const texturesSummary = document.getElementById('textures-summary');
    const selectedTextures = Object.entries(appState.activeTextures)
        .filter(([key, value]) => value !== null);

    if (selectedTextures.length > 0) {
        texturesSummary.innerHTML = selectedTextures
            .map(([key]) => `<p class="summary-item">✓ ${TEXTURE_LABELS[key] || key}</p>`)
            .join('');
    } else {
        texturesSummary.innerHTML = '<p class="summary-hint">Henüz doku seçilmedi</p>';
    }

    // Update decorations summary
    const decorationsSummary = document.getElementById('decorations-summary');
    const selectedDecors = Object.entries(appState.activeDecorations)
        .filter(([key, value]) => value !== null && key !== 'uploadedPhoto');

    if (selectedDecors.length > 0) {
        decorationsSummary.innerHTML = selectedDecors
            .map(([key]) => `<p class="summary-item">✓ ${DECORATION_LABELS[key] || key}</p>`)
            .join('');
    } else {
        decorationsSummary.innerHTML = '<p class="summary-hint">Henüz dekorasyon seçilmedi</p>';
    }

    // Update environment summary (NEW)
    const environmentSummary = document.getElementById('environment-summary');
    if (environmentSummary) {
        const envItems = [];

        if (appState.timeOfDay) {
            const timeLabels = {
                morning: '🌅 Sabah',
                noon: '☀️ Öğlen',
                evening: '🌆 Akşam',
                night: '🌙 Gece'
            };
            envItems.push(`<p class="summary-item">✓ Zaman: ${timeLabels[appState.timeOfDay]}</p>`);
        }

        if (appState.weather) {
            const weatherLabels = {
                sunny: '☀️ Güneşli',
                cloudy: '☁️ Bulutlu',
                rainy: '🌧️ Yağmurlu',
                snowy: '❄️ Karlı'
            };
            envItems.push(`<p class="summary-item">✓ Hava: ${weatherLabels[appState.weather]}</p>`);
        }

        if (envItems.length > 0) {
            environmentSummary.innerHTML = envItems.join('');
        } else {
            environmentSummary.innerHTML = '<p class="summary-hint">Henüz ortam seçilmedi</p>';
        }
    }

    // Update AI prompt preview
    const promptPreview = document.getElementById('ai-prompt-preview');
    // const generateBtn = document.getElementById('generate-btn'); // REMOVED

    const aiData = getAIPromptData();
    const jsonPrompt = generateJSONPrompt();

    // Target the bottom navigation button
    const continueBtn = document.getElementById('continue-btn');

    if (aiData && jsonPrompt) {
        // Display JSON prompt in a formatted way
        promptPreview.innerHTML = `
            <div class="json-prompt-display">
                <div class="prompt-section">
                    <h5>📋 Ana Talimat</h5>
                    <p>${jsonPrompt.instructions.primary}</p>
                </div>
                ${jsonPrompt.user.photoIncluded ? `
                <div class="prompt-section">
                    <h5>👤 Kişi Yerleşimi</h5>
                    <p>${jsonPrompt.instructions.personPlacement}</p>
                </div>
                <div class="prompt-section">
                    <h5>👕 Kıyafet Detayları</h5>
                    <p>${jsonPrompt.instructions.clothingDetail}</p>
                    <p><small>Renkler: ${jsonPrompt.instructions.clothingColors}</small></p>
                </div>
                ` : `
                <div class="prompt-section">
                    <h5>🚫 Negatif Prompt</h5>
                    <p>${jsonPrompt.instructions.negativePrompt}</p>
                </div>
                `}
                <div class="prompt-section">
                    <h5>🤖 AI Prompt (İngilizce)</h5>
                    <p class="final-prompt">${jsonPrompt.finalPrompt}</p>
                </div>
                <!-- Details removed to save space -->
            </div>
        `;
        promptPreview.classList.remove('warning-msg');

        // Update bottom button
        if (continueBtn && appState.currentStage === 5) {
            continueBtn.disabled = false;
            continueBtn.style.opacity = '1';
            continueBtn.textContent = '🤖 AI ile Oluştur';
            continueBtn.style.background = 'var(--accent-color)';
        }

    } else {
        // Only show warning if there IS a photo but NO gender
        if (appState.activeDecorations.uploadedPhoto && !appState.userGender) {
            promptPreview.innerHTML = '<p class="warning-msg">⚠️ Lütfen cinsiyet seçiniz</p>';
        } else {
            // Should not happen with new logic, but safe fallback
            promptPreview.innerHTML = '<p class="warning-msg">⚠️ Eksik bilgi</p>';
        }

        // Disable bottom button
        if (continueBtn && appState.currentStage === 5) {
            continueBtn.disabled = true;
            continueBtn.style.opacity = '0.5';
            continueBtn.textContent = '⚠️ Bilgileri Tamamlayın';
            continueBtn.style.background = 'var(--text-secondary)';
        }
    }
}



// === EXPORT TO WINDOW (CRITICAL!) ===
window.goToStage = goToStage;
window.toggleTheme = toggleTheme;
window.setTex = setTex;
window.toggleDecor = toggleDecor;
window.toggleInfo = toggleInfo;
window.setGender = setGender;
window.removeUploadedPhoto = removeUploadedPhoto;
window.getAIPromptData = getAIPromptData;
window.generateJSONPrompt = generateJSONPrompt;
window.buildFinalPrompt = buildFinalPrompt;
window.handleAIGeneration = handleAIGeneration;
window.setTimeOfDay = setTimeOfDay;
window.setWeather = setWeather;

console.log('✅ Functions exported to window');
