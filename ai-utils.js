// === AI IMAGE GENERATION UTILITIES ===

/**
 * Capture stage as base64 image using html2canvas
 * @returns {Promise<string>} Base64 encoded image
 */
/**
 * Capture stage as base64 image using html2canvas
 * @returns {Promise<string>} Base64 encoded image
 */
async function captureStageScreenshot() {
    // Import html2canvas dynamically
    if (!window.html2canvas) {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js';
        document.head.appendChild(script);
        await new Promise(resolve => script.onload = resolve);
    }

    const stageContainer = document.querySelector('.stage-container');
    if (!stageContainer) {
        throw new Error('Stage container not found');
    }

    try {
        // Prepare images for CORS to avoid security errors
        const images = stageContainer.querySelectorAll('img');
        images.forEach(img => {
            if (img.src && !img.src.startsWith('data:')) {
                img.crossOrigin = "anonymous";
            }
        });

        const canvas = await html2canvas(stageContainer, {
            backgroundColor: '#2a2a2a',
            scale: 0.8, // Low scale for performance on mobile
            logging: false, // Disable logging
            useCORS: true, // IMPORTANT: Enable CORS
            allowTaint: false, // Disallow taint to ensure we can read canvas
            foreignObjectRendering: false, // Disable to prevent "nodeType" access errors
            imageTimeout: 15000,
            ignoreElements: (element) => {
                const tag = element.tagName.toLowerCase();
                return tag === 'script' || tag === 'iframe' || tag === 'style';
            }
        });

        // Use JPEG with 0.7 quality to significantly reduce size
        return canvas.toDataURL('image/jpeg', 0.7);
    } catch (error) {
        console.warn('Screenshot failed, proceeding without sketch:', error);
        return null; // Return null to allow flow to continue
    }
}

/**
 * Resize and compress image to reduce payload size
 * @param {string} url - Image URL or Base64
 * @param {number} maxWidth - Max width for the image
 * @returns {Promise<string>} Resized Base64 image
 */
async function resizeImage(url, maxWidth = 300) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'Anonymous';
        img.onload = () => {
            let width = img.width;
            let height = img.height;

            // Resize if too big
            if (width > maxWidth) {
                height = Math.round(height * (maxWidth / width));
                width = maxWidth;
            }

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            // High compression (JPEG 0.6) for textures/context images
            resolve(canvas.toDataURL('image/jpeg', 0.6));
        };
        img.onerror = (e) => {
            console.warn('Image resize failed, returning original:', e);
            resolve(url); // Fallback to original
        };
        img.src = url;
    });
}

/**
 * Collect all selected texture and decoration images
 * @returns {Promise<Object>} Object with textures and decorations as base64
 */
async function collectSelectedImages() {
    const images = {
        textures: {},
        decorations: {}
    };

    // Collect textures
    for (const [key, url] of Object.entries(appState.activeTextures)) {
        if (url) {
            try {
                // Resize textures to be small (context only)
                const base64 = await resizeImage(url, 300);
                if (base64) {
                    images.textures[key] = {
                        url: url,
                        base64: base64, // Now small and compressed
                        label: TEXTURE_LABELS[key] || key
                    };
                }
            } catch (error) {
                console.warn(`Failed to process texture ${key}:`, error);
            }
        }
    }

    // Collect decorations
    for (const [key, value] of Object.entries(appState.activeDecorations)) {
        if (value && key !== 'uploadedPhoto') {
            const decorElement = document.querySelector(`#decor-${key}`);
            if (decorElement && decorElement.src) {
                try {
                    // Decorations can be slightly larger but still compressed
                    const base64 = await resizeImage(decorElement.src, 300);
                    if (base64) {
                        images.decorations[key] = {
                            url: decorElement.src,
                            base64: base64,
                            label: DECORATION_LABELS[key] || key
                        };
                    }
                } catch (error) {
                    console.warn(`Failed to process decoration ${key}:`, error);
                }
            }
        }
    }

    return images;
}

/**
 * Prepare complete AI generation payload
 * @returns {Promise<Object>} Complete payload for AI generation
 */
