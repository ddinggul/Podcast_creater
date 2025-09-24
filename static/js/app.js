class PodcastGenerator {
    constructor() {
        this.currentStep = 1;
        this.selectedKeyword = '';
        this.podcastScript = [];
        this.audioData = [];
        this.currentAudioIndex = 0;
        this.isPlaying = false;

        this.initializeElements();
        this.attachEventListeners();
    }

    initializeElements() {
        this.topicInput = document.getElementById('topicInput');
        this.getKeywordsBtn = document.getElementById('getKeywordsBtn');
        this.keywordsList = document.getElementById('keywordsList');
        this.proceedToDetailsBtn = document.getElementById('proceedToDetails');
        this.podcastDescription = document.getElementById('podcastDescription');
        this.turnsSlider = document.getElementById('turnsSlider');
        this.turnsValue = document.getElementById('turnsValue');
        this.generatePodcastBtn = document.getElementById('generatePodcastBtn');
        this.playBtn = document.getElementById('playBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.downloadScriptBtn = document.getElementById('downloadScriptBtn');
        this.downloadAudioBtn = document.getElementById('downloadAudioBtn');
        this.progressFill = document.getElementById('progressFill');
        this.scriptContainer = document.getElementById('scriptContainer');
        this.resetBtn = document.getElementById('resetBtn');

        // 목소리 설정 요소들
        this.stabilitySlider = document.getElementById('stabilitySlider');
        this.stabilityValue = document.getElementById('stabilityValue');
        this.similaritySlider = document.getElementById('similaritySlider');
        this.similarityValue = document.getElementById('similarityValue');
        this.styleSlider = document.getElementById('styleSlider');
        this.styleValue = document.getElementById('styleValue');
        this.speakerBoostCheck = document.getElementById('speakerBoostCheck');
    }

    attachEventListeners() {
        this.getKeywordsBtn.addEventListener('click', () => this.generateKeywords());
        this.proceedToDetailsBtn.addEventListener('click', () => this.goToStep3());
        this.turnsSlider.addEventListener('input', (e) => {
            this.turnsValue.textContent = e.target.value;
        });
        this.generatePodcastBtn.addEventListener('click', () => this.generatePodcast());
        this.playBtn.addEventListener('click', () => this.playPodcast());
        this.pauseBtn.addEventListener('click', () => this.pausePodcast());
        this.downloadScriptBtn.addEventListener('click', () => this.downloadScript());
        this.downloadAudioBtn.addEventListener('click', () => this.downloadAudio());
        this.resetBtn.addEventListener('click', () => this.reset());

        this.topicInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.generateKeywords();
            }
        });

        // 목소리 설정 슬라이더 이벤트 리스너
        this.stabilitySlider.addEventListener('input', (e) => {
            const stabilityLabels = ['창의적 (0.0)', '자연스러운 (0.5)', '안정적 (1.0)'];
            this.stabilityValue.textContent = stabilityLabels[parseInt(e.target.value)];
        });
        this.similaritySlider.addEventListener('input', (e) => {
            this.similarityValue.textContent = e.target.value;
        });
        this.styleSlider.addEventListener('input', (e) => {
            this.styleValue.textContent = e.target.value;
        });
    }

    showStep(stepNumber) {
        document.querySelectorAll('.step').forEach(step => {
            step.classList.add('hidden');
        });
        document.getElementById(`step${stepNumber}`).classList.remove('hidden');
        this.currentStep = stepNumber;
    }

    showLoading(elementId, show = true) {
        const element = document.getElementById(elementId);
        if (show) {
            element.classList.remove('hidden');
        } else {
            element.classList.add('hidden');
        }
    }

    async generateKeywords() {
        const topic = this.topicInput.value.trim();
        if (!topic) {
            alert('주제를 입력해주세요.');
            return;
        }

        this.getKeywordsBtn.disabled = true;
        this.showLoading('loadingKeywords', true);

        try {
            const response = await fetch('/api/keywords', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ topic: topic })
            });

            const data = await response.json();

            if (response.ok) {
                this.displayKeywords(data.keywords);
                this.showStep(2);
            } else {
                alert('키워드 생성 중 오류가 발생했습니다: ' + data.error);
            }
        } catch (error) {
            alert('네트워크 오류가 발생했습니다: ' + error.message);
        } finally {
            this.getKeywordsBtn.disabled = false;
            this.showLoading('loadingKeywords', false);
        }
    }

    displayKeywords(keywords) {
        this.keywordsList.innerHTML = '';
        keywords.forEach((keyword, index) => {
            const keywordElement = document.createElement('div');
            keywordElement.className = 'keyword-item';
            keywordElement.textContent = keyword;
            keywordElement.addEventListener('click', () => this.selectKeyword(keyword, keywordElement));
            this.keywordsList.appendChild(keywordElement);
        });
    }

    selectKeyword(keyword, element) {
        document.querySelectorAll('.keyword-item').forEach(item => {
            item.classList.remove('selected');
        });
        element.classList.add('selected');
        this.selectedKeyword = keyword;
        this.proceedToDetailsBtn.classList.remove('hidden');
    }

    goToStep3() {
        this.podcastDescription.value = this.selectedKeyword;
        this.showStep(3);
    }

    async generatePodcast() {
        const description = this.podcastDescription.value.trim();
        const turns = parseInt(this.turnsSlider.value);

        if (!description) {
            alert('팟캐스트 설명을 입력해주세요.');
            return;
        }

        this.generatePodcastBtn.disabled = true;
        this.showLoading('loadingPodcast', true);

        try {
            const scriptResponse = await fetch('/api/generate-podcast', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    description: description,
                    turns: turns
                })
            });

            const scriptData = await scriptResponse.json();

            if (scriptResponse.ok) {
                this.podcastScript = scriptData.script;
                await this.generateAudio();
            } else {
                alert('대본 생성 중 오류가 발생했습니다: ' + scriptData.error);
            }
        } catch (error) {
            alert('네트워크 오류가 발생했습니다: ' + error.message);
        } finally {
            this.generatePodcastBtn.disabled = false;
            this.showLoading('loadingPodcast', false);
        }
    }

    async generateAudio() {
        try {
            // 목소리 설정 수집
            const stabilityValues = [0.0, 0.5, 1.0];
            const voiceSettings = {
                stability: stabilityValues[parseInt(this.stabilitySlider.value)],
                similarity_boost: parseFloat(this.similaritySlider.value),
                style: parseFloat(this.styleSlider.value),
                use_speaker_boost: this.speakerBoostCheck.checked
            };

            const audioResponse = await fetch('/api/generate-audio', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    script: this.podcastScript,
                    voice_settings: voiceSettings
                })
            });

            const audioData = await audioResponse.json();

            if (audioResponse.ok) {
                this.audioData = audioData.audio_data;
                this.displayPodcastResult();
                this.showStep(4);
            } else {
                alert('오디오 생성 중 오류가 발생했습니다: ' + audioData.error);
            }
        } catch (error) {
            alert('오디오 생성 중 네트워크 오류가 발생했습니다: ' + error.message);
        }
    }

    displayPodcastResult() {
        this.scriptContainer.innerHTML = '';
        this.podcastScript.forEach((line, index) => {
            const lineElement = document.createElement('div');
            lineElement.className = 'script-line';
            lineElement.id = `line-${line.id}`;

            const speakerElement = document.createElement('div');
            speakerElement.className = 'speaker';
            speakerElement.textContent = line.speaker;

            const textElement = document.createElement('div');
            textElement.className = 'text';
            textElement.textContent = line.text;

            lineElement.appendChild(speakerElement);
            lineElement.appendChild(textElement);
            this.scriptContainer.appendChild(lineElement);
        });
    }

    async playPodcast() {
        if (this.audioData.length === 0) {
            alert('오디오 데이터가 없습니다.');
            return;
        }

        this.isPlaying = true;
        this.playBtn.classList.add('hidden');
        this.pauseBtn.classList.remove('hidden');

        for (let i = this.currentAudioIndex; i < this.audioData.length; i++) {
            if (!this.isPlaying) break;

            const audioItem = this.audioData[i];
            if (audioItem.audio) {
                await this.playAudioItem(audioItem, i);
            }
            this.currentAudioIndex = i + 1;
        }

        if (this.currentAudioIndex >= this.audioData.length) {
            this.currentAudioIndex = 0;
        }

        this.isPlaying = false;
        this.playBtn.classList.remove('hidden');
        this.pauseBtn.classList.add('hidden');
    }

    playAudioItem(audioItem, index) {
        return new Promise((resolve) => {
            this.highlightCurrentLine(audioItem.id);
            this.updateProgress(index, this.audioData.length);

            const audioBlob = this.base64ToBlob(audioItem.audio, 'audio/mpeg');
            const audioUrl = URL.createObjectURL(audioBlob);
            const audio = new Audio(audioUrl);

            audio.onended = () => {
                URL.revokeObjectURL(audioUrl);
                resolve();
            };

            audio.onerror = () => {
                console.error('오디오 재생 오류:', audioItem);
                resolve();
            };

            if (this.isPlaying) {
                audio.play().catch(error => {
                    console.error('오디오 재생 실패:', error);
                    resolve();
                });
            } else {
                resolve();
            }
        });
    }

    pausePodcast() {
        this.isPlaying = false;
        this.playBtn.classList.remove('hidden');
        this.pauseBtn.classList.add('hidden');
    }

    highlightCurrentLine(lineId) {
        document.querySelectorAll('.script-line').forEach(line => {
            line.classList.remove('current');
        });
        const currentLine = document.getElementById(`line-${lineId}`);
        if (currentLine) {
            currentLine.classList.add('current');
            currentLine.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    updateProgress(current, total) {
        const percentage = ((current + 1) / total) * 100;
        this.progressFill.style.width = percentage + '%';
    }

    base64ToBlob(base64, mimeType) {
        const byteCharacters = atob(base64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        return new Blob([byteArray], { type: mimeType });
    }

    async downloadScript() {
        try {
            const response = await fetch('/api/download-script', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    script: this.podcastScript
                })
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'podcast_script.txt';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);
            } else {
                alert('대본 다운로드 중 오류가 발생했습니다.');
            }
        } catch (error) {
            alert('다운로드 중 네트워크 오류가 발생했습니다: ' + error.message);
        }
    }

    async downloadAudio() {
        if (this.audioData.length === 0) {
            alert('다운로드할 음원이 없습니다.');
            return;
        }

        try {
            const response = await fetch('/api/download-audio', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    audio_data: this.audioData
                })
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'podcast_audio.mp3';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);
            } else {
                const errorData = await response.json();
                alert('음원 다운로드 중 오류가 발생했습니다: ' + errorData.error);
            }
        } catch (error) {
            alert('음원 다운로드 중 네트워크 오류가 발생했습니다: ' + error.message);
        }
    }

    reset() {
        this.currentStep = 1;
        this.selectedKeyword = '';
        this.podcastScript = [];
        this.audioData = [];
        this.currentAudioIndex = 0;
        this.isPlaying = false;

        this.topicInput.value = '';
        this.podcastDescription.value = '';
        this.turnsSlider.value = 10;
        this.turnsValue.textContent = '10';
        this.keywordsList.innerHTML = '';
        this.scriptContainer.innerHTML = '';
        this.progressFill.style.width = '0%';

        // 목소리 설정 초기화
        this.stabilitySlider.value = 1;
        this.stabilityValue.textContent = '자연스러운 (0.5)';
        this.similaritySlider.value = 0.75;
        this.similarityValue.textContent = '0.75';
        this.styleSlider.value = 0.0;
        this.styleValue.textContent = '0.0';
        this.speakerBoostCheck.checked = true;

        this.proceedToDetailsBtn.classList.add('hidden');
        this.playBtn.classList.remove('hidden');
        this.pauseBtn.classList.add('hidden');

        this.showStep(1);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new PodcastGenerator();
});