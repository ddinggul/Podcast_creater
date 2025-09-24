# AI 팟캐스트 생성기

사용자가 아이디어를 입력하면 AI가 완전한 팟캐스트(대본 + 오디오)를 생성해주는 웹 애플리케이션입니다.

## 주요 기능

1. **AI 키워드 추천**: 입력한 주제를 바탕으로 OpenAI GPT가 구체적인 하위 키워드를 추천
2. **팟캐스트 대본 생성**: 선택한 키워드와 설정을 기반으로 자연스러운 대화형 대본 생성
3. **음성 변환**: ElevenLabs TTS를 이용해 대본을 자연스러운 음성으로 변환
4. **실시간 재생**: 오디오 재생과 함께 현재 재생 중인 대본 하이라이트
5. **대본 다운로드**: 생성된 대본을 텍스트 파일로 다운로드

## 설치 및 실행

### 1. 의존성 설치

```bash
pip install -r requirements.txt
```

### 2. 환경 변수 설정

`.env` 파일을 생성하고 필요한 API 키를 설정하세요:

```bash
cp .env.example .env
```

`.env` 파일에 다음 내용을 입력:

```
OPENAI_API_KEY=your_openai_api_key_here
ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
```

#### API 키 발급 방법:

- **OpenAI API**: [OpenAI Platform](https://platform.openai.com/api-keys)에서 발급
- **ElevenLabs API**: [ElevenLabs](https://elevenlabs.io/)에서 회원가입 후 발급

### 3. 애플리케이션 실행

```bash
python app.py
```

서버가 시작되면 브라우저에서 `http://localhost:5000`으로 접속하세요.

## 사용 방법

### 1단계: 주제 입력
- 팟캐스트로 만들고 싶은 전반적인 주제를 입력합니다
- 예시: "로마 제국의 멸망", "기후 변화의 영향", "인공지능의 미래"

### 2단계: 키워드 선택
- AI가 추천한 3-5개의 하위 키워드 중 하나를 선택합니다
- 각 키워드는 원래 주제의 구체적인 측면을 다룹니다

### 3단계: 상세 설정
- 선택한 키워드를 바탕으로 팟캐스트 설명을 작성하거나 수정합니다
- 슬라이더를 이용해 대화 수(5-20턴)를 조절합니다

### 4단계: 결과 확인
- 생성된 팟캐스트를 재생합니다
- 현재 재생 중인 부분이 대본에서 하이라이트됩니다
- 대본을 텍스트 파일로 다운로드할 수 있습니다

## 기술 스택

### 백엔드
- **Flask**: 웹 프레임워크
- **OpenAI GPT**: 키워드 추천 및 대본 생성
- **ElevenLabs**: 텍스트-음성 변환
- **Flask-CORS**: CORS 처리

### 프론트엔드
- **HTML5**: 마크업
- **CSS3**: 스타일링 (그라데이션, 반응형 디자인)
- **Vanilla JavaScript**: 인터랙션 및 오디오 처리

## 프로젝트 구조

```
vibecoding/
├── app.py                 # Flask 메인 애플리케이션
├── requirements.txt       # Python 의존성
├── .env.example          # 환경 변수 예시
├── README.md             # 프로젝트 문서
├── templates/
│   └── index.html        # 메인 HTML 템플릿
└── static/
    ├── css/
    │   └── style.css     # 스타일시트
    ├── js/
    │   └── app.js        # JavaScript 로직
    └── audio/            # 생성된 오디오 파일 (임시)
```

## API 엔드포인트

- `POST /api/keywords`: 주제 기반 키워드 추천
- `POST /api/generate-podcast`: 팟캐스트 대본 생성
- `POST /api/generate-audio`: 대본을 오디오로 변환
- `POST /api/download-script`: 대본 다운로드

## 주의사항

1. **API 사용량**: OpenAI와 ElevenLabs API는 사용량에 따라 요금이 부과될 수 있습니다
2. **오디오 품질**: ElevenLabs의 무료 플랜은 월 사용량 제한이 있습니다
3. **브라우저 호환성**: 최신 브라우저에서 최적화되어 있습니다
4. **네트워크**: 오디오 생성 시 인터넷 연결이 필요합니다

## 문제 해결

### 오디오가 재생되지 않는 경우
- 브라우저에서 오디오 자동재생을 허용했는지 확인
- ElevenLabs API 키가 올바른지 확인
- 콘솔에서 에러 메시지 확인

### 키워드 생성이 안 되는 경우
- OpenAI API 키가 올바른지 확인
- 네트워크 연결 상태 확인
- API 사용량 한도 확인

## 라이선스

MIT License