async function prepareAIPayload() {
    console.log('🎨 Preparing AI generation payload...');

    // Get JSON prompt
    const jsonPrompt = generateJSONPrompt();
    if (!jsonPrompt) {
        throw new Error('Failed to generate JSON prompt');
    }

    // Capture stage screenshot
    console.log('📸 Capturing stage screenshot...');
    const stageScreenshot = await captureStageScreenshot();

    // Collect selected images
    console.log('🖼️ Collecting selected images...');
    const selectedImages = await collectSelectedImages();

    // Get uploaded photo
    // Resize uploaded photo if it's too huge (limit to 1024px width/height)
    let uploadedPhoto = appState.activeDecorations.uploadedPhoto;
    if (uploadedPhoto) {
        // Optimization: Resize huge user uploads to prevent payload issues
        // while maintaining enough quality for FaceSwap
        uploadedPhoto = await resizeImage(uploadedPhoto, 1024);
    }

    const payload = {
        jsonPrompt: jsonPrompt,
        stageScreenshot: stageScreenshot,
        selectedImages: selectedImages,
        uploadedPhoto: uploadedPhoto,
        timestamp: new Date().toISOString(),
        metadata: {
            textureCount: Object.keys(selectedImages.textures).length,
            decorationCount: Object.keys(selectedImages.decorations).length,
            hasUserPhoto: !!uploadedPhoto,
            gender: appState.userGender,
            timeOfDay: appState.timeOfDay,
            weather: appState.weather
        }
    };

    console.log('✅ Payload prepared');
    return payload;
}

/**
 * Call backend API to generate image
 * @param {Object} payload - AI generation payload
 * @returns {Promise<Object>} Generated image result
 */
async function callAIGenerationAPI(payload) {
    // First, optimize prompt with Gemini VISION (analyze all images)
    console.log('🤖 Optimizing prompt with Gemini Vision...');

    // Extract images
    const textureImages = Object.values(payload.selectedImages.textures).map(t => t.base64);
    const decorationImages = Object.values(payload.selectedImages.decorations).map(d => d.base64);

    // Combine all context images (textures + decorations like tree/carpet)
    const allContextImages = [...textureImages, ...decorationImages];

    const optimizeResponse = await fetch('/api/optimize-prompt', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            jsonPrompt: payload.jsonPrompt,
            basePrompt: payload.jsonPrompt.finalPrompt,
            stageScreenshot: payload.stageScreenshot,
            textureImages: allContextImages, // Sending ALL context images (resized)
            uploadedPhoto: payload.uploadedPhoto
        })
    });

    const responseText = await optimizeResponse.text();

    if (!optimizeResponse.ok) {
        let errorMessage;
        try {
            const errorData = JSON.parse(responseText);
            errorMessage = errorData.message || errorData.error;
        } catch (e) {
            console.error('Non-JSON Error Response:', responseText);
            errorMessage = `Server Error (${optimizeResponse.status}): ${responseText.substring(0, 100)}`;
        }
        throw new Error(`Prompt optimization failed: ${errorMessage}`);
    }

    const optimizedData = JSON.parse(responseText);
    console.log('✨ Prompt optimized:', optimizedData.optimizedPrompt.substring(0, 50) + '...');

    // Generate image with Replicate using High Fidelity Mode (img2img)
    console.log('🎨 Generating image with Replicate...');

    const generateResponse = await fetch('/api/generate-image', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        // FIX: Include PROMPT and TEXTURES (Resized)
        body: JSON.stringify({
            prompt: optimizedData.optimizedPrompt,
            textureImages: allContextImages,          // Sending ALL context images (textures + decorations)
            stageScreenshot: payload.stageScreenshot,
            uploadedPhoto: payload.uploadedPhoto,
            settings: {
                width: 1024,
                height: 1024
            }
        })
    });

    const generateResponseText = await generateResponse.text();

    if (!generateResponse.ok) {
        let errorMessage;
        try {
            const errorData = JSON.parse(generateResponseText);
            errorMessage = errorData.message || errorData.error;
        } catch (e) {
            console.error('Non-JSON Error Response (Generate):', generateResponseText);
            errorMessage = `Generation Error (${generateResponse.status}): ${generateResponseText.substring(0, 100)}`;
        }
        throw new Error(`Image generation failed: ${errorMessage}`);
    }

    const result = JSON.parse(generateResponseText);
    console.log('✅ Image generated:', result);

    return {
        ...result,
        optimizedPrompt: optimizedData.optimizedPrompt
    };
}

