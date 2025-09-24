from flask import Flask, request, jsonify, render_template, send_file
from flask_cors import CORS
from openai import OpenAI
from elevenlabs import generate, voices
import os
import json
import uuid
from dotenv import load_dotenv
import io
import base64

load_dotenv()

app = Flask(__name__)
CORS(app)

client = OpenAI(api_key=os.getenv('OPENAI_API_KEY'))

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/keywords', methods=['POST'])
def generate_keywords():
    try:
        data = request.get_json()
        topic = data.get('topic', '')

        if not topic:
            return jsonify({'error': '주제를 입력해주세요.'}), 400

        prompt = f"""
        다음 주제에 대해 팟캐스트를 만들 때 사용할 수 있는 구체적이고 흥미로운 하위 키워드 3-5개를 한국어로 추천해주세요.
        각 키워드는 해당 주제의 다른 측면이나 관점을 다루어야 합니다.

        주제: {topic}

        응답 형식:
        - 키워드1과 주제의 연관성
        - 키워드2와 주제의 연관성
        - 키워드3과 주제의 연관성
        """

        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "user", "content": prompt}
            ],
            max_tokens=500,
            temperature=0.7
        )
        keywords_text = response.choices[0].message.content

        keywords = []
        for line in keywords_text.strip().split('\n'):
            if line.strip() and line.strip().startswith('-'):
                keyword = line.strip()[1:].strip()
                keywords.append(keyword)

        return jsonify({'keywords': keywords})

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/generate-podcast', methods=['POST'])
def generate_podcast():
    try:
        data = request.get_json()
        description = data.get('description', '')
        turns = data.get('turns', 10)

        if not description:
            return jsonify({'error': '팟캐스트 설명을 입력해주세요.'}), 400

        prompt = f"""
        당신은 팟캐스트 대본 작가입니다. 
        아래 조건을 충족하는 **실제 사람들이 나누는 것처럼 자연스러운 대화 대본**을 작성하세요.

        주제 설명: {description}
        총 대화 턴 수: {turns}

        조건:
        1. 2~3명의 진행자가 등장하며, 서로 농담도 하고, 질문/답변을 오가면서 실제 녹음 상황처럼 대화할 것
        2. 각 화자는 "화자A:", "화자B:", "화자C:" 형식으로 구분
        3. 총 {turns}번의 대화 턴으로 구성
        4. 각 대사는 짧고 자연스럽지만, 주제와 관련된 흥미로운 정보와 개인적인 반응이 섞여 있어야 함
        5. 문어체가 아닌 구어체 한국어로 작성
        6. 대화의 흐름이 청취자가 집중할 수 있도록 오프닝 → 주제 심화 → 정리/마무리로 이어질 것

        예시 형식:
        화자A: 안녕하세요, 오늘 팟캐스트 시작해 볼게요.
        화자B: 네, 오늘은 제가 기다리던 주제예요. 너무 흥미로워요.
        화자C: 맞아요, 저도 준비하면서 새롭게 알게 된 게 많더라고요.
        """

        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "user", "content": prompt}
            ],
            max_tokens=2000,
            temperature=0.8
        )
        script_text = response.choices[0].message.content.strip()

        script_lines = []
        for line in script_text.split('\n'):
            line = line.strip()
            if line and ':' in line:
                parts = line.split(':', 1)
                if len(parts) == 2:
                    speaker = parts[0].strip()
                    text = parts[1].strip()
                    script_lines.append({
                        'speaker': speaker,
                        'text': text,
                        'id': str(uuid.uuid4())
                    })

        if not script_lines:
            return jsonify({'error': '대본 생성에 실패했습니다.'}), 500

        return jsonify({'script': script_lines})

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/generate-audio', methods=['POST'])
def generate_audio():
    try:
        data = request.get_json()
        script = data.get('script', [])
        voice_settings = data.get('voice_settings', {})

        if not script:
            return jsonify({'error': '대본이 없습니다.'}), 400

        elevenlabs_api_key = os.getenv('ELEVENLABS_API_KEY')
        if not elevenlabs_api_key:
            return jsonify({'error': 'ElevenLabs API 키가 설정되지 않았습니다.'}), 500

        from elevenlabs import set_api_key, Voice, VoiceSettings
        set_api_key(elevenlabs_api_key)

        available_voices = voices()
        voice_map = {
            '화자A': available_voices[0] if len(available_voices) > 0 else None,
            '화자B': available_voices[1] if len(available_voices) > 1 else None,
            '화자C': available_voices[2] if len(available_voices) > 2 else None,
        }

        audio_data = []

        for line in script:
            speaker = line.get('speaker', '')
            text = line.get('text', '')
            line_id = line.get('id', '')

            base_voice = voice_map.get(speaker, available_voices[0] if available_voices else None)

            if base_voice and text:
                try:
                    # ElevenLabs V3 모델의 안정성 값 제한사항 처리 (0.0, 0.5, 1.0만 허용)
                    stability_raw = voice_settings.get('stability', 0.5)
                    if stability_raw <= 0.25:
                        stability = 0.0
                    elif stability_raw <= 0.75:
                        stability = 0.5
                    else:
                        stability = 1.0

                    # Voice 객체에 설정을 적용
                    voice_with_settings = Voice(
                        voice_id=base_voice.voice_id,
                        settings=VoiceSettings(
                            stability=stability,
                            similarity_boost=voice_settings.get('similarity_boost', 0.75),
                            style=voice_settings.get('style', 0.0),
                            use_speaker_boost=voice_settings.get('use_speaker_boost', True)
                        )
                    )

                    audio = generate(
                        text=text,
                        voice=voice_with_settings,
                        model="eleven_v3"
                    )

                    audio_base64 = base64.b64encode(audio).decode('utf-8')

                    audio_data.append({
                        'id': line_id,
                        'audio': audio_base64,
                        'speaker': speaker,
                        'text': text
                    })

                except Exception as voice_error:
                    print(f"음성 생성 오류: {voice_error}")
                    audio_data.append({
                        'id': line_id,
                        'audio': None,
                        'speaker': speaker,
                        'text': text,
                        'error': str(voice_error)
                    })

        return jsonify({'audio_data': audio_data})

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/download-script', methods=['POST'])
def download_script():
    try:
        data = request.get_json()
        script = data.get('script', [])

        if not script:
            return jsonify({'error': '대본이 없습니다.'}), 400

        script_text = ""
        for line in script:
            speaker = line.get('speaker', '')
            text = line.get('text', '')
            script_text += f"{speaker}: {text}\n\n"

        script_file = io.BytesIO()
        script_file.write(script_text.encode('utf-8'))
        script_file.seek(0)

        return send_file(
            script_file,
            as_attachment=True,
            download_name='podcast_script.txt',
            mimetype='text/plain'
        )

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/download-audio', methods=['POST'])
def download_audio():
    try:
        data = request.get_json()
        audio_data = data.get('audio_data', [])

        if not audio_data:
            return jsonify({'error': '오디오 데이터가 없습니다.'}), 400

        # 모든 오디오를 하나의 파일로 합치기
        combined_audio = io.BytesIO()

        for item in audio_data:
            audio_base64 = item.get('audio')
            if audio_base64:
                audio_bytes = base64.b64decode(audio_base64)
                combined_audio.write(audio_bytes)

        combined_audio.seek(0)

        return send_file(
            combined_audio,
            as_attachment=True,
            download_name='podcast_audio.mp3',
            mimetype='audio/mpeg'
        )

    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=8000)