# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

카길 HPAI(고병원성 조류인플루엔자) 발생 현황 실시간 관리 시스템. Google Sheets를 데이터베이스로 사용하고, Gemini AI로 자연어 텍스트를 분석하여 구조화된 데이터로 변환.

## Commands

```bash
npm install          # 의존성 설치
npm start            # 프로덕션 서버 실행
npm run dev          # 개발 서버 실행 (nodemon)
```

## Architecture

```
HPAI/
├── server.js              # Express 서버 진입점, API 라우트 정의
├── services/
│   ├── sheets.js          # Google Sheets API 연동 (데이터 조회/저장)
│   ├── gemini.js          # Gemini AI API (자연어 → JSON 변환)
│   └── geocode.js         # Google Maps Geocoding (주소 → 좌표)
└── public/
    └── index.html         # SPA 프론트엔드 (지도, 통계, 입력폼)
```

## API Endpoints

- `GET /api/config` - 클라이언트용 설정 (Maps API 키)
- `GET /api/history` - 전체 HPAI 발생 이력 조회
- `POST /api/submit` - 새 데이터 등록 (AI 분석 후 저장)

## Environment Variables

`.env` 파일 필요 (`.env.example` 참조):
- `SPREADSHEET_ID` - Google Sheets 문서 ID
- `GOOGLE_APPLICATION_CREDENTIALS` - 서비스 계정 JSON 키 경로
- `GEMINI_API_KEY` - Gemini API 키
- `GOOGLE_MAPS_API_KEY` - Google Maps API 키
- `ENTRY_CODE` - 데이터 등록 인증 코드

## Data Flow

1. 사용자가 자연어로 HPAI 정보 입력
2. Gemini AI가 JSON 구조로 파싱 (날짜, 주소, 농장명, 축종, 규모, 구분)
3. Geocoding API로 주소를 좌표로 변환
4. Google Sheets에 행 추가
5. 프론트엔드에서 지도 마커 및 통계 표시
