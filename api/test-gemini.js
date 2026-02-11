// Test different Gemini model names
const { GoogleGenerativeAI } = require('@google/generative-ai');

module.exports = async function handler(req, res) {
    const testModels = [
        'gemini-pro',
        'models/gemini-pro',
        'gemini-1.0-pro',
        'models/gemini-1.0-pro'
    ];

    const results = [];
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    for (const modelName of testModels) {
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Hello");
            const response = await result.response;

            results.push({
                model: modelName,
                status: 'SUCCESS ✅',
                response: response.text().substring(0, 50)
            });

            // If one works, return immediately
            return res.status(200).json({
                workingModel: modelName,
                allResults: results
            });

        } catch (error) {
            results.push({
                model: modelName,
                status: 'FAILED ❌',
                error: error.message.substring(0, 100)
            });
        }
    }

    return res.status(200).json({
        message: 'No working model found',
        results: results
    });
};
