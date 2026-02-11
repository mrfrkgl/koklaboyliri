// Test endpoint to list available Gemini models
const { GoogleGenerativeAI } = require('@google/generative-ai');

module.exports = async function handler(req, res) {
    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

        // List available models
        const models = await genAI.listModels();

        return res.status(200).json({
            models: models.map(m => ({
                name: m.name,
                displayName: m.displayName,
                supportedGenerationMethods: m.supportedGenerationMethods
            }))
        });
    } catch (error) {
        return res.status(500).json({
            error: error.message,
            stack: error.stack
        });
    }
};
