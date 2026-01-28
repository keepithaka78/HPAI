const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const sheetsService = require('./services/sheets');
const geminiService = require('./services/gemini');
const geocodeService = require('./services/geocode');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.get('/api/config', (req, res) => {
  res.json({
    mapsApiKey: process.env.GOOGLE_MAPS_API_KEY
  });
});

app.get('/api/history', async (req, res) => {
  try {
    const data = await sheetsService.getHistoryData();
    res.json(data);
  } catch (error) {
    console.error('Error fetching history:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/submit', async (req, res) => {
  try {
    const { rawText, code } = req.body;

    if (!rawText) {
      return res.status(400).json({ success: false, error: '내용을 입력하세요.' });
    }

    if (code !== process.env.ENTRY_CODE) {
      return res.status(403).json({ success: false, error: '입력코드가 올바르지 않습니다.' });
    }

    // AI로 텍스트 분석
    const aiData = await geminiService.analyzeText(rawText);

    // 주소를 좌표로 변환
    const coords = await geocodeService.geocode(aiData.address);

    // 스프레드시트에 저장
    await sheetsService.appendRow({
      ...aiData,
      lat: coords.lat,
      lng: coords.lng,
      rawText
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error submitting data:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Serve index.html for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`HPAI Management System running on http://localhost:${PORT}`);
});
