const { GoogleGenerativeAI } = require('@google/generative-ai');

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
        const {
            jsonPrompt,
            basePrompt,
            stageScreenshot,
            textureImages,
            decorationImages,
            uploadedPhoto
        } = req.body;

        if (!basePrompt) {
            return res.status(400).json({ error: 'Base prompt is required' });
        }

        // Initialize Gemini with vision model
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

        // Prepare image parts for vision API
        const imageParts = [];

        // Add stage screenshot (architectural layout)
        if (stageScreenshot) {
            imageParts.push({
                inlineData: {
                    data: stageScreenshot.split(',')[1], // Remove data:image/... prefix
                    mimeType: 'image/png'
                }
            });
        }

        // Add texture images
        if (textureImages && textureImages.length > 0) {
            textureImages.forEach(img => {
                if (img) {
                    imageParts.push({
                        inlineData: {
                            data: img.split(',')[1],
                            mimeType: 'image/jpeg'
                        }
                    });
                }
            });
        }

        // Add decoration images
        if (decorationImages && decorationImages.length > 0) {
            decorationImages.forEach(img => {
                if (img) {
                    imageParts.push({
                        inlineData: {
                            data: img.split(',')[1],
                            mimeType: 'image/png'
                        }
                    });
                }
            });
        }

        // Add profile photo (person reference)
        if (uploadedPhoto) {
            imageParts.push({
                inlineData: {
                    data: uploadedPhoto.split(',')[1],
                    mimeType: 'image/jpeg'
                }
            });
        }

        // Create comprehensive optimization prompt with vision context
        const optimizationPrompt = `You are an expert AI image generation prompt engineer specializing in photorealistic architectural visualization.

ANALYZE THE PROVIDED IMAGES:
1. First image: Architectural layout (floor, walls, ceiling, perspective)
2. Middle images: Material textures and decorative elements selected by user
3. Last image: Person's profile photo for facial features

BASE SCENE DESCRIPTION:
"${basePrompt}"

DETAILED CONTEXT (JSON):
${JSON.stringify(jsonPrompt, null, 2)}

YOUR TASK:
Create a SINGLE, comprehensive, photorealistic image generation prompt that:

1. **ARCHITECTURAL LAYOUT**: Describe the exact room layout, perspective, and spatial arrangement from the stage screenshot
2. **MATERIALS & TEXTURES**: Incorporate the specific textures shown (wood, brick, fabric patterns, colors) with precise descriptions
3. **DECORATIONS**: Detail every decorative element (carpets, wall hangings, traditional objects) with their exact placement
4. **PERSON INTEGRATION**: Place a person with features matching the profile photo. DESCRIBE THE FACE IN EXTREME DETAIL (eyes, nose, mouth, expression, age, ethnicity) so the image generator can recreate them accurately.
5. **LIGHTING & ATMOSPHERE**: Natural daylight from courtyard ("avlu"), warm traditional interior ambiance
6. **CULTURAL AUTHENTICITY**: Traditional Uyghur architectural details, patterns, and aesthetics

CRITICAL REQUIREMENTS:
- The person should match the facial features from the profile photo explicitly
- ALL selected materials and decorations must be visible in the scene
- DO NOT MENTION FILENAMES, EXTENSIONS (.jpg, .png), OR UI LABELS (e.g. 'kerpic', 'zemin') AS TEXT
- DO NOT INCLUDE ANY TEXT, SIGNAGE, OR WRITING IN THE SCENE
- Maintain the architectural perspective from the stage screenshot
- Photorealistic, highly detailed, 8K quality
- Traditional Uyghur courtyard home ("avlu") context

Return ONLY the optimized prompt text (max 500 words), NO explanations or meta-commentary.`;

        // Call Gemini Vision API with all images
        const result = await model.generateContent([
            optimizationPrompt,
            ...imageParts
        ]);

        const response = await result.response;
        const optimizedPrompt = response.text().trim();

        // Return optimized prompt
        return res.status(200).json({
            optimizedPrompt: optimizedPrompt,
            originalPrompt: basePrompt,
            imagesAnalyzed: imageParts.length,
            suggestions: [
                `Analyzed ${imageParts.length} images for context`,
                'Architectural layout incorporated',
                'Material textures detailed',
                'Person features integrated',
                'Cultural authenticity enhanced'
            ]
        });

    } catch (error) {
        console.error('Gemini API Error:', error);
        return res.status(500).json({
            error: 'Prompt optimization failed',
            message: error.message
        });
    }
};
