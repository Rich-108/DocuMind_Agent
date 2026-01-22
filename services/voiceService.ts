
export class VoiceService {
  private static synth = window.speechSynthesis;
  private static currentUtterance: SpeechSynthesisUtterance | null = null;

  static cleanText(text: string): string {
    // Remove markdown symbols and citations for cleaner reading
    return text
      .replace(/\*\*/g, '')
      .replace(/#/g, '')
      .replace(/\[.*?\.pdf\]/g, '')
      .replace(/```.*?```/gs, 'code block omitted')
      .replace(/\|/g, ' ')
      .trim();
  }

  static speak(text: string, langCode: string, onStart: () => void, onEnd: () => void, onBoundary?: (event: SpeechSynthesisEvent) => void) {
    this.stop();
    
    const cleanedText = this.cleanText(text);
    const utterance = new SpeechSynthesisUtterance(cleanedText);
    utterance.lang = langCode;
    
    // Select high-quality voice matching the language code
    const voices = this.synth.getVoices();
    const matchingVoice = voices.find(v => v.lang.startsWith(langCode.split('-')[0])) || 
                          voices.find(v => v.name.includes('Google') && v.lang.startsWith(langCode.split('-')[0])) ||
                          voices.find(v => v.lang === 'en-US');

    if (matchingVoice) utterance.voice = matchingVoice;
    
    // Adjust rate for faster-spoken languages (Romance languages)
    const fasterLangs = ['es', 'fr', 'it'];
    const baseLang = langCode.split('-')[0];
    utterance.rate = fasterLangs.includes(baseLang) ? 1.15 : 1.0;
    utterance.pitch = 1.0;
    
    utterance.onstart = onStart;
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
    if (onBoundary) utterance.onboundary = onBoundary;

    this.currentUtterance = utterance;
    this.synth.speak(utterance);
  }

  static stop() {
    this.synth.cancel();
    this.currentUtterance = null;
  }

  static pause() {
    this.synth.pause();
  }

  static resume() {
    this.synth.resume();
  }
}
