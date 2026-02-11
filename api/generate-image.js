const Replicate = require('replicate');

// Helper function to handle retries for 429/503 errors
const runWithRetry = async (fn, retries = 1, delay = 5000) => {
    try {
        return await fn();
    } catch (error) {
        // If error is rate limit (429) or service unavailable (503)
        if (retries > 0 && (error.message.includes('429') || error.message.includes('503'))) {
            console.warn(`⚠️ Rate limit/Busy (429/503), waiting ${delay}ms before retry...`);
            await new Promise(resolve => setTimeout(resolve, delay));
            return runWithRetry(fn, retries - 1, delay * 2); // Exponential backoff
        }
        throw error;
    }
};

module.exports = async function handler(req, res) {
    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { prompt, stageScreenshot, uploadedPhoto, settings } = req.body;

        // DEBUG LOGGING
        console.log('📥 Generate Image Request Received');
        console.log('Keys in body:', Object.keys(req.body));
        console.log('Prompt received type:', typeof prompt);
        console.log('Prompt length:', prompt ? prompt.length : 'N/A');

        if (req.body.textureImages) console.log('Texture images count:', req.body.textureImages.length);

        if (!prompt) {
            console.error('❌ Error: Prompt is missing in request body');
            return res.status(400).json({
                error: 'Prompt is required',
                debug: {
                    bodyKeys: Object.keys(req.body),
                    contentType: req.headers['content-type']
                }
            });
        }

        // Initialize Replicate
        const replicate = new Replicate({
            auth: process.env.REPLICATE_API_TOKEN,
        });

        // Collect all images for the multi-input array
        const imageInputs = [];

        // 1. Stage Screenshot (Sketch/Layout) - Priority 1
        if (stageScreenshot) imageInputs.push(stageScreenshot);

        // 2. Uploaded Photo (Face/Person) - Priority 2
        if (uploadedPhoto) imageInputs.push(uploadedPhoto);

        // 3. Texture Images (Materials)
        if (req.body.textureImages && Array.isArray(req.body.textureImages)) {
            req.body.textureImages.forEach(img => {
                if (img) imageInputs.push(img);
            });
        }

        // Decoration images removed to prevent 429 errors

        let sceneOutput;
        let usedModel = 'google/nano-banana-pro';

        // Common negative prompt to remove text and low quality elements
        const negativePrompt = "text, watermark, writing, signature, logo, typography, letters, low quality, bad anatomy, distorted, blurry, pixelated, noise, grain, ugly";

        try {
            // ATTEMPT 1: Google Nano-Banana PRO
            console.log(`🎨 Step 1 (Attempt 1): Trying Google Nano-Banana PRO...`);
            sceneOutput = await runWithRetry(() => replicate.run(
                "google/nano-banana-pro",
                {
                    input: {
                        prompt: prompt,
                        negative_prompt: negativePrompt, // Removed text
                        image_input: imageInputs,
                        aspect_ratio: "1:1",
                        num_inference_steps: 28,
                        guidance_scale: 3.5,
                        output_format: "png"
                    }
                }
            ));
        } catch (proError) {
            console.warn('⚠️ Nano-Banana PRO failed, trying Standard version...', proError.message);

            try {
                // ATTEMPT 2: Google Nano-Banana (Standard)
                usedModel = 'google/nano-banana';
                console.log(`🎨 Step 1 (Attempt 2): Trying Google Nano-Banana (Standard)...`);
                sceneOutput = await runWithRetry(() => replicate.run(
                    "google/nano-banana",
                    {
                        input: {
                            prompt: prompt,
                            negative_prompt: negativePrompt, // Removed text
                            image_input: imageInputs,
                            aspect_ratio: "1:1",
                            num_inference_steps: 28,
                            guidance_scale: 3.5
                        }
                    }
                ));
            } catch (standardError) {
                console.warn('⚠️ Nano-Banana Standard also failed, switching to Ultimate Fallback (Flux)...', standardError.message);

                // ATTEMPT 3: Flux Schnell
                usedModel = 'black-forest-labs/flux-schnell';
                console.log(`🔄 Step 1 (Attempt 3): Switching to fallback model: ${usedModel}...`);

                // For Flux, we might need a longer wait if we hit rate limits often
                sceneOutput = await runWithRetry(async () => {
                    return await replicate.run(
                        "black-forest-labs/flux-schnell",
                        {
                            input: {
                                // Flux doesn't support negative_prompt natively in all versions,
                                // but we can try appending to prompt or just hope it's better.
                                // Actually, Flux Schnell is very good at following instructions.
                                // We explicitly add "no text" to the prompt.
                                prompt: prompt + ", top down view matching the described layout, no text, no watermarks, clear image",
                                aspect_ratio: "1:1",
                                output_format: "jpg",
                                output_quality: 90,
                                disable_safety_checker: true
                            }
                        }
                    );
                }, 2, 8000); // Retry twice, wait 8 seconds between retries for Flux
            }
        }

        let finalImageUrl = Array.isArray(sceneOutput) ? sceneOutput[0] : sceneOutput;

        // STEP 2: Face Swap (If user provided photo)
        // This ensures the person looks EXACTLY like the user
        if (uploadedPhoto) {
            console.log('👤 Step 2: Applying FaceSwap...');
            try {
                const swapOutput = await replicate.run(
                    "lucataco/faceswap:9a4298548422074c3f57258c5d544497314ae4112df80d116e72cbc429847ad8",
                    {
                        input: {
                            target_image: finalImageUrl,
                            swap_image: uploadedPhoto
                        }
                    }
                );
                finalImageUrl = swapOutput;
                usedModel = 'flux-dev + faceswap';
                console.log('✅ FaceSwap successful');
            } catch (swapError) {
                console.error('⚠️ FaceSwap failed, returning base image:', swapError);
                // Continue with base image if swap fails
            }
        }

        return res.status(200).json({
            imageUrl: finalImageUrl,
            model: usedModel,
            prompt: prompt,
            generatedAt: new Date().toISOString()
        });

    } catch (error) {
        console.error('Replicate API Error:', error);
        // Better error message for user
        let userMessage = error.message;
        if (error.message.includes('429')) {
            userMessage = "Sistem şu an çok yoğun (429 Too Many Requests). Lütfen 30 saniye bekleyip tekrar deneyin.";
        }
        return res.status(500).json({
            error: 'Image generation failed',
            message: userMessage
        });
    }
};
