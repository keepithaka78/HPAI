const { google } = require('googleapis');

const SPREADSHEET_ID = process.env.SPREADSHEET_ID;
const SHEET_NAME = 'HPAI_Data';

async function getAuthClient() {
  let auth;

  // Render 환경: JSON 문자열로 credentials 전달
  if (process.env.GOOGLE_CREDENTIALS_JSON) {
    const credentials = JSON.parse(process.env.GOOGLE_CREDENTIALS_JSON);
    auth = new google.auth.GoogleAuth({
      credentials,
      scopes: ['https://www.googleapis.com/auth/spreadsheets']
    });
  } else {
    // 로컬 환경: 파일 경로로 credentials 전달
    auth = new google.auth.GoogleAuth({
      scopes: ['https://www.googleapis.com/auth/spreadsheets']
    });
  }

  return auth.getClient();
}

function formatDateString(str) {
  if (!str) return '';
  let cleanStr = str.replace(/년/g, '.').replace(/월/g, '.').replace(/일/g, '').replace(/\s/g, '');
  let parts = cleanStr.split(/[./-]/);
  if (parts.length >= 3) {
    let yy = parts[0].slice(-2);
    let mm = parts[1].padStart(2, '0');
    let dd = parts[2].trim().padStart(2, '0');
    return `${yy}.${mm}.${dd}`;
  }
  return str;
}

async function getHistoryData() {
  const auth = await getAuthClient();
  const sheets = google.sheets({ version: 'v4', auth });

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET_NAME}!A2:L`
  });

  const rows = response.data.values || [];
  if (rows.length === 0) {
    return { list: [], summaries: [] };
  }

  let summaries = {};
  let processedList = [];

  rows.forEach((row) => {
    const type = row[5] || '기타';
    const scaleNum = parseInt((row[6] || '').replace(/[^0-9]/g, '')) || 0;
    const userCategory = row[11] || '';

    let categoryLabel = '살처분';
    if (userCategory.includes('예살') || userCategory.includes('예방')) {
      categoryLabel = '예방적 살처분';
    } else if (userCategory.includes('의심')) {
      categoryLabel = '의심신고';
    }

    // 지역 추출
    let shortRegion = '';
    if (row[2]) {
      let addrParts = row[2].split(' ');
      if (addrParts.length >= 2) {
        shortRegion = addrParts[0] + ' ' + addrParts[1];
      } else {
        shortRegion = addrParts[0];
      }
    }

    if (!summaries[type]) {
      summaries[type] = { confCount: 0, confScale: 0, prevCount: 0, prevScale: 0, suspCount: 0, suspScale: 0 };
    }

    if (categoryLabel === '예방적 살처분') {
      summaries[type].prevCount += 1;
      summaries[type].prevScale += scaleNum;
    } else if (categoryLabel === '의심신고') {
      summaries[type].suspCount += 1;
      summaries[type].suspScale += scaleNum;
    } else {
      summaries[type].confCount += 1;
      summaries[type].confScale += scaleNum;
    }

    let rawDate = row[1] || row[0];
    let cleanDate = formatDateString(rawDate);

    processedList.push([
      row[0] || '',           // 0: timestamp
      cleanDate,              // 1: date
      row[2] || '',           // 2: address
      row[3] || '',           // 3: farmName
      row[4] || '',           // 4: owner
      type,                   // 5: type
      scaleNum.toLocaleString() + ' 수', // 6: scale
      row[7] || '',           // 7: symptom
      row[8] || 0,            // 8: lat
      row[9] || 0,            // 9: lng
      row[10] || '',          // 10: rawText
      categoryLabel,          // 11: category
      shortRegion             // 12: region
    ]);
  });

  const summaryList = Object.keys(summaries).map(key => {
    const totalCount = summaries[key].confCount + summaries[key].prevCount + summaries[key].suspCount;
    const totalScale = summaries[key].confScale + summaries[key].prevScale + summaries[key].suspScale;
    return {
      type: key,
      confirmed: { count: summaries[key].confCount, scale: summaries[key].confScale.toLocaleString() },
      preventive: { count: summaries[key].prevCount, scale: summaries[key].prevScale.toLocaleString() },
      suspicion: { count: summaries[key].suspCount, scale: summaries[key].suspScale.toLocaleString() },
      total: { count: totalCount, scale: totalScale.toLocaleString() }
    };
  });

  return { list: processedList.reverse(), summaries: summaryList };
}

async function appendRow(data) {
  const auth = await getAuthClient();
  const sheets = google.sheets({ version: 'v4', auth });

  const now = new Date();
  const timestamp = now.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });

  const row = [
    timestamp,
    data.date,
    data.address,
    data.farmName,
    data.owner,
    data.type,
    data.scale,
    data.symptom,
    data.lat,
    data.lng,
    data.rawText,
    data.category
  ];

  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET_NAME}!A:L`,
    valueInputOption: 'USER_ENTERED',
    resource: { values: [row] }
  });
}

module.exports = { getHistoryData, appendRow };
